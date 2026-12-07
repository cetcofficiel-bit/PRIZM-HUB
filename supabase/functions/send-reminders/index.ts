// PRIZM-HUB — rappels automatiques (appelé toutes les 5 min par pg_cron)
// Push « la veille » (24 h avant) et « 1 h avant » + message Discord de secours.
import { createClient } from "npm:@supabase/supabase-js@2";
import { sendPush } from "./webpush.ts";

const APP_URL = "https://cetcofficiel-bit.github.io/PRIZM-HUB/";
const TYPE_LABEL: Record<string, string> = {
  pracc: "Pracc", match: "Match", tournoi: "Tournoi", call: "Call", entrainement: "Entraînement", autre: "Événement",
};

function fmtTime(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
function fmtDay(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}
function relDay(iso: string) {
  const f = (d: Date) => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(d);
  const day = f(new Date(iso));
  if (day === f(new Date())) return "aujourd'hui";
  if (day === f(new Date(Date.now() + 86400e3))) return "demain";
  return fmtDay(iso);
}
function eventName(e: any) {
  const t = TYPE_LABEL[e.type] ?? "Événement";
  return e.opponent ? `${t} vs ${e.opponent}` : (e.title || t);
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: secrets } = await db.from("ph_secrets").select("name,value");
  const S = Object.fromEntries((secrets ?? []).map((s: any) => [s.name, s.value]));
  if (!S.cron_secret || req.headers.get("x-cron-secret") !== S.cron_secret) {
    return new Response("forbidden", { status: 403 });
  }
  const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: "mailto:prizm-hub@users.noreply.github.com" };

  const now = Date.now();
  const { data: events } = await db.from("ph_events").select("*")
    .eq("cancelled", false)
    .gt("starts_at", new Date(now).toISOString())
    .lte("starts_at", new Date(now + 24 * 3600e3 + 60e3).toISOString());
  if (!events?.length) return Response.json({ sent: 0 });

  const ids = events.map((e: any) => e.id);
  const [{ data: sent }, { data: members }, { data: rsvps }, { data: subs }] = await Promise.all([
    db.from("ph_reminders_sent").select("event_id,kind").in("event_id", ids),
    db.from("ph_members").select("id,display_name,discord_id,status"),
    db.from("ph_rsvps").select("event_id,member_id,status").in("event_id", ids),
    db.from("ph_push_subs").select("*"),
  ]);
  const done = new Set((sent ?? []).map((s: any) => `${s.event_id}:${s.kind}`));
  let pushes = 0;
  const report: any[] = [];

  for (const e of events) {
    const msLeft = new Date(e.starts_at).getTime() - now;
    let kind: string | null = null;
    if (msLeft <= 60 * 60e3 + 60e3) kind = done.has(`${e.id}:1h`) ? null : "1h";
    else if (msLeft <= 24 * 3600e3 + 60e3 && msLeft > 2 * 3600e3) kind = done.has(`${e.id}:24h`) ? null : "24h";
    if (!kind) continue;

    // On réserve le rappel d'abord pour ne jamais l'envoyer deux fois
    const { error: lockErr } = await db.from("ph_reminders_sent").insert({ event_id: e.id, kind });
    if (lockErr) continue;

    const ev = (rsvps ?? []).filter((r: any) => r.event_id === e.id);
    const statusOf = (mid: string) => ev.find((r: any) => r.member_id === mid)?.status;
    const name = eventName(e);
    const when = kind === "1h" ? `dans 1 h (${fmtTime(e.starts_at)})` : `${relDay(e.starts_at)} à ${fmtTime(e.starts_at)}`;
    const title = kind === "1h" ? `⏰ ${name} dans 1 h` : `📅 ${name} ${relDay(e.starts_at)}`;

    for (const m of members ?? []) {
      const st = statusOf(m.id);
      if (st === "absent") continue;
      const body = st ? `${when}` : `${when} — tu n'as pas encore répondu !`;
      for (const s of (subs ?? []).filter((x: any) => x.member_id === m.id)) {
        try {
          const code = await sendPush(s, {
            title,
            body, url: `${APP_URL}#/event/${e.id}`, tag: `${e.id}-${kind}`,
          }, vapid, kind === "1h" ? 3600 : 6 * 3600);
          if (code === 404 || code === 410) await db.from("ph_push_subs").delete().eq("id", s.id);
          else if (code < 300) pushes++;
        } catch (err) {
          console.error("push", err);
        }
      }
    }

    // Discord en secours : liste + mention de ceux qui n'ont pas répondu
    if (S.discord_webhook) {
      const line = (st: string) => (members ?? []).filter((m: any) => statusOf(m.id) === st).map((m: any) => m.display_name).join(", ") || "—";
      const noAnswer = (members ?? []).filter((m: any) => !statusOf(m.id) && m.status !== "staff");
      const pings = noAnswer.map((m: any) => (m.discord_id ? `<@${m.discord_id}>` : m.display_name)).join(" ");
      try {
        await fetch(S.discord_webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: "PRIZM-HUB",
            content: noAnswer.length ? `Pas encore répondu : ${pings}` : undefined,
            allowed_mentions: { parse: ["users"] },
            embeds: [{
              title,
              url: `${APP_URL}#/event/${e.id}`,
              description: `${fmtDay(e.starts_at)} à ${fmtTime(e.starts_at)}${e.notes ? `\n${e.notes}` : ""}`,
              color: 0x8b5cf6,
              fields: [
                { name: "✅ Présents", value: line("present"), inline: true },
                { name: "🤔 Peut-être", value: line("peut_etre"), inline: true },
                { name: "❌ Absents", value: line("absent"), inline: true },
              ],
            }],
          }),
        });
      } catch (err) {
        console.error("discord", err);
      }
    }
    report.push({ event: e.id, kind });
  }
  return Response.json({ pushes, report });
});

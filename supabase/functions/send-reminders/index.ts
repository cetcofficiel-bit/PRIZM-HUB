// PRIZM-HUB — rappels automatiques (appelé toutes les 5 min par pg_cron)
//  • la veille (24 h avant)        → tout le monde, boutons Présent / Absent
//  • relance (2 h avant)           → seulement ceux qui n'ont pas répondu (+ mention Discord)
//  • 1 h avant (check-in)          → tout le monde sauf absents, boutons Prêt / En retard
// Les absences ponctuelles (vacances, exams…) comptent comme « absent ».
import { createClient } from "npm:@supabase/supabase-js@2";
import { sendPush } from "./webpush.ts";

const APP_URL = "https://cetcofficiel-bit.github.io/PRIZM-HUB/";
const TYPE_LABEL: Record<string, string> = {
  pracc: "Pracc", match: "Match", tournoi: "Tournoi", call: "Call", entrainement: "Entraînement", autre: "Événement",
};
const TZ = "Europe/Paris";
const fmtTime = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const parisDay = (d: Date) => new Intl.DateTimeFormat("fr-CA", { timeZone: TZ }).format(d);
function relDay(iso: string) {
  const day = parisDay(new Date(iso));
  if (day === parisDay(new Date())) return "Aujourd'hui";
  if (day === parisDay(new Date(Date.now() + 86400e3))) return "Demain";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long" }).format(new Date(iso));
}
const eventName = (e: any) => (e.opponent ? `${TYPE_LABEL[e.type] ?? "Event"} vs ${e.opponent}` : (e.title || TYPE_LABEL[e.type]));

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: secrets } = await db.from("ph_secrets").select("name,value");
  const S = Object.fromEntries((secrets ?? []).map((s: any) => [s.name, s.value]));
  if (!S.cron_secret || req.headers.get("x-cron-secret") !== S.cron_secret) return new Response("forbidden", { status: 403 });
  const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: "mailto:prizm-hub@users.noreply.github.com" };

  const now = Date.now();
  let sent = 0, failed = 0;
  const report: any[] = [];
  try {
    const { data: events } = await db.from("ph_events").select("*").eq("cancelled", false)
      .gt("starts_at", new Date(now).toISOString())
      .lte("starts_at", new Date(now + 24 * 3600e3 + 60e3).toISOString());

    if (events?.length) {
      const ids = events.map((e: any) => e.id);
      const today = parisDay(new Date());
      const [{ data: done }, { data: members }, { data: rsvps }, { data: subs }, { data: absences }] = await Promise.all([
        db.from("ph_reminders_sent").select("event_id,kind").in("event_id", ids),
        db.from("ph_members").select("id,display_name,discord_id,status"),
        db.from("ph_rsvps").select("event_id,member_id,status").in("event_id", ids),
        db.from("ph_push_subs").select("*"),
        db.from("ph_absences").select("member_id,start_date,end_date").gte("end_date", today),
      ]);
      const doneSet = new Set((done ?? []).map((d: any) => `${d.event_id}:${d.kind}`));

      for (const e of events) {
        const left = new Date(e.starts_at).getTime() - now;
        let kind: string | null = null;
        if (left <= 61 * 60e3) kind = "1h";
        else if (left <= 121 * 60e3) kind = "relance";
        else if (left <= 24 * 3600e3 + 60e3 && left > 125 * 60e3) kind = "24h";
        if (!kind || doneSet.has(`${e.id}:${kind}`)) continue;
        // Réserver le rappel avant d'envoyer : jamais deux fois le même
        const { error: lockErr } = await db.from("ph_reminders_sent").insert({ event_id: e.id, kind });
        if (lockErr) continue;

        const evDay = parisDay(new Date(e.starts_at));
        const awayFor = (mid: string) => (absences ?? []).some((a: any) => a.member_id === mid && a.start_date <= evDay && a.end_date >= evDay);
        const statusOf = (mid: string) => (awayFor(mid) ? "absent" : (rsvps ?? []).find((r: any) => r.event_id === e.id && r.member_id === mid)?.status);
        const name = eventName(e);
        const time = fmtTime(e.starts_at);
        const where = e.map ? ` · ${e.map}` : "";
        const url = `${APP_URL}#/event/${e.id}`;

        const targets = (members ?? []).filter((m: any) => {
          const st = statusOf(m.id);
          if (st === "absent") return false;
          if (kind === "relance") return !st && m.status !== "staff";
          return true;
        });

        for (const m of targets) {
          const answered = !!statusOf(m.id);
          let payload: any;
          if (kind === "1h") {
            payload = {
              title: `PRIZM · ${name}`,
              body: `Dans 1 h · ${time}${where}${e.lobby ? `\nLobby : ${e.lobby}` : ""}`,
              actions: [{ action: "pret", title: "Prêt" }, { action: "retard", title: "En retard" }],
            };
          } else if (kind === "relance") {
            payload = {
              title: `PRIZM · Tu n'as pas répondu`,
              body: `${name} · ${relDay(e.starts_at)} ${time}\nPrésent ou absent ?`,
              actions: [{ action: "present", title: "Présent" }, { action: "absent", title: "Absent" }],
            };
          } else {
            payload = {
              title: `PRIZM · ${name}`,
              body: `${relDay(e.starts_at)} ${time}${where}${answered ? "" : "\nPrésent ou absent ?"}`,
              actions: answered ? [] : [{ action: "present", title: "Présent" }, { action: "absent", title: "Absent" }],
            };
          }
          payload.url = url;
          payload.eventId = e.id;
          payload.tag = `prizm-${e.id}`;
          for (const s of (subs ?? []).filter((x: any) => x.member_id === m.id)) {
            let code = 0, detail = "";
            try {
              code = await sendPush(s, payload, vapid, kind === "1h" ? 3600 : kind === "relance" ? 2 * 3600 : 8 * 3600);
              detail = `HTTP ${code}`;
              if (code === 404 || code === 410) { await db.from("ph_push_subs").delete().eq("id", s.id); detail += " (abonnement expiré, supprimé)"; }
            } catch (err) { detail = String((err as Error).message ?? err); }
            const okSend = code > 0 && code < 300;
            okSend ? sent++ : failed++;
            await db.from("ph_notif_log").insert({ event_id: e.id, member_id: m.id, kind, channel: "push", ok: okSend, detail });
          }
        }

        // Discord (secours) : un message clair, avec mention de ceux qui n'ont pas répondu
        if (S.discord_webhook && kind !== "1h") {
          const pending = (members ?? []).filter((m: any) => !statusOf(m.id) && m.status !== "staff");
          const count = (st: string) => (members ?? []).filter((m: any) => statusOf(m.id) === st).length;
          const pings = pending.map((m: any) => (m.discord_id ? `<@${m.discord_id}>` : m.display_name)).join(" ");
          const head = kind === "relance" ? "Relance — pas encore répondu" : "Rappel";
          let okD = false, detailD = "";
          try {
            const r = await fetch(S.discord_webhook, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                username: "PRIZM-HUB",
                avatar_url: `${APP_URL}assets/icon-192.png`,
                content: pending.length ? `${pings} — présent ou absent ?` : undefined,
                allowed_mentions: { parse: ["users"] },
                embeds: [{
                  author: { name: head },
                  title: name, url, color: 0xededed,
                  description: `**${relDay(e.starts_at)} · ${time}**${where}${e.lobby ? `\nLobby : \`${e.lobby}\`` : ""}`,
                  footer: { text: `Présents ${count("present")} · Peut-être ${count("peut_etre")} · Absents ${count("absent")} · Sans réponse ${pending.length}` },
                }],
              }),
            });
            okD = r.ok; detailD = `HTTP ${r.status}`;
          } catch (err) { detailD = String((err as Error).message ?? err); }
          await db.from("ph_notif_log").insert({ event_id: e.id, kind, channel: "discord", ok: okD, detail: detailD });
        }
        report.push({ event: e.id, kind, targets: targets.length });
      }
    }
    await db.from("ph_status").upsert({ key: "reminders", value: { ok: true, sent, failed, report }, updated_at: new Date().toISOString() });
  } catch (err) {
    await db.from("ph_status").upsert({ key: "reminders", value: { ok: false, error: String((err as Error).message ?? err) }, updated_at: new Date().toISOString() });
    return Response.json({ error: String(err) }, { status: 500 });
  }
  return Response.json({ sent, failed, report });
});

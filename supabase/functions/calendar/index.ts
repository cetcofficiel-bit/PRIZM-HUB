// PRIZM-HUB — abonnement calendrier (.ics) personnel
// GET /functions/v1/calendar?t=<jeton> → événements PRIZM avec alarmes la veille et 1 h avant.
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_URL = "https://cetcofficiel-bit.github.io/PRIZM-HUB/";
const TYPE_LABEL: Record<string, string> = {
  pracc: "Pracc", match: "Match", tournoi: "Tournoi", call: "Call", entrainement: "Entraînement", autre: "Événement",
};
const eventName = (e: any) => (e.opponent ? `${TYPE_LABEL[e.type] ?? "Event"} vs ${e.opponent}` : (e.title || TYPE_LABEL[e.type]));
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// Les lignes ICS doivent être coupées à 75 octets
function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "", curLen = 0;
  for (const ch of line) {
    const l = new TextEncoder().encode(ch).length;
    if (curLen + l > (out.length ? 74 : 75)) { out.push(cur); cur = ""; curLen = 0; }
    cur += ch; curLen += l;
  }
  out.push(cur);
  return out.join("\r\n ");
}

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(token)) return new Response("Lien invalide", { status: 400 });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: me } = await db.from("ph_members").select("id").eq("cal_token", token).maybeSingle();
  if (!me) return new Response("Lien invalide", { status: 404 });

  const now = Date.now();
  const { data: events } = await db.from("ph_events").select("*")
    .gte("starts_at", new Date(now - 30 * 864e5).toISOString())
    .lte("starts_at", new Date(now + 120 * 864e5).toISOString())
    .order("starts_at");
  const { data: rsvps } = await db.from("ph_rsvps").select("event_id,status").eq("member_id", me.id);
  const mine = new Map((rsvps ?? []).map((r: any) => [r.event_id, r.status]));

  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PRIZM//PRIZM-HUB//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:PRIZM", "X-WR-TIMEZONE:Europe/Paris",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of events ?? []) {
    const start = new Date(e.starts_at);
    const end = new Date(e.ends_at || start.getTime() + 2 * 3600e3);
    const st = mine.get(e.id);
    const prefix = st === "absent" ? "(absent) " : st === "peut_etre" ? "(?) " : "";
    const desc = [e.notes, e.lobby ? `Lobby : ${e.lobby}` : null, `${APP_URL}#/event/${e.id}`].filter(Boolean).join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@prizm-hub`,
      `DTSTAMP:${icsDate(new Date(e.updated_at || e.created_at || now))}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${esc(`${prefix}PRIZM · ${eventName(e)}`)}`,
      ...(e.map ? [`LOCATION:${esc(e.map)}`] : []),
      `DESCRIPTION:${esc(desc)}`,
      `URL:${APP_URL}#/event/${e.id}`,
      `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
    );
    if (!e.cancelled && st !== "absent") {
      lines.push(
        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`PRIZM · ${eventName(e)} demain`)}`, "TRIGGER:-P1D", "END:VALARM",
        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`PRIZM · ${eventName(e)} dans 1 h`)}`, "TRIGGER:-PT1H", "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "max-age=900", "Content-Disposition": "inline; filename=prizm.ics" },
  });
});

// PRIZM-HUB — actions à la demande
//  - { action: "test-push" }   : envoie une notif de test sur mes appareils
//  - { action: "sync-stats" }  : récupère les derniers matchs Valorant (HenrikDev)
// Appelable par un membre connecté (JWT) ou par pg_cron (en-tête x-cron-secret).
import { createClient } from "npm:@supabase/supabase-js@2";
import { sendPush } from "./webpush.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const HENRIK = "https://api.henrikdev.xyz/valorant";

function parseV4(match: any, name: string, tag: string) {
  const md = match.metadata ?? {};
  const p = (match.players ?? []).find((x: any) =>
    x.name?.toLowerCase() === name.toLowerCase() && x.tag?.toLowerCase() === tag.toLowerCase());
  if (!p || !md.match_id) return null;
  const team = (match.teams ?? []).find((t: any) => t.team_id === p.team_id);
  const won = team?.rounds?.won ?? null, lost = team?.rounds?.lost ?? null;
  const rounds = (won ?? 0) + (lost ?? 0) || (match.rounds?.length ?? 0);
  const st = p.stats ?? {};
  const shots = (st.headshots ?? 0) + (st.bodyshots ?? 0) + (st.legshots ?? 0);
  return {
    match_id: md.match_id,
    played_at: md.started_at ?? new Date().toISOString(),
    mode: md.queue?.name ?? md.queue?.id ?? null,
    map: md.map?.name ?? null,
    agent: p.agent?.name ?? null,
    kills: st.kills ?? null, deaths: st.deaths ?? null, assists: st.assists ?? null,
    acs: rounds ? Math.round((st.score ?? 0) / rounds) : null,
    hs_pct: shots ? Math.round((st.headshots / shots) * 1000) / 10 : null,
    rounds_won: won, rounds_lost: lost,
    won: team?.won ?? (won != null && lost != null ? won > lost : null),
  };
}
function parseV3(match: any, name: string, tag: string) {
  const md = match.metadata ?? {};
  const p = (match.players?.all_players ?? []).find((x: any) =>
    x.name?.toLowerCase() === name.toLowerCase() && x.tag?.toLowerCase() === tag.toLowerCase());
  if (!p || !md.matchid) return null;
  const team = match.teams?.[String(p.team).toLowerCase()] ?? {};
  const rounds = md.rounds_played || ((team.rounds_won ?? 0) + (team.rounds_lost ?? 0));
  const st = p.stats ?? {};
  const shots = (st.headshots ?? 0) + (st.bodyshots ?? 0) + (st.legshots ?? 0);
  return {
    match_id: md.matchid,
    played_at: md.game_start ? new Date(md.game_start * 1000).toISOString() : new Date().toISOString(),
    mode: md.mode ?? null, map: md.map ?? null, agent: p.character ?? null,
    kills: st.kills ?? null, deaths: st.deaths ?? null, assists: st.assists ?? null,
    acs: rounds ? Math.round((st.score ?? 0) / rounds) : null,
    hs_pct: shots ? Math.round((st.headshots / shots) * 1000) / 10 : null,
    rounds_won: team.rounds_won ?? null, rounds_lost: team.rounds_lost ?? null,
    won: team.has_won ?? null,
  };
}

async function fetchMatches(key: string, region: string, name: string, tag: string) {
  const n = encodeURIComponent(name), t = encodeURIComponent(tag);
  const headers = { Authorization: key, Accept: "application/json" };
  let res = await fetch(`${HENRIK}/v4/matches/${region}/pc/${n}/${t}?size=10`, { headers });
  if (res.ok) {
    const j = await res.json();
    return (j.data ?? []).map((m: any) => parseV4(m, name, tag)).filter(Boolean);
  }
  if (res.status === 401 || res.status === 403) throw new Error("Clé HenrikDev refusée");
  res = await fetch(`${HENRIK}/v3/matches/${region}/${n}/${t}?size=10`, { headers });
  if (!res.ok) throw new Error(`HenrikDev ${res.status}`);
  const j = await res.json();
  return (j.data ?? []).map((m: any) => parseV3(m, name, tag)).filter(Boolean);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: secrets } = await db.from("ph_secrets").select("name,value");
  const S = Object.fromEntries((secrets ?? []).map((s: any) => [s.name, s.value]));

  // Authentification : cron ou membre connecté
  let memberId: string | null = null;
  const isCron = !!S.cron_secret && req.headers.get("x-cron-secret") === S.cron_secret;
  if (!isCron) {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(token);
    if (!u?.user) return json({ error: "Non connecté" }, 401);
    const { data: m } = await db.from("ph_members").select("id").eq("id", u.user.id).maybeSingle();
    if (!m) return json({ error: "Pas membre de PRIZM" }, 403);
    memberId = m.id;
  }
  const body = await req.json().catch(() => ({}));
  const action = body.action ?? (isCron ? "sync-stats" : null);

  if (action === "test-push" && memberId) {
    const { data: subs } = await db.from("ph_push_subs").select("*").eq("member_id", memberId);
    const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: "mailto:prizm-hub@users.noreply.github.com" };
    let ok = 0;
    for (const s of subs ?? []) {
      try {
        const code = await sendPush(s, { title: "PRIZM-HUB", body: "Les notifications marchent sur cet appareil ✅", url: "https://cetcofficiel-bit.github.io/PRIZM-HUB/" }, vapid, 600);
        if (code === 404 || code === 410) await db.from("ph_push_subs").delete().eq("id", s.id);
        else if (code < 300) ok++;
      } catch (e) { console.error(e); }
    }
    return json({ devices: subs?.length ?? 0, ok });
  }

  if (action === "sync-stats") {
    if (!S.henrik_api_key) return json({ error: "Clé HenrikDev manquante (onglet Équipe > Réglages)" }, 400);
    let q = db.from("ph_members").select("id,riot_name,riot_tag,region").not("riot_name", "is", null).not("riot_tag", "is", null);
    if (!isCron && body.only_me) q = q.eq("id", memberId!);
    const { data: members } = await q;
    const result: Record<string, unknown> = {};
    for (const m of members ?? []) {
      try {
        const rows = await fetchMatches(S.henrik_api_key, m.region || "eu", m.riot_name, m.riot_tag);
        if (rows.length) {
          const { error } = await db.from("ph_stats").upsert(rows.map((r: any) => ({ ...r, member_id: m.id })));
          if (error) throw error;
        }
        result[m.id] = rows.length;
      } catch (e) {
        result[m.id] = String((e as Error).message ?? e);
      }
    }
    return json({ ok: true, result });
  }
  return json({ error: "Action inconnue" }, 400);
});

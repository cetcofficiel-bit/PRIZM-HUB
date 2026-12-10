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
const APP_URL = "https://cetcofficiel-bit.github.io/PRIZM-HUB/";

// Le joueur est retrouvé par son identifiant Riot permanent (puuid), pas par son pseudo :
// le pseudo affiché dans un match peut être différent du Riot ID saisi.
function parseV4(match: any, puuid: string, mode: string) {
  const md = match.metadata ?? {};
  const p = (match.players ?? []).find((x: any) => x.puuid === puuid);
  if (!p || !md.match_id) return null;
  const team = (match.teams ?? []).find((t: any) => t.team_id === p.team_id);
  const won = team?.rounds?.won ?? null, lost = team?.rounds?.lost ?? null;
  const rounds = (won ?? 0) + (lost ?? 0) || (match.rounds?.length ?? 0);
  const st = p.stats ?? {};
  const shots = (st.headshots ?? 0) + (st.bodyshots ?? 0) + (st.legshots ?? 0);
  return {
    match_id: md.match_id,
    played_at: md.started_at ?? new Date().toISOString(),
    mode,
    map: md.map?.name ?? null,
    agent: p.agent?.name ?? null,
    kills: st.kills ?? null, deaths: st.deaths ?? null, assists: st.assists ?? null,
    acs: rounds ? Math.round((st.score ?? 0) / rounds) : null,
    hs_pct: shots ? Math.round((st.headshots / shots) * 1000) / 10 : null,
    rounds_won: won, rounds_lost: lost,
    won: team?.won ?? (won != null && lost != null ? won > lost : null),
  };
}
function parseV3(match: any, puuid: string, mode: string) {
  const md = match.metadata ?? {};
  const p = (match.players?.all_players ?? []).find((x: any) => x.puuid === puuid);
  if (!p || !md.matchid) return null;
  const team = match.teams?.[String(p.team).toLowerCase()] ?? {};
  const rounds = md.rounds_played || ((team.rounds_won ?? 0) + (team.rounds_lost ?? 0));
  const st = p.stats ?? {};
  const shots = (st.headshots ?? 0) + (st.bodyshots ?? 0) + (st.legshots ?? 0);
  return {
    match_id: md.matchid,
    played_at: md.game_start ? new Date(md.game_start * 1000).toISOString() : new Date().toISOString(),
    mode, map: md.map ?? null, agent: p.character ?? null,
    kills: st.kills ?? null, deaths: st.deaths ?? null, assists: st.assists ?? null,
    acs: rounds ? Math.round((st.score ?? 0) / rounds) : null,
    hs_pct: shots ? Math.round((st.headshots / shots) * 1000) / 10 : null,
    rounds_won: team.rounds_won ?? null, rounds_lost: team.rounds_lost ?? null,
    won: team.has_won ?? null,
  };
}

// ---------- Appels HenrikDev avec respect automatique de la limite ----------
// Chaque réponse indique combien de requêtes il reste et quand le compteur repart.
// On attend tout seul quand on approche de la limite, et on réessaie après un 429.
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let START = Date.now(); // remis à zéro à chaque appel de la fonction
const BUDGET_MS = 115_000; // la fonction doit finir avant la limite de Supabase (150 s)
let remaining = 30, resetAt = 0;

async function henrik(key: string, path: string, tries = 0): Promise<any> {
  // Presque plus de requêtes : on attend la remise à zéro du compteur (si le temps le permet)
  if (remaining <= 2 && resetAt > Date.now()) {
    const wait = resetAt - Date.now() + 300;
    if (Date.now() - START + wait > BUDGET_MS) throw new Error("BUDGET");
    await sleep(wait);
  }
  const res = await fetch(`${HENRIK}${path}`, { headers: { Authorization: key, Accept: "application/json" } });
  const rem = res.headers.get("x-ratelimit-remaining");
  const reset = res.headers.get("x-ratelimit-reset");
  if (rem != null && !isNaN(+rem)) remaining = +rem;
  if (reset != null && !isNaN(+reset)) resetAt = Date.now() + (+reset > 1e9 ? +reset * 1000 - Date.now() : +reset * 1000);
  if (res.status === 429) {
    let ra = +(res.headers.get("retry-after") ?? reset ?? 20);
    if (ra > 1e9) ra = (ra * 1000 - Date.now()) / 1000; // date absolue → secondes restantes
    const wait = Math.max(1, isNaN(ra) ? 20 : ra) * 1000 + 300;
    if (tries >= 2 || Date.now() - START + wait > BUDGET_MS) throw new Error("BUDGET");
    remaining = 0;
    await sleep(wait);
    return henrik(key, path, tries + 1);
  }
  if (res.status === 401 || res.status === 403) throw new Error("Clé HenrikDev refusée");
  if (res.status === 404) throw new Error("Riot ID introuvable");
  if (!res.ok) throw new Error(`HenrikDev ${res.status}`);
  return res.json();
}

// Seules les parties qui comptent : classées (compétitif), Premier, et customs (praccs, tournois)
const MODES = ["competitive", "premier", "custom"];

async function syncMember(db: any, key: string, m: any) {
  // 1. Compte Riot (puuid + région) : seulement si le Riot ID a changé
  const riotId = `${m.riot_name}#${m.riot_tag}`.toLowerCase();
  let puuid = m.riot_puuid, region = (m.region || "eu").toLowerCase();
  if (!puuid || m.riot_resolved !== riotId) {
    const acc = await henrik(key, `/v1/account/${encodeURIComponent(m.riot_name)}/${encodeURIComponent(m.riot_tag)}`);
    puuid = acc?.data?.puuid;
    if (!puuid) throw new Error("Compte Riot introuvable");
    region = (acc.data.region || region).toLowerCase();
    await db.from("ph_members").update({ riot_puuid: puuid, riot_resolved: riotId, region }).eq("id", m.id);
  }
  // 2. Dernières parties de chaque mode utile
  let total = 0;
  for (const mode of MODES) {
    let rows: any[] = [];
    try {
      const j = await henrik(key, `/v4/by-puuid/matches/${region}/pc/${puuid}?mode=${mode}&size=10`);
      rows = (j.data ?? []).map((x: any) => parseV4(x, puuid, mode)).filter(Boolean);
    } catch (e) {
      const msg = String((e as Error).message);
      if (msg.includes("refusée") || msg === "BUDGET") throw e;
      try {
        const j = await henrik(key, `/v3/by-puuid/matches/${region}/${puuid}?mode=${mode}&size=10`);
        rows = (j.data ?? []).map((x: any) => parseV3(x, puuid, mode)).filter(Boolean);
      } catch (e2) { if (String((e2 as Error).message) === "BUDGET") throw e2; /* pas de partie dans ce mode */ }
    }
    if (rows.length) {
      const { error } = await db.from("ph_stats").upsert(rows.map((r: any) => ({ ...r, member_id: m.id })));
      if (error) throw error;
      total += rows.length;
    }
  }
  // 3. Rang compétitif actuel (v3, repli v2)
  let rank: any = null;
  try {
    const j = await henrik(key, `/v3/by-puuid/mmr/${region}/pc/${puuid}`);
    const c = j.data?.current ?? {};
    rank = { rank_tier: c.tier?.id ?? null, rank_name: c.tier?.name ?? null, rank_rr: c.rr ?? null, rank_elo: c.elo ?? null, rank_peak: j.data?.peak?.tier?.name ?? null };
  } catch (e) {
    if (String((e as Error).message) === "BUDGET") throw e;
    try {
      const j = await henrik(key, `/v2/by-puuid/mmr/${region}/${puuid}`);
      const c = j.data?.current_data ?? {};
      rank = { rank_tier: c.currenttier ?? null, rank_name: c.currenttierpatched ?? null, rank_rr: c.ranking_in_tier ?? null, rank_elo: c.elo ?? null, rank_peak: j.data?.highest_rank?.patched_tier ?? null };
    } catch (_) { /* jamais classé */ }
  }
  await db.from("ph_members").update({ ...(rank ?? {}), rank_updated_at: new Date().toISOString(), stats_synced_at: new Date().toISOString() }).eq("id", m.id);
  return total;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  START = Date.now();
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
    let okCount = 0;
    for (const s of subs ?? []) {
      let code = 0, detail = "";
      try {
        code = await sendPush(s, {
          title: "PRIZM · Test", body: "Les rappels arrivent bien sur cet appareil.",
          url: APP_URL, tag: "prizm-test",
        }, vapid, 600);
        if (code === 404 || code === 410) await db.from("ph_push_subs").delete().eq("id", s.id);
        if (code < 300) okCount++;
        detail = `HTTP ${code}`;
      } catch (e) { detail = String((e as Error).message ?? e); }
      await db.from("ph_notif_log").insert({ member_id: memberId, kind: "test", channel: "push", ok: code > 0 && code < 300, detail });
    }
    return json({ devices: subs?.length ?? 0, ok: okCount });
  }

  if (action === "sync-stats") {
    if (!S.henrik_api_key) return json({ error: "Clé HenrikDev manquante (onglet Équipe)" }, 400);
    let q = db.from("ph_members").select("id,riot_name,riot_tag,region,riot_puuid,riot_resolved,stats_synced_at").not("riot_name", "is", null).not("riot_tag", "is", null)
      .order("stats_synced_at", { ascending: true, nullsFirst: true });
    if (isCron) q = q.or(`stats_synced_at.is.null,stats_synced_at.lt.${new Date(Date.now() - 3 * 3600e3).toISOString()}`);
    if (!isCron && body.member) q = q.eq("id", body.member);
    else if (!isCron && body.only_me) q = q.eq("id", memberId!);
    const { data: members } = await q;
    const result: Record<string, unknown> = {};
    let pending = 0;
    for (const m of members ?? []) {
      if (Date.now() - START > BUDGET_MS - 15_000) { pending++; continue; } // la suite au prochain passage
      try { result[m.id] = await syncMember(db, S.henrik_api_key, m); }
      catch (e) {
        const msg = String((e as Error).message ?? e);
        if (msg === "BUDGET") { pending++; result[m.id] = "Limite HenrikDev atteinte, reprise automatique dans 30 min"; }
        else result[m.id] = msg;
      }
    }
    await db.from("ph_status").upsert({ key: "stats", value: { result, pending, remaining }, updated_at: new Date().toISOString() });
    return json({ ok: true, result, pending });
  }
  return json({ error: "Action inconnue" }, 400);
});

// PRIZM-HUB — actions à la demande
//  - { action: "test-push" }   : envoie une notif de test sur mes appareils
//  - { action: "test-push-all" } : (admin) envoie une notif de test à toute l'équipe
//  - { action: "new-event" }   : prévient l'équipe d'un événement qu'on vient de créer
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

// ---------- Nouvel événement : prévenir l'équipe ----------
const TYPE_LABEL: Record<string, string> = {
  pracc: "Pracc", match: "Match", tournoi: "Tournoi", call: "Call", entrainement: "Entraînement", autre: "Événement",
};
const TZ = "Europe/Paris";
const parisDay = (d: Date) => new Intl.DateTimeFormat("fr-CA", { timeZone: TZ }).format(d);
const parisTime = (d: Date) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);
function dayLabel(d: Date) {
  const day = parisDay(d);
  if (day === parisDay(new Date())) return "Aujourd'hui";
  if (day === parisDay(new Date(Date.now() + 86400e3))) return "Demain";
  const s = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(d);
  return s[0].toUpperCase() + s.slice(1);
}

async function notifyNewEvent(db: any, S: any, memberId: string, eventId: unknown, count: unknown) {
  if (typeof eventId !== "string" || !/^[0-9a-f-]{36}$/i.test(eventId)) return json({ error: "Événement manquant" }, 400);
  const { data: e } = await db.from("ph_events").select("*").eq("id", eventId).maybeSingle();
  if (!e) return json({ error: "Événement introuvable" }, 404);
  // Seulement son créateur, et juste après la création
  if (e.created_by !== memberId || Date.now() - new Date(e.created_at).getTime() > 10 * 60e3) return json({ error: "Non autorisé" }, 403);
  const start = new Date(e.starts_at), left = start.getTime() - Date.now();
  if (e.cancelled || left <= 0) return json({ sent: 0, skipped: true });

  // Réserver l'envoi : jamais deux fois le même
  const { error: lockErr } = await db.from("ph_reminders_sent").insert({ event_id: e.id, kind: "new" });
  if (lockErr) return json({ sent: 0, skipped: true });
  // Événement tout proche : cette notif remplace le rappel qui partirait dans les 5 min.
  // Si ce rappel est déjà parti, on ne double pas. Avec Discord, on le laisse partir (il mentionne aussi sur Discord).
  const due = left <= 61 * 60e3 ? null : left <= 125 * 60e3 ? "relance" : left <= 24 * 3600e3 + 5 * 60e3 ? "24h" : null;
  if (due) {
    if (S.discord_webhook) return json({ sent: 0, skipped: true });
    const { error } = await db.from("ph_reminders_sent").insert({ event_id: e.id, kind: due });
    if (error) return json({ sent: 0, skipped: true });
  }

  const day = parisDay(start);
  const [{ data: subs }, { data: absences }] = await Promise.all([
    db.from("ph_push_subs").select("*").neq("member_id", memberId),
    db.from("ph_absences").select("member_id").lte("start_date", day).gte("end_date", day),
  ]);
  const away = new Set((absences ?? []).map((a: any) => a.member_id));
  const n = Math.min(12, Math.max(1, Math.floor(Number(count)) || 1));
  const name = e.opponent ? `${TYPE_LABEL[e.type] ?? "Événement"} vs ${e.opponent}` : (e.title || TYPE_LABEL[e.type]);
  const when = `${dayLabel(start)} · ${parisTime(start)}${e.map ? ` · ${e.map}` : ""}`;
  const payload = {
    title: `PRIZM · Nouveau : ${name}`,
    body: n > 1 ? `${when}\nChaque semaine, ${n} fois. Tu seras là ?` : `${when}\nPrésent ou absent ?`,
    // Série : on ouvre le planning pour répondre à chaque date
    url: n > 1 ? `${APP_URL}#/planning` : `${APP_URL}#/event/${e.id}`,
    actions: n > 1 ? [] : [{ action: "present", title: "Présent" }, { action: "absent", title: "Absent" }],
    eventId: e.id,
    tag: `prizm-${e.id}`,
  };
  const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: "mailto:prizm-hub@users.noreply.github.com" };
  const ttl = Math.floor(Math.min(24 * 3600, left / 1000));
  const reached = new Set<string>();
  await Promise.all((subs ?? []).filter((s: any) => !away.has(s.member_id)).map(async (s: any) => {
    let code = 0, detail = "";
    try {
      code = await sendPush(s, payload, vapid, ttl);
      detail = `HTTP ${code}`;
      if (code === 404 || code === 410) { await db.from("ph_push_subs").delete().eq("id", s.id); detail += " (abonnement expiré, supprimé)"; }
    } catch (err) { detail = String((err as Error).message ?? err); }
    const okSend = code > 0 && code < 300;
    if (okSend) reached.add(s.member_id);
    await db.from("ph_notif_log").insert({ event_id: e.id, member_id: s.member_id, kind: "new", channel: "push", ok: okSend, detail });
  }));
  return json({ sent: reached.size });
}

// ---------- Test général : tous les appareils de tous les membres (admin) ----------
async function testPushAll(db: any, S: any, memberId: string) {
  const { data: me } = await db.from("ph_members").select("is_admin,display_name").eq("id", memberId).maybeSingle();
  if (!me?.is_admin) return json({ error: "Réservé aux admins" }, 403);
  // Une fois par minute au maximum, pour éviter le spam
  const { data: recent } = await db.from("ph_notif_log").select("id").eq("kind", "test-all")
    .gt("created_at", new Date(Date.now() - 60e3).toISOString()).limit(1);
  if (recent?.length) return json({ cooldown: true });

  const [{ data: members, error: e1 }, { data: subs, error: e2 }] = await Promise.all([
    db.from("ph_members").select("id"),
    db.from("ph_push_subs").select("*"),
  ]);
  if (e1 || e2) return json({ error: "Lecture des appareils impossible" }, 500);
  const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: "mailto:prizm-hub@users.noreply.github.com" };
  const payload = {
    title: "PRIZM · Test", body: `Test envoyé par ${me.display_name}. Si tu vois ça, tes rappels marchent.`,
    url: APP_URL, tag: "prizm-test-all",
  };
  const reached = new Set<string>();
  let okCount = 0;
  await Promise.all((subs ?? []).map(async (s: any) => {
    let code = 0, detail = "";
    try {
      code = await sendPush(s, payload, vapid, 3600);
      detail = `HTTP ${code}`;
      if (code === 404 || code === 410) { await db.from("ph_push_subs").delete().eq("id", s.id); detail += " (abonnement expiré, supprimé)"; }
    } catch (err) { detail = String((err as Error).message ?? err); }
    const okSend = code > 0 && code < 300;
    if (okSend) { okCount++; reached.add(s.member_id); }
    await db.from("ph_notif_log").insert({ member_id: s.member_id, kind: "test-all", channel: "push", ok: okSend, detail });
  }));
  return json({
    devices: subs?.length ?? 0, ok: okCount, reached: reached.size, total: members?.length ?? 0,
    missing: (members ?? []).filter((m: any) => !reached.has(m.id)).map((m: any) => m.id),
  });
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

  if (action === "test-push-all" && memberId) return testPushAll(db, S, memberId);

  if (action === "new-event" && memberId) return notifyNewEvent(db, S, memberId, body.event, body.count);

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

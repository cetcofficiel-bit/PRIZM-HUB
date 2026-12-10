// ============================================================
//  PRIZM-HUB — l'espace de l'équipe PRIZM
//  Planning · Dispos · Progression · Équipe
// ============================================================
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_KEY, VAPID_PUBLIC_KEY } from "./config.js";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// ---------- État global ----------
const S = {
  session: null, me: null, members: [], startedFor: null,
  planTab: "avenir", dispoView: "moi", statsMember: null, statsMode: "compet",
  installPrompt: null, timers: [], lastRender: 0,
};

// ---------- Constantes ----------
const TYPES = {
  pracc: "Pracc", match: "Match", tournoi: "Tournoi", call: "Call", entrainement: "Entraînement", autre: "Autre",
};
const COMPETITIVE_TYPES = ["pracc", "match", "tournoi"];
const MAPS = ["Abyss", "Ascent", "Bind", "Breeze", "Corrode", "Fracture", "Haven", "Icebox", "Lotus", "Pearl", "Split", "Sunset"];
const ROLES = ["Duelist", "Initiator", "Controller", "Sentinel", "Flex", "IGL"];
const STATUS = { titulaire: "Titulaire", remplacant: "Remplaçant", staff: "Staff / coach" };
const STATUS_ORDER = { titulaire: 0, remplacant: 1, staff: 2 };
const RSVP = { present: "Présent", peut_etre: "Peut-être", absent: "Absent" };
const REGIONS = { eu: "Europe", na: "Amérique du Nord", latam: "LATAM", br: "Brésil", ap: "Asie-Pacifique", kr: "Corée" };
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const DAYS_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1];
const ROUTINE_PRESETS = [
  ["Aim trainer", "Aim Lab / Kovaak's — 15 min"],
  ["Deathmatch", "2 DM en jouant comme en match"],
  ["Range", "Lineups / util de ton agent — 10 min"],
  ["VOD", "Revoir un round perdu — 15 min"],
];

const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="1.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  chart: '<path d="M3 20h18M6 16l4-5 4 3 5-7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.6 5.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  maybe: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  flame: '<path d="M12 21c4 0 7-2.7 7-6.8 0-4.2-3.4-6.5-4.7-10.2-1.5 2-2 3.6-1.8 5.2C10.6 8 9.6 6.6 9.3 5 7 7.6 5 10.6 5 14.2 5 18.3 8 21 12 21z"/>',
  download: '<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M4 20h16"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
};
const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

// ---------- Utilitaires ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const todayKey = () => dayKey(new Date());
const wdIdx = (d) => (new Date(d).getDay() + 6) % 7;
const fmtTime = (d) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const fmtDate = (d, o = {}) => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", ...o });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function relDay(d) {
  const k = dayKey(d), t = new Date();
  if (k === dayKey(t)) return "Aujourd'hui";
  if (k === dayKey(+t + 864e5)) return "Demain";
  if (k === dayKey(+t - 864e5)) return "Hier";
  return cap(fmtDate(d));
}
const hourLabel = (h) => `${pad(h)}h`;
const eventName = (e) => (e.opponent ? `${TYPES[e.type] ?? "Event"} vs ${e.opponent}` : e.title);
const eventEnd = (e) => new Date(e.ends_at || +new Date(e.starts_at) + 2 * 3600e3);
const member = (id) => S.members.find((m) => m.id === id);
const sortMembers = (arr) => [...arr].sort((a, b) => (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) || a.display_name.localeCompare(b.display_name));
const titulaires = () => S.members.filter((m) => m.status === "titulaire");
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function avatar(m, cls = "") {
  if (!m) return `<div class="avatar ${cls}">?</div>`;
  if (m.avatar_url) return `<img class="avatar ${cls}" src="${esc(m.avatar_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  return `<div class="avatar ${cls}">${esc(m.display_name.slice(0, 2).toUpperCase())}</div>`;
}
function ok(res) { if (res.error) throw res.error; return res.data; }
function toast(msg, err = false) {
  const t = document.createElement("div");
  t.className = "toast" + (err ? " err" : "");
  t.textContent = msg;
  $("#toast-root").appendChild(t);
  setTimeout(() => t.remove(), err ? 4500 : 2600);
}
async function act(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; }
  catch (e) { console.error(e); toast(friendlyError(e), true); return undefined; }
}
function friendlyError(e) {
  const m = e?.message || String(e);
  if (/Failed to fetch|NetworkError/i.test(m)) return "Pas de connexion internet";
  if (/JWT|session/i.test(m)) return "Session expirée, reconnecte-toi";
  return m;
}
function clearTimers() { S.timers.forEach(clearInterval); S.timers = []; }

// ---------- Modale ----------
function openModal(title, html, onMount) {
  const root = $("#modal-root");
  const bg = document.createElement("div");
  bg.className = "modal-bg";
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="grab"></div>
    <div class="modal-head"><h2>${esc(title)}</h2><button class="btn icon ghost" data-close aria-label="Fermer">${icon("x")}</button></div>
    <div class="modal-body">${html}</div></div>`;
  const close = () => { bg.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  bg.addEventListener("click", (e) => { if (e.target === bg || e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", onKey);
  root.appendChild(bg);
  onMount?.(bg.querySelector(".modal"), close);
  return close;
}

// ============================================================
//  Démarrage & connexion
// ============================================================
async function boot() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.installPrompt = e; });
  window.addEventListener("hashchange", () => { if (S.me) route(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && S.me && Date.now() - S.lastRender > 60e3 && !$(".modal-bg")) route();
  });
  const { data } = await sb.auth.getSession();
  S.session = data.session;
  sb.auth.onAuthStateChange((_ev, session) => {
    const changed = (session?.user?.id || null) !== (S.session?.user?.id || null);
    S.session = session;
    if (changed) start();
  });
  start();
}

async function start() {
  const uid = S.session?.user?.id || null;
  S.startedFor = uid;
  if (!uid) { S.me = null; return renderLogin(); }
  const me = await sb.from("ph_members").select("*").eq("id", uid).maybeSingle();
  if (S.startedFor !== uid) return;
  if (me.error) { renderFatal(me.error); return; }
  if (!me.data) return renderJoin();
  S.me = me.data;
  await loadMembers();
  syncDiscordProfile();
  renderShell();
  route();
  refreshPushSubscription();
}

async function loadMembers() {
  S.members = sortMembers(ok(await sb.from("ph_members").select("*")) || []);
  S.me = member(S.session.user.id) || S.me;
}

function discordMeta() {
  const md = S.session?.user?.user_metadata || {};
  return {
    name: md.custom_claims?.global_name || md.full_name || md.name || md.user_name || "Joueur",
    avatar: md.avatar_url || md.picture || null,
  };
}
async function syncDiscordProfile() {
  const { avatar: a } = discordMeta();
  if (a && a !== S.me.avatar_url) {
    await sb.from("ph_members").update({ avatar_url: a }).eq("id", S.me.id);
    S.me.avatar_url = a;
  }
}

function renderLogin() {
  clearTimers();
  $("#app").innerHTML = `<div class="auth"><div class="auth-card">
    <span class="logo-chrome" role="img" aria-label="PRIZM"></span>
    <div class="hub">Hub</div>
    <p>Planning, dispos et progression de l'équipe, au même endroit.</p>
    <button class="btn block discord-btn" id="login">Se connecter avec Discord</button>
    <p class="tiny dim" style="margin-top:18px">Réservé aux membres de PRIZM.</p>
  </div></div>`;
  $("#login").onclick = () => act(async () => {
    ok(await sb.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: location.origin + location.pathname, scopes: "identify" },
    }));
  });
}

function renderJoin() {
  clearTimers();
  const { name, avatar: a } = discordMeta();
  $("#app").innerHTML = `<div class="auth"><div class="auth-card">
    <span class="logo-chrome" role="img" aria-label="PRIZM"></span>
    <div class="hub">Hub</div>
    <div class="card stack" style="text-align:left">
      <div class="row">${avatar({ display_name: name, avatar_url: a }, "lg")}<div><div class="tiny muted">Connecté en tant que</div><b>${esc(name)}</b></div></div>
      <label class="field">Code équipe
        <input class="input code-input" id="code" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="······">
      </label>
      <button class="btn primary block" id="join">Rejoindre PRIZM</button>
      <p class="tiny muted" style="margin:0">Le code est dans l'onglet Équipe de PRIZM-HUB d'un membre déjà inscrit.</p>
    </div>
    <button class="btn ghost sm" id="out" style="margin-top:14px">Pas le bon compte ? Se déconnecter</button>
  </div></div>`;
  const go = () => act(async () => {
    const code = $("#code").value.trim();
    if (code.length < 4) throw new Error("Entre le code équipe");
    ok(await sb.rpc("ph_join", { code, name, avatar: a }));
    await start();
  });
  $("#join").onclick = go;
  $("#code").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  $("#out").onclick = () => sb.auth.signOut();
}

function renderFatal(err) {
  $("#app").innerHTML = `<div class="auth"><div class="auth-card"><span class="logo-chrome" role="img" aria-label="PRIZM"></span>
    <p>Impossible de charger PRIZM-HUB.<br><span class="tiny">${esc(friendlyError(err))}</span></p>
    <button class="btn" onclick="location.reload()">Réessayer</button></div></div>`;
}

// ============================================================
//  Coquille + routeur
// ============================================================
const NAV = [
  ["#/", "home", "Accueil"],
  ["#/planning", "cal", "Planning"],
  ["#/dispos", "grid", "Dispos"],
  ["#/progres", "chart", "Progrès"],
  ["#/equipe", "users", "Équipe"],
];
function renderShell() {
  $("#app").innerHTML = `<div class="shell">
    <header class="topbar"><span class="logo-chrome" role="img" aria-label="PRIZM"></span><span class="hub">Hub</span><span class="spacer"></span>
      <a href="#/equipe" aria-label="Mon profil">${avatar(S.me)}</a></header>
    <nav class="tabs">
      <div class="brand"><span class="logo-chrome" role="img" aria-label="PRIZM"></span><div class="hub">Hub</div></div>
      ${NAV.map(([h, ic, l]) => `<a href="${h}" data-nav="${h}">${icon(ic)}<span>${l}</span></a>`).join("")}
      <div class="me">${avatar(S.me, "sm")}<span class="grow">${esc(S.me.display_name)}</span></div>
    </nav>
    <main id="view"></main>
  </div>`;
}

const ROUTES = [
  [/^#\/planning$/, (el) => pagePlanning(el)],
  [/^#\/event\/([\w-]+)$/, (el, m) => pageEvent(el, m[1])],
  [/^#\/dispos$/, (el) => pageDispos(el)],
  [/^#\/progres(?:\/(stats|routine|retours))?$/, (el, m) => pageProgres(el, m[1] || "stats")],
  [/^#\/equipe$/, (el) => pageEquipe(el)],
];
let routeSeq = 0;
async function route() {
  if (!$("#view")) renderShell();
  clearTimers();
  const hash = location.hash || "#/";
  const seq = ++routeSeq;
  const view = $("#view");
  const navKey = hash.startsWith("#/event") ? "#/planning" : (NAV.find(([h]) => h !== "#/" && hash.startsWith(h))?.[0] || "#/");
  $$("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === navKey));
  const r = ROUTES.map(([re, fn]) => [hash.match(re), fn]).find(([m]) => m);
  const box = document.createElement("div");
  try {
    if (r) await r[1](box, r[0]); else await pageHome(box);
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div class="card empty"><b>Oups</b>${esc(friendlyError(e))}<br><br><button class="btn sm" id="retry">Réessayer</button></div>`;
    box.querySelector("#retry")?.addEventListener("click", route);
  }
  if (seq !== routeSeq) return;
  const changed = S.lastHash !== hash;
  S.lastHash = hash;
  view.classList.toggle("view-enter", changed);
  view.replaceChildren(box);
  S.lastRender = Date.now();
  if (!hash.startsWith("#/event")) window.scrollTo(0, 0);
}

// ============================================================
//  Données partagées
// ============================================================
async function fetchRsvps(ids) {
  if (!ids.length) return [];
  return ok(await sb.from("ph_rsvps").select("*").in("event_id", ids)) || [];
}
async function setRsvp(eventId, status, comment) {
  const row = { event_id: eventId, member_id: S.me.id, status };
  if (comment !== undefined) row.comment = comment || null;
  ok(await sb.from("ph_rsvps").upsert(row));
}
function rsvpButtons(eventId, current) {
  return `<div class="rsvp" data-rsvp="${eventId}">
    <button class="present ${current === "present" ? "on" : ""}" data-s="present">${icon("check")} Présent</button>
    <button class="peut_etre ${current === "peut_etre" ? "on" : ""}" data-s="peut_etre">${icon("maybe")} Peut-être</button>
    <button class="absent ${current === "absent" ? "on" : ""}" data-s="absent">${icon("x")} Absent</button>
  </div>`;
}
function bindRsvp(el, after) {
  $$("[data-rsvp]", el).forEach((box) => box.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-s]");
    if (!b) return;
    $$("button", box).forEach((x) => x.classList.toggle("on", x === b));
    act(async () => { await setRsvp(box.dataset.rsvp, b.dataset.s); after?.(); }, b.dataset.s === "absent" ? "Absence notée" : "Réponse enregistrée");
  }));
}
function counts(rs) {
  const c = { present: 0, peut_etre: 0, absent: 0 };
  rs.forEach((r) => c[r.status]++);
  return c;
}
function countsHTML(rs) {
  const c = counts(rs);
  return `<div class="counts"><span><i class="dot present"></i>${c.present}</span><span><i class="dot peut_etre"></i>${c.peut_etre}</span><span><i class="dot absent"></i>${c.absent}</span></div>`;
}
function evRow(e, rs) {
  const mine = rs.find((r) => r.member_id === S.me.id)?.status;
  return `<a class="ev tc-${e.type} ${e.cancelled ? "cancelled" : ""}" href="#/event/${e.id}">
    <div class="time mono">${fmtTime(e.starts_at)}<small>${e.ends_at ? fmtTime(e.ends_at) : ""}</small></div>
    <div class="grow"><div class="title">${esc(eventName(e))}</div>
      <div class="meta"><span class="badge t-${e.type}">${TYPES[e.type]}</span>${e.cancelled ? '<span class="badge bad">Annulé</span>' : ""}${e.map ? `<span>${esc(e.map)}</span>` : ""}${e.score_us != null ? `<span class="${e.score_us > e.score_them ? "w" : "l"}">${e.score_us}–${e.score_them}</span>` : ""}</div></div>
    <div class="stack" style="gap:6px;align-items:flex-end">${countsHTML(rs)}<span class="row tiny muted" style="gap:5px">Moi <i class="dot ${mine || "none"}"></i></span></div>
  </a>`;
}

// ============================================================
//  ACCUEIL
// ============================================================
async function pageHome(el) {
  const now = Date.now();
  const events = (ok(await sb.from("ph_events").select("*").eq("cancelled", false)
    .gte("starts_at", new Date(now - 6 * 3600e3).toISOString())
    .lte("starts_at", new Date(now + 21 * 864e5).toISOString())
    .order("starts_at")) || []).filter((e) => eventEnd(e) > now);
  const [rsvps, routine] = await Promise.all([fetchRsvps(events.map((e) => e.id)), loadRoutine(S.me.id)]);
  const rsOf = (id) => rsvps.filter((r) => r.event_id === id);
  const myStatus = (id) => rsvps.find((r) => r.event_id === id && r.member_id === S.me.id)?.status;
  const next = events[0];
  const pending = events.filter((e) => !myStatus(e.id) && e !== next).slice(0, 6);
  const later = events.slice(1, 6);
  const first = S.me.display_name.split(/\s+/)[0];

  el.innerHTML = `
    <div class="page-head"><div><div class="kicker">PRIZM-HUB</div><h1>Salut ${esc(first)}</h1></div>
      <a class="btn primary sm" href="#/planning" data-new>${icon("plus")} Event</a></div>
    <div class="stack">
      ${await pushNoticeHTML()}
      ${next ? `
      <div class="card hero cut">
        <div class="row between"><span class="badge t-${next.type}">${TYPES[next.type]}</span><span class="tiny muted">Prochain événement</span></div>
        <h2 style="font-size:1.45rem;margin-top:12px">${esc(eventName(next))}</h2>
        <div class="muted" style="margin-top:4px">${relDay(next.starts_at)} · ${fmtTime(next.starts_at)}${next.map ? ` · ${esc(next.map)}` : ""}</div>
        <div class="countdown" id="cd"></div>
        ${rsvpButtons(next.id, myStatus(next.id))}
        <div class="row between" style="margin-top:14px">${countsHTML(rsOf(next.id))}<a class="btn sm ghost" href="#/event/${next.id}">Détails →</a></div>
      </div>` : `
      <div class="card hero cut empty"><b>Rien de prévu</b>Aucun pracc ni match dans les 3 prochaines semaines.<br><br>
        <button class="btn primary" data-new>${icon("plus")} Créer un événement</button></div>`}

      ${pending.length ? `<div class="card"><div class="card-title"><h2>À toi de répondre</h2><span class="badge warn">${pending.length}</span></div>
        ${pending.map((e) => `<div class="stack" style="gap:8px;padding:10px 0;border-bottom:1px solid var(--line)">
          <a class="row between" href="#/event/${e.id}"><div><b>${esc(eventName(e))}</b><div class="tiny muted">${relDay(e.starts_at)} · ${fmtTime(e.starts_at)}</div></div><span class="badge t-${e.type}">${TYPES[e.type]}</span></a>
          ${rsvpButtons(e.id, null)}</div>`).join("")}</div>` : ""}

      <div class="grid two">
        <div class="card"><div class="card-title"><h2>À venir</h2><a class="tiny muted" href="#/planning">Tout voir →</a></div>
          ${later.length ? later.map((e) => evRow(e, rsOf(e.id))).join("") : '<div class="muted small">Rien d\'autre pour l\'instant.</div>'}
        </div>
        <a class="card" href="#/progres/routine" style="display:block">
          <div class="card-title"><h2>Routine du jour</h2>${icon("flame", "flame")}</div>
          ${routine.items.length ? `
            <div class="streak"><div class="num prism-text">${routine.streak}</div><div class="muted small">jour${routine.streak > 1 ? "s" : ""} d'affilée<br>routine complète</div></div>
            <div style="margin:14px 0 6px" class="row between small"><span>Aujourd'hui</span><b class="mono">${routine.todayDone}/${routine.items.length}</b></div>
            <div class="progress"><div style="width:${Math.round((routine.todayDone / routine.items.length) * 100)}%"></div></div>`
          : '<div class="muted small">Crée ta routine d\'entraînement (aim, DM, range…) et coche-la chaque jour.</div>'}
        </a>
      </div>
    </div>`;

  bindRsvp(el, () => setTimeout(route, 300));
  $$("[data-new]", el).forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openEventForm(); }));
  bindPushNotice(el);
  if (next) {
    const cd = $("#cd", el);
    const tick = () => {
      const ms = new Date(next.starts_at) - Date.now();
      if (ms <= 0) { cd.innerHTML = `<div style="min-width:auto;padding:10px 16px"><b style="font-size:1.1rem">En cours</b></div>`; return; }
      const d = Math.floor(ms / 864e5), h = Math.floor(ms / 3600e3) % 24, m = Math.floor(ms / 60e3) % 60, s = Math.floor(ms / 1e3) % 60;
      cd.innerHTML = (d ? `<div><b>${d}</b><span>jours</span></div>` : "") + `<div><b>${pad(h)}</b><span>h</span></div><div><b>${pad(m)}</b><span>min</span></div>` + (d ? "" : `<div><b>${pad(s)}</b><span>sec</span></div>`);
    };
    tick();
    S.timers.push(setInterval(tick, 1000));
  }
}

// ============================================================
//  PLANNING
// ============================================================
async function pagePlanning(el) {
  const now = Date.now();
  let q = sb.from("ph_events").select("*");
  q = S.planTab === "avenir"
    ? q.gte("starts_at", new Date(now - 6 * 3600e3).toISOString()).order("starts_at").limit(150)
    : q.lt("starts_at", new Date(now).toISOString()).order("starts_at", { ascending: false }).limit(60);
  let events = ok(await q) || [];
  if (S.planTab === "avenir") events = events.filter((e) => eventEnd(e) > now);
  else events = events.filter((e) => eventEnd(e) <= now);
  const rsvps = await fetchRsvps(events.map((e) => e.id));
  const groups = new Map();
  events.forEach((e) => { const k = dayKey(e.starts_at); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });

  el.innerHTML = `
    <div class="page-head"><div><div class="kicker">Praccs · matchs · tournois · calls</div><h1>Planning</h1></div>
      <button class="btn primary" id="new">${icon("plus")} Nouveau</button></div>
    <div class="row between wrap" style="margin-bottom:16px">
      <div class="seg"><button data-tab="avenir" class="${S.planTab === "avenir" ? "on" : ""}">À venir</button><button data-tab="passes" class="${S.planTab === "passes" ? "on" : ""}">Passés</button></div>
      <div class="legend"><span class="row" style="gap:6px"><span class="dot present"></span>présent</span><span class="row" style="gap:6px"><span class="dot peut_etre"></span>peut-être</span><span class="row" style="gap:6px"><span class="dot absent"></span>absent</span></div>
    </div>
    ${events.length ? [...groups].map(([k, evs]) => `
      <div class="day-group"><div class="day-label ${k === todayKey() ? "today" : ""}">${relDay(evs[0].starts_at)}</div>
        ${evs.map((e) => evRow(e, rsvps.filter((r) => r.event_id === e.id))).join("")}</div>`).join("")
    : `<div class="card empty"><b>${S.planTab === "avenir" ? "Aucun événement prévu" : "Pas encore d'historique"}</b>${S.planTab === "avenir" ? "Ajoute un pracc, un match ou un call avec le bouton +." : "Les événements passés apparaîtront ici."}</div>`}
    <button class="fab" id="fab" aria-label="Nouvel événement">${icon("plus")}</button>`;
  $$("[data-tab]", el).forEach((b) => b.onclick = () => { S.planTab = b.dataset.tab; route(); });
  $("#new", el).onclick = () => openEventForm();
  $("#fab", el).onclick = () => openEventForm();
}

// ---------- Détail d'un événement ----------
async function pageEvent(el, id) {
  const e = ok(await sb.from("ph_events").select("*").eq("id", id).maybeSingle());
  if (!e) { el.innerHTML = `<a class="btn ghost sm" href="#/planning">${icon("back")} Planning</a><div class="card empty" style="margin-top:12px"><b>Événement introuvable</b>Il a peut-être été supprimé.</div>`; return; }
  const started = new Date(e.starts_at) <= Date.now();
  const [rsvps, feedback, myFb] = await Promise.all([
    fetchRsvps([id]),
    started ? sb.from("ph_feedback").select("id,event_id,target_id,kind,content,created_at").eq("event_id", id).order("created_at", { ascending: false }).then(ok) : [],
    started ? sb.rpc("ph_my_feedback_ids").then(ok) : [],
  ]);
  const st = (mid) => rsvps.find((r) => r.member_id === mid);
  const mine = st(S.me.id);
  const tit = titulaires();
  const titOk = tit.filter((m) => st(m.id)?.status === "present").length;
  const titMaybe = tit.filter((m) => st(m.id)?.status === "peut_etre").length;
  const missing = Math.max(0, Math.min(5, tit.length || 5) - titOk);
  const subs = S.members.filter((m) => m.status === "remplacant");
  const creator = member(e.created_by);
  const myFbIds = new Set((myFb || []).map((x) => (typeof x === "string" ? x : Object.values(x)[0])));
  const competitive = COMPETITIVE_TYPES.includes(e.type);

  const memberLine = (m) => {
    const r = st(m.id);
    return `<div class="mrow">${avatar(m, "sm")}<div class="grow"><span class="name">${esc(m.display_name)}</span>${m.id === S.me.id ? ' <span class="tiny muted">(toi)</span>' : ""}
      ${r?.comment ? `<div class="tiny muted">« ${esc(r.comment)} »</div>` : ""}</div>
      <span class="row tiny ${r ? "" : "dim"}" style="gap:6px">${r ? RSVP[r.status] : "Pas répondu"} <i class="dot ${r?.status || "none"}"></i></span></div>`;
  };

  el.innerHTML = `
    <a class="btn ghost sm" href="#/planning" style="margin:-6px 0 10px -8px">${icon("back")} Planning</a>
    <div class="grid two">
      <div class="stack">
        <div class="card hero cut">
          <div class="row wrap"><span class="badge t-${e.type}">${TYPES[e.type]}</span>${e.cancelled ? '<span class="badge bad">Annulé</span>' : ""}${e.map ? `<span class="badge">${esc(e.map)}</span>` : ""}</div>
          <h1 style="font-size:1.5rem;margin-top:12px">${esc(eventName(e))}</h1>
          <div class="muted" style="margin-top:6px">${cap(fmtDate(e.starts_at))}<br>${fmtTime(e.starts_at)}${e.ends_at ? ` → ${fmtTime(e.ends_at)}` : ""}</div>
          ${e.notes ? `<div class="divider"></div><div style="white-space:pre-wrap;line-height:1.5">${esc(e.notes)}</div>` : ""}
          <div class="divider"></div>
          <div class="row wrap">
            <button class="btn sm" id="edit">${icon("edit")} Modifier</button>
            <button class="btn sm" id="cancel">${icon("ban")} ${e.cancelled ? "Rétablir" : "Annuler"}</button>
            <button class="btn sm danger" id="del">${icon("trash")} Supprimer</button>
          </div>
          ${creator ? `<div class="tiny dim" style="margin-top:10px">Créé par ${esc(creator.display_name)}</div>` : ""}
        </div>

        ${!started && !e.cancelled ? `<div class="card"><h2>Ta réponse</h2>${rsvpButtons(e.id, mine?.status)}
          <input class="input" id="comment" placeholder="Un mot ? (ex. en retard de 10 min)" value="${esc(mine?.comment || "")}" style="margin-top:10px" maxlength="120"></div>` : ""}

        ${started && competitive ? `<div class="card"><h2>Résultat</h2>
          <div class="form-grid">
            <label class="field">PRIZM<input class="input mono" id="su" type="number" min="0" max="99" inputmode="numeric" value="${e.score_us ?? ""}"></label>
            <label class="field">Adversaire<input class="input mono" id="st" type="number" min="0" max="99" inputmode="numeric" value="${e.score_them ?? ""}"></label>
            <label class="field full">Map<select class="input" id="smap"><option value="">—</option>${MAPS.map((m) => `<option ${m === e.map ? "selected" : ""}>${m}</option>`).join("")}</select></label>
          </div>
          <button class="btn block" id="saveScore" style="margin-top:12px">Enregistrer le score</button></div>` : ""}

        ${started ? `<div class="card"><div class="card-title"><h2>Retours anonymes</h2><button class="btn sm primary" id="fb">${icon("plus")} Retour</button></div>
          <p class="small muted" style="margin-top:-4px">Ce qui a marché, ce qu'on doit bosser. Le nom de l'auteur n'est jamais affiché.</p>
          ${feedback.length ? feedback.map((f) => fbHTML(f, myFbIds.has(f.id), true)).join("") : '<div class="muted small">Aucun retour pour l\'instant.</div>'}</div>` : ""}
      </div>

      <div class="card">
        <div class="card-title"><h2>Présences</h2>${countsHTML(rsvps)}</div>
        ${!started && !e.cancelled && tit.length ? (missing === 0
          ? '<div class="notice" style="margin-bottom:10px">' + icon("check") + '<div><b>Les 5 titulaires sont là</b></div></div>'
          : `<div class="notice warn" style="margin-bottom:10px">${icon("info")}<div><b>Il manque ${missing} titulaire${missing > 1 ? "s" : ""}</b>${titMaybe ? ` (${titMaybe} peut-être)` : ""}
            ${subs.length ? `<p>Remplaçants : ${subs.map((m) => `${esc(m.display_name)} (${st(m.id) ? RSVP[st(m.id).status].toLowerCase() : "pas répondu"})`).join(", ")}</p>` : ""}</div></div>`) : ""}
        ${["titulaire", "remplacant", "staff"].map((s) => {
          const ms = S.members.filter((m) => m.status === s);
          return ms.length ? `<div class="section-label">${STATUS[s]}s</div>${ms.map(memberLine).join("")}` : "";
        }).join("")}
      </div>
    </div>`;

  bindRsvp(el, () => setTimeout(route, 250));
  $("#comment", el)?.addEventListener("change", (ev) => act(async () => {
    await setRsvp(e.id, $(".rsvp button.on", el)?.dataset.s || mine?.status || "present", ev.target.value.trim());
  }, "Commentaire enregistré"));
  $("#edit", el).onclick = () => openEventForm(e);
  $("#cancel", el).onclick = () => act(async () => { ok(await sb.from("ph_events").update({ cancelled: !e.cancelled }).eq("id", e.id)); route(); }, e.cancelled ? "Événement rétabli" : "Événement annulé");
  $("#del", el).onclick = () => confirmModal("Supprimer cet événement ?", "Les réponses et les retours liés seront aussi supprimés.", "Supprimer", async () => {
    ok(await sb.from("ph_events").delete().eq("id", e.id));
    toast("Événement supprimé");
    location.hash = "#/planning";
  });
  $("#saveScore", el)?.addEventListener("click", () => act(async () => {
    const v = (x) => (x === "" ? null : Math.max(0, parseInt(x, 10)));
    ok(await sb.from("ph_events").update({ score_us: v($("#su", el).value), score_them: v($("#st", el).value), map: $("#smap", el).value || null }).eq("id", e.id));
  }, "Score enregistré"));
  $("#fb", el)?.addEventListener("click", () => openFeedbackForm(e.id));
  bindFbDelete(el);
}

function confirmModal(title, text, btn, fn) {
  openModal(title, `<p class="muted" style="margin-top:0">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>Retour</button><button class="btn danger" id="yes">${esc(btn)}</button></div>`,
    (m, close) => { $("#yes", m).onclick = () => act(async () => { await fn(); close(); }); });
}

// ---------- Formulaire événement ----------
function openEventForm(e = null, pre = {}) {
  const start = e ? new Date(e.starts_at) : null;
  const dur = e?.ends_at ? Math.round((new Date(e.ends_at) - start) / 60e3) : (pre.duration || 120);
  const type = e?.type || pre.type || "pracc";
  const date = e ? dayKey(start) : (pre.date || todayKey());
  const time = e ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : (pre.time || "21:00");
  const durOpts = [30, 60, 90, 120, 150, 180, 240, 300];
  if (!durOpts.includes(dur)) durOpts.push(dur);
  const html = `
    <div class="stack">
      <div class="chips" id="types">${Object.entries(TYPES).map(([k, v]) => `<button type="button" class="chip ${k === type ? "on" : ""}" data-t="${k}">${v}</button>`).join("")}</div>
      <div class="form-grid">
        <label class="field full" id="oppField">Adversaire<input class="input" id="opp" maxlength="60" placeholder="Nom de l'équipe adverse" value="${esc(e?.opponent || "")}"></label>
        <label class="field full">Titre <span class="dim" style="text-transform:none">(optionnel)</span><input class="input" id="title" maxlength="80" placeholder="Ex : Call strats Ascent" value="${esc(e && !e.opponent ? e.title : "")}"></label>
        <label class="field">Date<input class="input" id="date" type="date" value="${date}" required></label>
        <label class="field">Heure<input class="input" id="time" type="time" value="${time}" step="300" required></label>
        <label class="field">Durée<select class="input" id="dur">${durOpts.sort((a, b) => a - b).map((d) => `<option value="${d}" ${d === dur ? "selected" : ""}>${d >= 60 ? `${Math.floor(d / 60)} h${d % 60 ? pad(d % 60) : ""}` : `${d} min`}</option>`).join("")}</select></label>
        <label class="field">Map<select class="input" id="map"><option value="">—</option>${MAPS.map((m) => `<option ${m === (e?.map || pre.map) ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        <label class="field full">Notes<textarea class="input" id="notes" maxlength="1000" placeholder="Lien du lobby, format, strats à tester…">${esc(e?.notes || "")}</textarea></label>
        ${e ? "" : `<label class="field full">Répéter<select class="input" id="rep"><option value="1">Non</option><option value="4">Chaque semaine, 4 fois</option><option value="8">Chaque semaine, 8 fois</option><option value="12">Chaque semaine, 12 fois</option></select></label>`}
      </div>
      <button class="btn primary block" id="save">${e ? "Enregistrer" : "Créer l'événement"}</button>
      ${e ? "" : '<p class="tiny muted" style="margin:0;text-align:center">Toute l\'équipe recevra un rappel la veille et 1 h avant.</p>'}
    </div>`;
  openModal(e ? "Modifier l'événement" : "Nouvel événement", html, (m, close) => {
    let t = type;
    const sync = () => { $("#oppField", m).classList.toggle("hidden", !COMPETITIVE_TYPES.includes(t)); };
    sync();
    $("#types", m).onclick = (ev) => {
      const b = ev.target.closest("[data-t]"); if (!b) return;
      t = b.dataset.t; $$("[data-t]", m).forEach((x) => x.classList.toggle("on", x === b)); sync();
    };
    $("#save", m).onclick = () => act(async () => {
      const d = $("#date", m).value, h = $("#time", m).value;
      if (!d || !h) throw new Error("Choisis une date et une heure");
      const s = new Date(`${d}T${h}`);
      if (isNaN(s)) throw new Error("Date invalide");
      const opp = COMPETITIVE_TYPES.includes(t) ? $("#opp", m).value.trim() : "";
      const title = $("#title", m).value.trim() || (opp ? `${TYPES[t]} vs ${opp}` : TYPES[t]);
      const minutes = parseInt($("#dur", m).value, 10);
      const base = { type: t, title, opponent: opp || null, map: $("#map", m).value || null, notes: $("#notes", m).value.trim() || null };
      if (e) {
        ok(await sb.from("ph_events").update({ ...base, starts_at: s.toISOString(), ends_at: new Date(+s + minutes * 60e3).toISOString() }).eq("id", e.id));
        close(); toast("Événement modifié"); route();
      } else {
        const n = parseInt($("#rep", m).value, 10);
        const rows = Array.from({ length: n }, (_, i) => {
          const si = new Date(s); si.setDate(si.getDate() + 7 * i);
          return { ...base, starts_at: si.toISOString(), ends_at: new Date(+si + minutes * 60e3).toISOString() };
        });
        const created = ok(await sb.from("ph_events").insert(rows).select("id"));
        close(); toast(n > 1 ? `${n} événements créés` : "Événement créé");
        location.hash = n > 1 ? "#/planning" : `#/event/${created[0].id}`;
        if (n > 1) route();
      }
    });
  });
}

// ============================================================
//  DISPOS
// ============================================================
async function pageDispos(el) {
  const rows = ok(await sb.from("ph_availability").select("*")) || [];
  const key = (w, h) => `${w}-${h}`;
  const byMember = new Map();
  rows.forEach((r) => { if (!byMember.has(r.member_id)) byMember.set(r.member_id, new Set()); byMember.get(r.member_id).add(key(r.weekday, r.hour)); });
  const mineSaved = new Set(byMember.get(S.me.id) || []);
  const mine = new Set(mineSaved);
  const tit = titulaires();
  const today = wdIdx(new Date());
  const noFill = S.members.filter((m) => m.status !== "staff" && !byMember.get(m.id)?.size);

  const header = `<div></div>${DAYS.map((d, i) => `<div class="hd ${i === today ? "today" : ""}">${d}</div>`).join("")}`;
  const hourRow = (h, cells) => `${h === 0 ? '<div class="sep"></div>' : ""}<div class="hr">${hourLabel(h)}</div>${cells}`;

  function teamGrid() {
    const n = tit.length;
    return `<div class="avail view">${header}${HOURS.map((h) => hourRow(h, DAYS.map((_, w) => {
      const c = tit.filter((m) => byMember.get(m.id)?.has(key(w, h))).length;
      const full = n > 0 && c === n;
      const bg = full ? "" : c ? `background:rgba(255,255,255,${0.06 + (c / Math.max(n, 1)) * 0.32});border-color:transparent` : "";
      return `<div class="c lvl ${full ? "full" : ""}" style="${bg}" data-w="${w}" data-h="${h}">${c || ""}</div>`;
    }).join(""))).join("")}</div>`;
  }
  function myGrid() {
    return `<div class="avail" id="mygrid">${header}${HOURS.map((h) => hourRow(h, DAYS.map((_, w) =>
      `<div class="c ${mine.has(key(w, h)) ? "on" : ""}" data-w="${w}" data-h="${h}"></div>`).join(""))).join("")}</div>`;
  }

  // Créneaux où tous les titulaires sont dispo (blocs d'au moins 1 h)
  function bestSlots(minCount) {
    const out = [];
    for (let w = 0; w < 7; w++) {
      let run = [];
      const flush = () => { if (run.length) out.push({ w, hours: run, count: Math.min(...run.map((x) => x.c)) }); run = []; };
      HOURS.forEach((h) => {
        const c = tit.filter((m) => byMember.get(m.id)?.has(key(w, h))).length;
        if (c >= minCount) run.push({ h, c }); else flush();
      });
      flush();
    }
    return out.sort((a, b) => b.hours.length - a.hours.length || a.w - b.w);
  }
  const n = tit.length;
  let slots = n ? bestSlots(n) : [];
  let partial = false;
  if (n > 1 && !slots.length) { slots = bestSlots(n - 1); partial = true; }

  el.innerHTML = `
    <div class="page-head"><div><div class="kicker">Semaine type · heure de Paris</div><h1>Dispos</h1></div></div>
    <div class="seg" style="margin-bottom:14px"><button data-v="moi" class="${S.dispoView === "moi" ? "on" : ""}">Mes dispos</button><button data-v="equipe" class="${S.dispoView === "equipe" ? "on" : ""}">Équipe</button></div>
    ${S.dispoView === "moi" ? `
      <div class="grid two">
        <div class="card">
          <div class="card-title"><h2>Quand es-tu dispo ?</h2><span class="tiny muted" id="saveState">${mine.size ? `${mine.size} h / semaine` : ""}</span></div>
          <p class="small muted" style="margin-top:-4px">Touche les cases (ou glisse le long d'une ligne) pour cocher tes créneaux habituels. Ça s'enregistre tout seul.</p>
          <div class="avail-wrap">${myGrid()}</div>
          <div class="row wrap" style="margin-top:14px">
            <button class="btn sm" data-preset="soirs">Soirs 20h–00h en semaine</button>
            <button class="btn sm" data-preset="we">Week-end 14h–00h</button>
            <button class="btn sm ghost" data-preset="clear">Tout effacer</button>
          </div>
        </div>
        <div class="card stack">
          <h2 style="margin:0">Comment ça marche</h2>
          <p class="small muted" style="margin:0;line-height:1.5">Ta grille = ta semaine <b>habituelle</b>. L'onglet Équipe croise les grilles et montre les créneaux où les ${n || 5} titulaires sont libres en même temps.</p>
          <p class="small muted" style="margin:0;line-height:1.5">Pour un pracc ou un match précis, réponds Présent / Absent sur l'événement : c'est ta réponse qui compte.</p>
          <p class="small muted" style="margin:0;line-height:1.5">Les lignes 00h et 01h = la nuit qui suit ce jour-là.</p>
        </div>
      </div>` : `
      <div class="grid two">
        <div class="card">
          <div class="card-title"><h2>Titulaires dispo</h2><span class="tiny muted">${n} titulaire${n > 1 ? "s" : ""}</span></div>
          <div class="avail-wrap">${teamGrid()}</div>
          <div class="legend" style="margin-top:12px"><span><i style="background:var(--chrome)"></i>Tous dispo</span><span><i style="background:rgba(255,255,255,.25)"></i>Une partie</span><span>Touche une case pour voir qui</span></div>
        </div>
        <div class="stack">
          <div class="card"><h2>${partial ? `Meilleurs créneaux (${n - 1}/${n})` : "Créneaux parfaits"}</h2>
            ${slots.length ? slots.slice(0, 8).map((s, i) => {
              const h0 = s.hours[0].h, h1 = (s.hours[s.hours.length - 1].h + 1) % 24;
              return `<div class="slot"><div><b>${cap(DAYS_LONG[s.w])}</b> <span class="mono">${hourLabel(h0)} → ${hourLabel(h1)}</span><div class="tiny muted">${s.hours.length} h${partial ? ` · ${s.count}/${n} titulaires` : ""}</div></div>
                <button class="btn sm" data-plan="${i}">Planifier</button></div>`;
            }).join("") : `<div class="muted small">${n ? "Pas encore de créneau commun : chacun doit remplir sa grille." : "Aucun titulaire dans l'équipe pour l'instant (onglet Équipe)."}</div>`}
          </div>
          ${noFill.length ? `<div class="notice warn">${icon("info")}<div><b>Grille pas encore remplie</b><p>${noFill.map((m) => esc(m.display_name)).join(", ")}</p></div></div>` : ""}
        </div>
      </div>`}`;

  $$("[data-v]", el).forEach((b) => b.onclick = () => { S.dispoView = b.dataset.v; route(); });

  if (S.dispoView === "equipe") {
    $$(".c.lvl", el).forEach((c) => c.addEventListener("click", () => {
      const w = +c.dataset.w, h = +c.dataset.h;
      const who = S.members.filter((m) => byMember.get(m.id)?.has(key(w, h)));
      const absent = S.members.filter((m) => m.status !== "staff" && !byMember.get(m.id)?.has(key(w, h)));
      openModal(`${cap(DAYS_LONG[w])} · ${hourLabel(h)}`, `
        <div class="section-label" style="margin-top:0">Dispo</div>${who.length ? who.map((m) => `<div class="mrow">${avatar(m, "sm")}<span class="name grow">${esc(m.display_name)}</span><span class="tiny muted">${STATUS[m.status]}</span></div>`).join("") : '<div class="muted small">Personne</div>'}
        <div class="section-label">Pas dispo</div>${absent.length ? absent.map((m) => `<div class="mrow">${avatar(m, "sm")}<span class="name grow dim">${esc(m.display_name)}</span></div>`).join("") : '<div class="muted small">—</div>'}
        <button class="btn primary block" id="plan" style="margin-top:16px">Planifier un pracc à ${hourLabel(h)}</button>`,
      (m, close) => { $("#plan", m).onclick = () => { close(); openEventForm(null, { date: nextDateFor(w, h), time: `${pad(h)}:00` }); }; });
    }));
    $$("[data-plan]", el).forEach((b) => b.onclick = () => {
      const s = slots[+b.dataset.plan];
      const h = s.hours[0].h;
      openEventForm(null, { date: nextDateFor(s.w, h), time: `${pad(h)}:00`, duration: Math.min(s.hours.length, 3) * 60 });
    });
    return;
  }

  // --- Ma grille : peinture au doigt / à la souris ---
  const grid = $("#mygrid", el);
  let painting = null, saveTimer = null;
  const apply = (c) => {
    if (!c?.dataset?.w) return;
    const k = key(c.dataset.w, c.dataset.h);
    if (painting === "add") mine.add(k); else mine.delete(k);
    c.classList.toggle("on", painting === "add");
  };
  grid.addEventListener("pointerdown", (ev) => {
    const c = ev.target.closest(".c"); if (!c) return;
    ev.preventDefault();
    painting = c.classList.contains("on") ? "del" : "add";
    apply(c);
  });
  grid.addEventListener("pointermove", (ev) => {
    if (!painting) return;
    const c = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.(".c");
    if (c && grid.contains(c)) apply(c);
  });
  const end = () => { if (!painting) return; painting = null; scheduleSave(); };
  window.addEventListener("pointerup", end, { once: false });
  grid.addEventListener("pointercancel", end);

  function scheduleSave() {
    clearTimeout(saveTimer);
    $("#saveState", el).textContent = "…";
    saveTimer = setTimeout(save, 500);
  }
  async function save() {
    const add = [...mine].filter((k) => !mineSaved.has(k));
    const del = [...mineSaved].filter((k) => !mine.has(k));
    try {
      if (add.length) ok(await sb.from("ph_availability").insert(add.map((k) => { const [w, h] = k.split("-").map(Number); return { member_id: S.me.id, weekday: w, hour: h }; })));
      if (del.length) {
        const cond = del.map((k) => { const [w, h] = k.split("-"); return `and(weekday.eq.${w},hour.eq.${h})`; }).join(",");
        ok(await sb.from("ph_availability").delete().eq("member_id", S.me.id).or(cond));
      }
      add.forEach((k) => mineSaved.add(k)); del.forEach((k) => mineSaved.delete(k));
      const st = $("#saveState", el); if (st) st.textContent = `✓ ${mine.size} h / semaine`;
    } catch (e) { toast(friendlyError(e), true); }
  }
  $$("[data-preset]", el).forEach((b) => b.onclick = () => {
    const p = b.dataset.preset;
    if (p === "clear") mine.clear();
    if (p === "soirs") for (let w = 0; w < 5; w++) [20, 21, 22, 23].forEach((h) => mine.add(key(w, h)));
    if (p === "we") for (const w of [5, 6]) [14, 15, 16, 17, 18, 19, 20, 21, 22, 23].forEach((h) => mine.add(key(w, h)));
    $$(".c", grid).forEach((c) => c.classList.toggle("on", mine.has(key(c.dataset.w, c.dataset.h))));
    scheduleSave();
  });
}
// Prochaine date (YYYY-MM-DD) pour un jour de semaine + heure (00h/01h = nuit suivante)
function nextDateFor(w, h) {
  const d = new Date();
  let diff = (w - wdIdx(d) + 7) % 7;
  if (diff === 0 && h !== 0 && h !== 1 && d.getHours() >= h) diff = 7;
  d.setDate(d.getDate() + diff + (h === 0 || h === 1 ? 1 : 0));
  return dayKey(d);
}

// ============================================================
//  PROGRÈS (stats · routine · retours)
// ============================================================
async function pageProgres(el, sub) {
  const tabs = `<div class="seg" style="margin-bottom:16px">
    <button data-sub="stats" class="${sub === "stats" ? "on" : ""}">Stats</button>
    <button data-sub="routine" class="${sub === "routine" ? "on" : ""}">Routine</button>
    <button data-sub="retours" class="${sub === "retours" ? "on" : ""}">Retours</button></div>`;
  const body = document.createElement("div");
  if (sub === "stats") await renderStats(body);
  if (sub === "routine") await renderRoutine(body);
  if (sub === "retours") await renderRetours(body);
  el.innerHTML = `<div class="page-head"><div><div class="kicker">Progression</div><h1>Progrès</h1></div></div>${tabs}`;
  el.appendChild(body);
  $$("[data-sub]", el).forEach((b) => b.onclick = () => { location.hash = `#/progres/${b.dataset.sub}`; });
}

// ---------- Stats ----------
const isCompet = (s) => /compet/i.test(s.mode || "") || /premier/i.test(s.mode || "");
const isRoundMode = (s) => !/deathmatch|death match|range|escalation|snowball|spike ?rush|hurm|team deathmatch/i.test(s.mode || "");
function summarize(list) {
  const n = list.length;
  if (!n) return null;
  const sum = (f) => list.reduce((a, s) => a + (s[f] || 0), 0);
  const wins = list.filter((s) => s.won === true).length;
  const hs = list.filter((s) => s.hs_pct != null);
  const acs = list.filter((s) => s.acs != null);
  return {
    n, wr: Math.round((wins / n) * 100),
    kd: sum("deaths") ? (sum("kills") / sum("deaths")).toFixed(2) : sum("kills").toFixed(2),
    acs: acs.length ? Math.round(acs.reduce((a, s) => a + s.acs, 0) / acs.length) : "—",
    hs: hs.length ? (hs.reduce((a, s) => a + Number(s.hs_pct), 0) / hs.length).toFixed(1) : "—",
    kda: `${(sum("kills") / n).toFixed(1)} / ${(sum("deaths") / n).toFixed(1)} / ${(sum("assists") / n).toFixed(1)}`,
  };
}
function sparkline(values) {
  if (values.length < 2) return "";
  const W = 300, H = 70, max = Math.max(...values) * 1.08, min = Math.min(...values) * 0.9;
  const x = (i) => (i / (values.length - 1)) * W, y = (v) => H - ((v - min) / (max - min || 1)) * H;
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#6b6b6b"/><stop offset=".6" stop-color="#d9d9d9"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
    <polyline points="${pts}" fill="none" stroke="url(#sg)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
async function renderStats(el) {
  const [all, secrets] = await Promise.all([
    sb.from("ph_stats").select("*").order("played_at", { ascending: false }).limit(1500).then(ok),
    sb.rpc("ph_secret_status").then(ok).catch(() => []),
  ]);
  const keySet = (secrets || []).find((s) => s.name === "henrik_api_key")?.is_set;
  const pool = (all || []).filter((s) => isRoundMode(s) && (S.statsMode === "tous" || isCompet(s)));
  if (!S.statsMember || !member(S.statsMember)) S.statsMember = S.me.id;
  const sel = member(S.statsMember);
  const mine = pool.filter((s) => s.member_id === sel.id).slice(0, 20);
  const sm = summarize(mine);
  const agents = Object.entries(mine.reduce((a, s) => { if (s.agent) a[s.agent] = (a[s.agent] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const team = S.members.filter((m) => m.status !== "staff").map((m) => ({ m, s: summarize(pool.filter((x) => x.member_id === m.id).slice(0, 20)) }))
    .sort((a, b) => (b.s?.acs === "—" ? 0 : b.s?.acs || 0) - (a.s?.acs === "—" ? 0 : a.s?.acs || 0));

  el.innerHTML = `<div class="stack">
    ${!keySet ? `<div class="notice warn">${icon("info")}<div><b>Stats auto pas encore branchées</b><p>${S.me.is_admin ? "Ajoute la clé HenrikDev dans Équipe → Réglages admin." : "Un admin doit ajouter la clé HenrikDev dans l'onglet Équipe."}</p></div></div>` : ""}
    <div class="chips">${S.members.filter((m) => m.status !== "staff").map((m) => `<button class="chip ${m.id === sel.id ? "on" : ""}" data-m="${m.id}">${esc(m.display_name)}</button>`).join("")}</div>
    <div class="row between wrap">
      <div class="seg"><button data-mode="compet" class="${S.statsMode === "compet" ? "on" : ""}">Compét</button><button data-mode="tous" class="${S.statsMode === "tous" ? "on" : ""}">Toutes parties</button></div>
      <button class="btn sm" id="sync">${icon("refresh")} Mettre à jour</button>
    </div>
    ${!sel.riot_name ? `<div class="card empty"><b>Pas de Riot ID</b>${sel.id === S.me.id ? 'Ajoute ton Riot ID dans <a href="#/equipe" style="text-decoration:underline">Équipe → Mon profil</a> pour récupérer tes stats.' : `${esc(sel.display_name)} n'a pas encore renseigné son Riot ID.`}</div>`
    : !sm ? `<div class="card empty"><b>Aucune partie récupérée</b>Appuie sur « Mettre à jour » après une partie (les 10 dernières sont récupérées).</div>`
    : `
      <div class="kpis">
        <div class="kpi"><span>ACS</span><b class="prism-text">${sm.acs}</b></div>
        <div class="kpi"><span>K/D</span><b>${sm.kd}</b></div>
        <div class="kpi"><span>HS %</span><b>${sm.hs}</b></div>
        <div class="kpi"><span>Winrate</span><b>${sm.wr}%</b></div>
        <div class="kpi"><span>Parties</span><b>${sm.n}</b></div>
      </div>
      <div class="grid halves">
        <div class="card"><div class="card-title"><h2>ACS</h2><span class="tiny muted">${mine.length} dernières parties</span></div>${sparkline(mine.filter((s) => s.acs != null).map((s) => s.acs).reverse())}
          <div class="row wrap" style="margin-top:12px">${agents.map(([a, c]) => `<span class="badge">${esc(a)} ×${c}</span>`).join("")}</div></div>
        <div class="card"><h2>Moyennes</h2><div class="small muted">K / D / A par partie</div><div style="font-family:var(--head);font-size:1.5rem;margin-top:6px" class="mono">${sm.kda}</div></div>
      </div>
      <div class="card"><h2>Dernières parties · ${esc(sel.riot_name)}#${esc(sel.riot_tag)}</h2><div class="table-wrap"><table class="t">
        <thead><tr><th>Date</th><th>Map</th><th>Agent</th><th>K/D/A</th><th>ACS</th><th>HS%</th><th>Score</th></tr></thead>
        <tbody>${mine.map((s) => `<tr><td>${new Date(s.played_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}</td><td>${esc(s.map || "—")}</td><td>${esc(s.agent || "—")}</td>
          <td>${s.kills}/${s.deaths}/${s.assists}</td><td>${s.acs ?? "—"}</td><td>${s.hs_pct ?? "—"}</td>
          <td class="${s.won ? "w" : s.won === false ? "l" : ""}">${s.rounds_won ?? "?"}–${s.rounds_lost ?? "?"}</td></tr>`).join("")}</tbody></table></div></div>`}
    <div class="card"><h2>Équipe · 20 dernières parties</h2><div class="table-wrap"><table class="t">
      <thead><tr><th>Joueur</th><th>Parties</th><th>ACS</th><th>K/D</th><th>HS%</th><th>WR</th></tr></thead>
      <tbody>${team.map(({ m, s }) => `<tr><td><span class="row" style="gap:8px">${avatar(m, "sm")}${esc(m.display_name)}</span></td>${s ? `<td>${s.n}</td><td><b>${s.acs}</b></td><td>${s.kd}</td><td>${s.hs}</td><td>${s.wr}%</td>` : `<td colspan="5" class="dim">${m.riot_name ? "pas de données" : "Riot ID manquant"}</td>`}</tr>`).join("")}</tbody></table></div></div>
  </div>`;

  $$("[data-m]", el).forEach((b) => b.onclick = () => { S.statsMember = b.dataset.m; route(); });
  $$("[data-mode]", el).forEach((b) => b.onclick = () => { S.statsMode = b.dataset.mode; route(); });
  $("#sync", el).onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true; b.innerHTML = `${icon("refresh")} Récupération…`;
    await act(async () => {
      const { data, error } = await sb.functions.invoke("hub-api", { body: { action: "sync-stats" } });
      if (error) { let msg = error.message; try { msg = (await error.context.json()).error || msg; } catch (_) {} throw new Error(msg); }
      const errs = Object.entries(data.result || {}).filter(([, v]) => typeof v === "string");
      if (errs.length) toast(`${errs.length} joueur(s) en erreur : ${errs[0][1]}`, true);
      else toast("Stats à jour");
    });
    route();
  };
}

// ---------- Routine ----------
async function loadRoutine(memberId, items, logs) {
  items ??= ok(await sb.from("ph_routine_items").select("*").eq("member_id", memberId).eq("active", true).order("position").order("created_at"));
  const since = new Date(); since.setDate(since.getDate() - 70);
  logs ??= ok(await sb.from("ph_routine_logs").select("*").eq("member_id", memberId).gte("day", dayKey(since)));
  const activeIds = new Set(items.map((i) => i.id));
  const perDay = {};
  logs.filter((l) => activeIds.has(l.item_id)).forEach((l) => { perDay[l.day] = (perDay[l.day] || 0) + 1; });
  const full = (k) => items.length && (perDay[k] || 0) >= items.length;
  let streak = 0;
  const d = new Date();
  if (!full(dayKey(d))) d.setDate(d.getDate() - 1);
  while (full(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  const today = todayKey();
  return { items, logs, perDay, streak, todayDone: perDay[today] || 0, doneToday: new Set(logs.filter((l) => l.day === today).map((l) => l.item_id)) };
}
async function renderRoutine(el) {
  const r = await loadRoutine(S.me.id);
  const since = new Date(); since.setDate(since.getDate() - 70);
  const [allItems, allLogs] = await Promise.all([
    sb.from("ph_routine_items").select("*").eq("active", true).then(ok),
    sb.from("ph_routine_logs").select("*").gte("day", dayKey(since)).then(ok),
  ]);
  const team = await Promise.all(S.members.filter((m) => m.status !== "staff").map(async (m) => ({
    m, r: await loadRoutine(m.id, allItems.filter((i) => i.member_id === m.id), allLogs.filter((l) => l.member_id === m.id)),
  })));
  const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 27 + i); return dayKey(d); });

  el.innerHTML = `<div class="grid two">
    <div class="stack">
      <div class="card">
        <div class="card-title"><h2>Aujourd'hui</h2><b class="mono">${r.todayDone}/${r.items.length}</b></div>
        ${r.items.length ? r.items.map((it) => `<div class="check ${r.doneToday.has(it.id) ? "done" : ""}" data-item="${it.id}">
            <button class="box" aria-label="Cocher">${icon("check")}</button>
            <div class="grow"><div class="lbl" style="font-weight:600">${esc(it.label)}</div>${it.detail ? `<div class="tiny muted">${esc(it.detail)}</div>` : ""}</div>
            <button class="btn icon ghost sm" data-edit="${it.id}" aria-label="Modifier">${icon("edit")}</button></div>`).join("")
          : `<p class="muted small" style="margin-top:0">Ta routine perso : ce que tu fais chaque jour pour progresser. Commence avec une idée :</p>
             <div class="row wrap">${ROUTINE_PRESETS.map(([l, d], i) => `<button class="btn sm" data-preset="${i}">${icon("plus")} ${esc(l)}</button>`).join("")}</div>`}
        <div class="divider"></div>
        <div class="row"><input class="input grow" id="newLabel" maxlength="60" placeholder="Nouvel exercice (ex. Aim Lab 15 min)"><button class="btn" id="add">${icon("plus")}</button></div>
      </div>
    </div>
    <div class="stack">
      <div class="card">
        <div class="streak"><div class="num prism-text">${r.streak}</div><div class="muted small">jour${r.streak > 1 ? "s" : ""} d'affilée<br>avec la routine complète</div></div>
        <div class="heat" style="margin-top:16px">${days.map((k) => `<i class="${r.items.length && (r.perDay[k] || 0) >= r.items.length ? "f" : r.perDay[k] ? "p" : ""}" title="${k}"></i>`).join("")}</div>
        <div class="legend" style="margin-top:10px"><span><i style="background:var(--chrome)"></i>Complète</span><span><i style="background:rgba(255,255,255,.28)"></i>Partielle</span><span>4 dernières semaines</span></div>
      </div>
      <div class="card"><h2>L'équipe aujourd'hui</h2>
        ${team.map(({ m, r: tr }) => `<div class="mrow">${avatar(m, "sm")}<span class="name grow">${esc(m.display_name)}</span>
          ${tr.items.length ? `<span class="tiny muted mono">${tr.todayDone}/${tr.items.length}</span><span class="badge ${tr.streak ? "prism" : ""}">${icon("flame", "xs")} ${tr.streak}</span>` : '<span class="tiny dim">pas de routine</span>'}</div>`).join("")}
      </div>
    </div>
  </div>`;

  $$("[data-item] .box", el).forEach((b) => b.onclick = () => {
    const row = b.closest("[data-item]"), id = row.dataset.item, done = row.classList.contains("done");
    row.classList.toggle("done");
    act(async () => {
      if (done) ok(await sb.from("ph_routine_logs").delete().eq("item_id", id).eq("day", todayKey()));
      else ok(await sb.from("ph_routine_logs").insert({ item_id: id, member_id: S.me.id, day: todayKey() }));
      route();
    });
  });
  const addItem = (label, detail = null) => act(async () => {
    if (!label) throw new Error("Écris un exercice");
    ok(await sb.from("ph_routine_items").insert({ member_id: S.me.id, label, detail, position: r.items.length }));
    route();
  });
  $("#add", el).onclick = () => addItem($("#newLabel", el).value.trim());
  $("#newLabel", el).addEventListener("keydown", (e) => { if (e.key === "Enter") addItem(e.target.value.trim()); });
  $$("[data-preset]", el).forEach((b) => b.onclick = () => { const [l, d] = ROUTINE_PRESETS[+b.dataset.preset]; addItem(l, d); });
  $$("[data-edit]", el).forEach((b) => b.onclick = () => {
    const it = r.items.find((x) => x.id === b.dataset.edit);
    openModal("Modifier l'exercice", `<div class="stack">
      <label class="field">Exercice<input class="input" id="l" maxlength="60" value="${esc(it.label)}"></label>
      <label class="field">Détail<input class="input" id="d" maxlength="100" value="${esc(it.detail || "")}" placeholder="Durée, consigne…"></label>
      <button class="btn primary block" id="s">Enregistrer</button>
      <button class="btn danger block" id="rm">${icon("trash")} Retirer de ma routine</button></div>`, (m, close) => {
      $("#s", m).onclick = () => act(async () => { ok(await sb.from("ph_routine_items").update({ label: $("#l", m).value.trim() || it.label, detail: $("#d", m).value.trim() || null }).eq("id", it.id)); close(); route(); });
      $("#rm", m).onclick = () => act(async () => { ok(await sb.from("ph_routine_items").update({ active: false }).eq("id", it.id)); close(); route(); });
    });
  });
}

// ---------- Retours anonymes ----------
function fbHTML(f, mineFb, compact = false) {
  const target = f.target_id ? member(f.target_id) : null;
  return `<div class="fb ${f.kind}"><p>${esc(f.content)}</p>
    <div class="row between tiny muted"><span class="row" style="gap:6px">
      <span class="badge ${f.kind === "positif" ? "ok" : "warn"}">${f.kind === "positif" ? "Positif" : "À bosser"}</span>
      ${compact ? `<span>→ ${target ? esc(target.display_name) : "L'équipe"}</span>` : ""}
      <span>${new Date(f.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span></span>
      ${mineFb ? `<button class="btn sm ghost" data-delfb="${f.id}" style="min-height:28px">Supprimer</button>` : ""}</div></div>`;
}
function bindFbDelete(el) {
  $$("[data-delfb]", el).forEach((b) => b.onclick = () => act(async () => {
    ok(await sb.rpc("ph_delete_my_feedback", { fid: b.dataset.delfb })); route();
  }, "Retour supprimé"));
}
function openFeedbackForm(eventId = null) {
  const others = S.members.filter((m) => m.id !== S.me.id);
  openModal("Retour anonyme", `<div class="stack">
    <div class="seg" id="kind"><button data-k="positif" class="on">Positif</button><button data-k="a_ameliorer">À bosser</button></div>
    <label class="field">Pour<select class="input" id="tgt"><option value="">Toute l'équipe</option>${others.map((m) => `<option value="${m.id}">${esc(m.display_name)}</option>`).join("")}</select></label>
    <label class="field">Ton retour<textarea class="input" id="txt" maxlength="1000" placeholder="Sois précis et constructif : quoi, quand, et comment faire mieux."></textarea></label>
    <p class="tiny muted" style="margin:0">Ton nom n'est jamais affiché dans l'appli, même pour les admins.</p>
    <button class="btn primary block" id="send">Envoyer</button></div>`, (m, close) => {
    let kind = "positif";
    $("#kind", m).onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; kind = b.dataset.k; $$("[data-k]", m).forEach((x) => x.classList.toggle("on", x === b)); };
    $("#send", m).onclick = () => act(async () => {
      const content = $("#txt", m).value.trim();
      if (!content) throw new Error("Écris ton retour");
      ok(await sb.from("ph_feedback").insert({ event_id: eventId, target_id: $("#tgt", m).value || null, kind, content }));
      close(); route();
    }, "Retour envoyé anonymement");
  });
}
async function renderRetours(el) {
  const [fb, myIds] = await Promise.all([
    sb.from("ph_feedback").select("id,event_id,target_id,kind,content,created_at").order("created_at", { ascending: false }).limit(300).then(ok),
    sb.rpc("ph_my_feedback_ids").then(ok),
  ]);
  const mineSet = new Set((myIds || []).map((x) => (typeof x === "string" ? x : Object.values(x)[0])));
  const evIds = [...new Set(fb.filter((f) => f.event_id).map((f) => f.event_id))];
  const evs = evIds.length ? ok(await sb.from("ph_events").select("id,type,title,opponent,starts_at").in("id", evIds)) : [];
  const evName = (id) => { const e = evs.find((x) => x.id === id); return e ? `${eventName(e)} · ${new Date(e.starts_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : ""; };
  const aboutMe = fb.filter((f) => f.target_id === S.me.id);
  const aboutTeam = fb.filter((f) => !f.target_id);
  const written = fb.filter((f) => mineSet.has(f.id));
  const block = (list, emptyTxt) => list.length ? list.map((f) => `${f.event_id ? `<div class="tiny dim" style="margin:0 0 4px 2px">${esc(evName(f.event_id))}</div>` : ""}${fbHTML(f, mineSet.has(f.id))}`).join("") : `<div class="muted small">${emptyTxt}</div>`;
  const pos = aboutMe.filter((f) => f.kind === "positif").length;

  el.innerHTML = `<div class="stack">
    <div class="row between wrap"><p class="small muted" style="margin:0;max-width:520px">Des retours francs entre coéquipiers, sans nom. Les retours sur un joueur ne sont visibles que par lui (et par l'auteur).</p>
      <button class="btn primary" id="fb">${icon("plus")} Donner un retour</button></div>
    <div class="grid halves">
      <div class="card"><div class="card-title"><h2>Sur moi</h2><span class="row tiny"><span class="badge ok">${pos} positif${pos > 1 ? "s" : ""}</span><span class="badge warn">${aboutMe.length - pos} à bosser</span></span></div>${block(aboutMe, "Pas encore de retour sur toi.")}</div>
      <div class="card"><h2>Sur l'équipe</h2>${block(aboutTeam, "Pas encore de retour sur l'équipe.")}</div>
    </div>
    ${written.length ? `<div class="card"><h2>Mes retours envoyés</h2><p class="tiny muted" style="margin-top:-6px">Visibles seulement par toi.</p>${written.map((f) => fbHTML(f, true, true)).join("")}</div>` : ""}
  </div>`;
  $("#fb", el).onclick = () => openFeedbackForm();
  bindFbDelete(el);
}

// ============================================================
//  ÉQUIPE
// ============================================================
async function pageEquipe(el) {
  await loadMembers();
  const [team, secrets] = await Promise.all([
    sb.from("ph_team").select("*").maybeSingle().then(ok),
    sb.rpc("ph_secret_status").then(ok).catch(() => []),
  ]);
  const sec = Object.fromEntries((secrets || []).map((s) => [s.name, s.is_set]));
  const me = S.me;
  const riot = me.riot_name ? `${me.riot_name}#${me.riot_tag || ""}` : "";

  el.innerHTML = `
    <div class="page-head"><div><div class="kicker">${S.members.length} membre${S.members.length > 1 ? "s" : ""}</div><h1>Équipe</h1></div></div>
    <div class="grid two">
      <div class="stack">
        <div class="card"><h2>Roster</h2>
          ${["titulaire", "remplacant", "staff"].map((s) => {
            const ms = S.members.filter((m) => m.status === s);
            return ms.length ? `<div class="section-label">${STATUS[s]}s · ${ms.length}</div>${ms.map((m) => `<div class="mrow">${avatar(m)}
              <div class="grow"><div class="name">${esc(m.display_name)} ${m.is_admin ? '<span class="badge prism" style="margin-left:4px">Admin</span>' : ""}</div>
              <div class="tiny muted">${[m.ingame_role, m.riot_name ? `${m.riot_name}#${m.riot_tag}` : null].filter(Boolean).map(esc).join(" · ") || "—"}</div></div>
              ${me.is_admin && m.id !== me.id ? `<button class="btn sm ghost" data-manage="${m.id}">Gérer</button>` : ""}</div>`).join("")}` : "";
          }).join("")}
        </div>
        <div class="card"><h2>Inviter</h2>
          <p class="small muted" style="margin-top:-4px">Envoie ce lien et ce code : il faudra se connecter avec Discord puis entrer le code.</p>
          <div class="row wrap"><span class="kbd mono">${esc(team?.join_code || "")}</span>
            <button class="btn sm" id="copy">${icon("copy")} Copier l'invitation</button>
            ${me.is_admin ? `<button class="btn sm ghost" id="newcode">Nouveau code</button>` : ""}</div>
        </div>
        ${me.is_admin ? `<div class="card"><h2>Réglages admin</h2>
          <div class="stack">
            <label class="field">Clé API HenrikDev ${sec.henrik_api_key ? '<span class="badge ok">Enregistrée</span>' : '<span class="badge warn">Manquante</span>'}
              <div class="row"><input class="input grow" id="hk" type="password" autocomplete="off" placeholder="${sec.henrik_api_key ? "•••••• (remplacer)" : "HDEV-xxxxxxxx-…"}"><button class="btn" id="hkSave">OK</button></div></label>
            <p class="tiny muted" style="margin:-4px 0 0">Gratuite : rejoins le Discord HenrikDev (lien sur <a href="https://docs.henrikdev.xyz" target="_blank" rel="noopener" style="text-decoration:underline">docs.henrikdev.xyz</a>), demande une clé « Basic », colle-la ici. Les stats se mettent à jour toutes les 3 h.</p>
            <label class="field">Webhook Discord (rappels de secours) ${sec.discord_webhook ? '<span class="badge ok">Enregistré</span>' : '<span class="badge">Optionnel</span>'}
              <div class="row"><input class="input grow" id="wh" type="password" autocomplete="off" placeholder="https://discord.com/api/webhooks/…"><button class="btn" id="whSave">OK</button></div></label>
            <p class="tiny muted" style="margin:-4px 0 0">Sur Discord : Paramètres du salon → Intégrations → Webhooks → Nouveau webhook → Copier l'URL. Les rappels y seront postés et pingueront ceux qui n'ont pas répondu.</p>
          </div></div>` : ""}
      </div>

      <div class="stack">
        <div class="card"><h2>Mon profil</h2>
          <div class="form-grid">
            <label class="field full">Pseudo<input class="input" id="pn" maxlength="30" value="${esc(me.display_name)}"></label>
            <label class="field full">Riot ID<input class="input" id="riot" maxlength="40" placeholder="Pseudo#TAG" value="${esc(riot)}" autocapitalize="off" autocorrect="off"></label>
            <label class="field">Région<select class="input" id="reg">${Object.entries(REGIONS).map(([k, v]) => `<option value="${k}" ${k === me.region ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            <label class="field">Rôle<select class="input" id="role"><option value="">—</option>${ROLES.map((r) => `<option ${r === me.ingame_role ? "selected" : ""}>${r}</option>`).join("")}</select></label>
            <label class="field full">Statut<select class="input" id="stat">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === me.status ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          </div>
          <button class="btn primary block" id="saveP" style="margin-top:14px">Enregistrer</button>
        </div>
        <div class="card" id="pushCard"><h2>Rappels</h2><div id="pushBody" class="muted small">…</div></div>
        <div class="card" id="installCard"><h2>Installer l'appli</h2><div id="installBody"></div></div>
        <button class="btn ghost" id="logout">${icon("logout")} Se déconnecter</button>
      </div>
    </div>`;

  $("#saveP", el).onclick = () => act(async () => {
    const rv = $("#riot", el).value.trim();
    let riot_name = null, riot_tag = null;
    if (rv) {
      const mm = rv.match(/^(.{3,16})#(.{2,5})$/);
      if (!mm) throw new Error("Riot ID au format Pseudo#TAG");
      riot_name = mm[1].trim(); riot_tag = mm[2].trim();
    }
    ok(await sb.from("ph_members").update({
      display_name: $("#pn", el).value.trim() || me.display_name, riot_name, riot_tag,
      region: $("#reg", el).value, ingame_role: $("#role", el).value || null, status: $("#stat", el).value,
    }).eq("id", me.id));
    await loadMembers(); renderShell(); route();
  }, "Profil enregistré");
  $("#copy", el).onclick = () => act(async () => {
    const txt = `Rejoins PRIZM-HUB 👉 ${location.origin}${location.pathname}\nConnecte-toi avec Discord puis entre le code : ${team.join_code}`;
    if (navigator.share && /Mobi/i.test(navigator.userAgent)) await navigator.share({ text: txt }).catch(() => {});
    else await navigator.clipboard.writeText(txt);
  }, "Invitation copiée");
  $("#newcode", el)?.addEventListener("click", () => confirmModal("Changer le code ?", "L'ancien code ne marchera plus pour les nouveaux membres. Ceux déjà inscrits ne sont pas affectés.", "Changer", async () => {
    ok(await sb.rpc("ph_new_join_code")); route();
  }));
  const saveSecret = (name, inputId, label) => act(async () => {
    const v = $(inputId, el).value.trim();
    if (!v) throw new Error("Colle la valeur d'abord");
    if (name === "discord_webhook" && !/^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\//.test(v)) throw new Error("Ce n'est pas une URL de webhook Discord");
    ok(await sb.rpc("ph_set_secret", { sname: name, svalue: v }));
    route();
  }, `${label} enregistré${name === "henrik_api_key" ? "e" : ""}`);
  $("#hkSave", el)?.addEventListener("click", () => saveSecret("henrik_api_key", "#hk", "Clé"));
  $("#whSave", el)?.addEventListener("click", () => saveSecret("discord_webhook", "#wh", "Webhook"));
  $$("[data-manage]", el).forEach((b) => b.onclick = () => openManageMember(member(b.dataset.manage)));
  $("#logout", el).onclick = () => confirmModal("Se déconnecter ?", "Tu ne recevras plus les rappels sur cet appareil.", "Déconnexion", async () => {
    await unsubscribePush(true);
    await sb.auth.signOut();
  });
  renderPushCard($("#pushBody", el));
  renderInstallCard($("#installBody", el));
}

function openManageMember(m) {
  openModal(m.display_name, `<div class="stack">
    <label class="field">Statut<select class="input" id="st">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === m.status ? "selected" : ""}>${v}</option>`).join("")}</select></label>
    <button class="btn block" id="save">Enregistrer le statut</button>
    <button class="btn block" id="adm">${m.is_admin ? "Retirer les droits admin" : "Rendre admin"}</button>
    <button class="btn danger block" id="rm">${icon("trash")} Retirer de l'équipe</button></div>`, (el, close) => {
    $("#save", el).onclick = () => act(async () => { ok(await sb.from("ph_members").update({ status: $("#st", el).value }).eq("id", m.id)); close(); await loadMembers(); route(); }, "Statut modifié");
    $("#adm", el).onclick = () => act(async () => { ok(await sb.rpc("ph_set_admin", { mid: m.id, val: !m.is_admin })); close(); await loadMembers(); route(); }, "Droits modifiés");
    $("#rm", el).onclick = () => { close(); confirmModal(`Retirer ${m.display_name} ?`, "Ses réponses, dispos, routine et stats seront supprimées.", "Retirer", async () => {
      ok(await sb.from("ph_members").delete().eq("id", m.id)); await loadMembers(); route();
    }); };
  });
}

// ============================================================
//  Notifications push
// ============================================================
function urlB64ToUint8Array(s) {
  const p = "=".repeat((4 - (s.length % 4)) % 4);
  const b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...b].map((c) => c.charCodeAt(0)));
}
function pushSupported() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
async function currentSub() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
async function saveSub(sub) {
  const j = sub.toJSON();
  ok(await sb.from("ph_push_subs").upsert({ member_id: S.me.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 200) }, { onConflict: "endpoint" }));
}
async function enablePush() {
  if (!pushSupported()) throw new Error("Notifications non disponibles ici");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications refusées");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC_KEY) });
  await saveSub(sub);
}
async function unsubscribePush(silent = false) {
  try {
    const sub = await currentSub();
    if (!sub) return;
    await sb.from("ph_push_subs").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  } catch (e) { if (!silent) throw e; }
}
async function refreshPushSubscription() {
  try { const sub = await currentSub(); if (sub && Notification.permission === "granted") await saveSub(sub); } catch (_) { /* silencieux */ }
}
async function pushState() {
  if (!pushSupported()) return isIOS() && !isStandalone() ? "ios-install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = await currentSub();
  return sub && Notification.permission === "granted" ? "on" : "off";
}
const IOS_STEPS = `Sur iPhone, ouvre PRIZM-HUB dans <b>Safari</b> → bouton <b>Partager</b> → <b>« Sur l'écran d'accueil »</b>, puis lance l'appli depuis l'icône PRIZM. Tu pourras alors activer les rappels (iOS 16.4 ou plus).`;
async function pushNoticeHTML() {
  const st = await pushState();
  if (st === "on" || st === "unsupported") return "";
  if (st === "ios-install") return `<div class="notice">${icon("bell")}<div><b>Active les rappels sur ton iPhone</b><p>${IOS_STEPS}</p></div></div>`;
  if (st === "denied") return `<div class="notice warn">${icon("bell")}<div><b>Notifications bloquées</b><p>Autorise les notifications pour PRIZM-HUB dans les réglages du navigateur pour recevoir les rappels.</p></div></div>`;
  return `<div class="notice">${icon("bell")}<div class="grow"><b>Ne rate plus un pracc</b><p>Reçois un rappel la veille et 1 h avant chaque événement.</p>
    <button class="btn primary sm" data-enable-push style="margin-top:10px">Activer les rappels</button></div></div>`;
}
function bindPushNotice(el) {
  $("[data-enable-push]", el)?.addEventListener("click", () => act(async () => { await enablePush(); route(); }, "Rappels activés ✅"));
}
async function renderPushCard(box) {
  const st = await pushState();
  const msg = {
    on: `<div class="row" style="margin-bottom:12px"><span class="badge ok">Activés sur cet appareil</span></div><p style="margin:0 0 12px">Rappel la veille et 1 h avant chaque événement.</p>
      <div class="row wrap"><button class="btn sm" id="test">Envoyer un test</button><button class="btn sm ghost" id="off">Désactiver ici</button></div>`,
    off: `<p style="margin:0 0 12px">Rappel la veille et 1 h avant chaque événement, directement sur ton téléphone ou ton PC.</p><button class="btn primary" id="on">${icon("bell")} Activer sur cet appareil</button>`,
    denied: `<p style="margin:0">Les notifications sont bloquées pour ce site. Autorise-les dans les réglages du navigateur puis reviens ici.</p>`,
    "ios-install": `<p style="margin:0;line-height:1.5">${IOS_STEPS}</p>`,
    unsupported: `<p style="margin:0">Ce navigateur ne gère pas les notifications. Essaie Chrome, Edge, Firefox ou Safari récent.</p>`,
  }[st];
  box.innerHTML = msg;
  $("#on", box)?.addEventListener("click", () => act(async () => { await enablePush(); renderPushCard(box); }, "Rappels activés ✅"));
  $("#off", box)?.addEventListener("click", () => act(async () => { await unsubscribePush(); renderPushCard(box); }, "Rappels désactivés sur cet appareil"));
  $("#test", box)?.addEventListener("click", () => act(async () => {
    await refreshPushSubscription();
    const { data, error } = await sb.functions.invoke("hub-api", { body: { action: "test-push" } });
    if (error) throw error;
    if (!data.ok) throw new Error("Échec de l'envoi, désactive puis réactive les rappels");
  }, "Test envoyé, regarde tes notifications"));
}
function renderInstallCard(box) {
  if (isStandalone()) { box.innerHTML = `<span class="badge ok">Appli installée</span>`; return; }
  if (S.installPrompt) {
    box.innerHTML = `<p style="margin:0 0 12px" class="small muted">Ajoute PRIZM-HUB comme une vraie appli sur ton PC ou ton téléphone.</p><button class="btn" id="inst">${icon("download")} Installer</button>`;
    $("#inst", box).onclick = async () => { S.installPrompt.prompt(); await S.installPrompt.userChoice; S.installPrompt = null; renderInstallCard(box); };
    return;
  }
  box.innerHTML = isIOS()
    ? `<p style="margin:0;line-height:1.5" class="small muted">Dans Safari : <b>Partager</b> → <b>« Sur l'écran d'accueil »</b>.</p>`
    : `<p style="margin:0;line-height:1.5" class="small muted">Android (Chrome) : menu ⋮ → <b>« Installer l'application »</b>.<br>PC (Chrome / Edge) : icône d'installation à droite de la barre d'adresse.</p>`;
}

boot();

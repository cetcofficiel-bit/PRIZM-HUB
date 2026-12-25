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
  planTab: "avenir", dispoView: "moi", statsMember: null, statsMode: "ranked", weekOffset: 0,
  installPrompt: null, timers: [], lastRender: 0, sec: {}, scrollPos: {},
};
// Mode téléphone : même condition que le chargement de mobile.css (index.html)
const PHONE = matchMedia("(max-width: 899px), (max-height: 500px)");
const isPhone = () => PHONE.matches;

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
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bellOff: '<path d="M8.5 5.2A6 6 0 0 1 18 11v4M6 11v5l-1.5 2H17M10 20.5a2 2 0 0 0 4 0M3 3l18 18"/>',
  away: '<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  columns: '<rect x="3.5" y="4.5" width="7" height="15" rx="2"/><rect x="13.5" y="4.5" width="7" height="15" rx="2"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  crosshair: '<circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 14 2h3v3l-4.5 4.5M5 14l-2 2 2.5 2.5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7M10 17h4v3h-4z"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  bolt: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
  radar: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12 18 6M12 7.5a4.5 4.5 0 1 0 4.5 4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.3 1.6A3.8 3.8 0 0 1 17 18.5z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  eraser: '<path d="m4 15 9-9a2 2 0 0 1 3 0l3 3a2 2 0 0 1 0 3l-7 7H8z"/><path d="M8 19h12M9 10l6 6"/>',
  tag: '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
  italic: '<path d="M14 5h-4M14 19h-4M13 5l-2 14"/>',
  underline: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
  strike: '<path d="M4 12h16M16 7a4 3 0 0 0-4-2c-2.5 0-4 1.3-4 3 0 3.5 8 2.5 8 6.5 0 1.7-1.7 3-4 3a4.5 3.5 0 0 1-4.5-2.5"/>',
  listUl: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  listOl: '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M3.5 13.5a1.4 1.4 0 0 1 2.6.6c0 1-2.6 2-2.6 3.4h2.8"/>',
  checklist: '<path d="M11 6h9M11 12h9M11 18h9"/><path d="m3.5 6 1.5 1.5L8 4.5M3.5 12l1.5 1.5L8 10.5"/><rect x="3.5" y="16" width="4" height="4" rx="1"/>',
  quote: '<path d="M7 7h4v5H6v-1a4 4 0 0 1 3-4M15 7h4v5h-5v-1a4 4 0 0 1 3-4"/>',
  hr: '<path d="M4 12h16"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M3.5 15h17M9.5 4.5v15M15 4.5v15"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.5-1-2.6 0-.9.7-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
  map: '<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13M15 6.5v13"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2-3.5a1.4 1.4 0 0 1 2.4-1.5L8 15"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  pen: '<path d="M4 20c4-1 6-3 8-6l5-8a2 2 0 0 1 3 2l-6 8c-2 3-5 4-10 4z"/>',
  type: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
  wand: '<path d="M4 20 14.5 9.5M17 3v4M15 5h4M20 10v3M18.5 11.5h3"/><path d="m13 8 3 3"/>',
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
  S.quietUntil = Date.now() + 1500; // nos propres modifications ne relancent pas un 2e rafraîchissement
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; }
  catch (e) { console.error(e); toast(friendlyError(e), true); return undefined; }
}
const isNetError = (e) => navigator.onLine === false || /Failed to fetch|NetworkError|Load failed/i.test(e?.message || String(e));
function friendlyError(e) {
  const m = e?.message || String(e);
  if (isNetError(e)) return "Pas de connexion internet";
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
  let watcher = null;
  const close = () => {
    if (!bg.isConnected) return;
    bg.remove(); document.removeEventListener("keydown", onKey); window.removeEventListener("hashchange", close); watcher?.destroy();
    document.body.classList.toggle("has-modal", !!$(".modal-bg"));
    if (S.rtPending && !$(".modal-bg")) { S.rtPending = false; setTimeout(route, 100); }
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  bg.addEventListener("click", (e) => { if (e.target === bg || e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", close); // changer d'écran ferme la fenêtre
  // Android : le geste ou le bouton Retour ferme la fenêtre au lieu de quitter l'écran
  if (isPhone() && "CloseWatcher" in window) { try { watcher = new CloseWatcher(); watcher.onclose = close; } catch (_) {} }
  root.appendChild(bg);
  document.body.classList.add("has-modal");
  bindSheetDrag(bg, close);
  onMount?.(bg.querySelector(".modal"), close);
  return close;
}

// Téléphone : tirer l'en-tête vers le bas ferme la feuille
function bindSheetDrag(bg, close) {
  const sheet = $(".modal", bg);
  let y0 = null, dy = 0, t0 = 0;
  const start = (e) => { if (!isPhone() || e.target.closest("button")) return; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); sheet.style.transition = "none"; };
  [$(".grab", sheet), $(".modal-head", sheet)].forEach((h) => h.addEventListener("touchstart", start, { passive: true }));
  sheet.addEventListener("touchmove", (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    sheet.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  const end = () => {
    if (y0 == null) return;
    y0 = null; sheet.style.transition = "";
    if (dy > 110 || (dy > 40 && dy / (Date.now() - t0) > 0.6)) close(); else sheet.style.transform = "";
  };
  sheet.addEventListener("touchend", end); sheet.addEventListener("touchcancel", end);
}

// ============================================================
//  Démarrage & connexion
// ============================================================
// ============================================================
//  Interactions : compteurs animés, lumière au survol, glisser entre onglets,
//  tirer pour rafraîchir, vibrations, célébration
// ============================================================
function haptic(ms = 12) { try { navigator.vibrate?.(ms); } catch (_) {} }

// Les chiffres montent de 0 à leur valeur quand on arrive sur une page
function animateCounters(root) {
  if (isPhone() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  $$("[data-count]", root).forEach((el) => {
    const target = parseFloat(el.dataset.count);
    if (!isFinite(target)) return;
    const dec = +(el.dataset.dec || 0), suf = el.dataset.suf || "";
    const t0 = performance.now(), dur = 750;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec).replace(".", dec ? "." : "") + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
const counter = (v, dec = 0, suf = "") => `<b data-count="${v}" data-dec="${dec}" data-suf="${suf}">${Number(v).toFixed(dec)}${suf}</b>`;

// Lumière qui suit la souris sur les cartes (PC)
function initNoZoom() {
  ["gesturestart", "gesturechange"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}
function initSpotlight() {
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest?.(".card, .ev, .agent-card, .wev, .rank-row, .day-row");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", `${e.clientX - r.left}px`);
    c.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });
}

// Glisser à gauche / à droite pour changer d'onglet (mobile)
function initSwipeTabs() {
  let sx = 0, sy = 0, st = 0, ok = false;
  const blocked = (t) => document.body.classList.contains("fs-edit") || /^#\/(compo|strat)\//.test(location.hash) || t.closest?.(".chips, .avail-wrap, .table-wrap, .hour-grid, .modal-bg, input, textarea, select, .seg, .map-grid, .countdown, .sbx, .slots, .agent-pick, .dgrid, .strat-filter, .steps, .cg-filters, [contenteditable]");
  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || !S.me) { ok = false; return; }
    const t = e.touches[0];
    sx = t.clientX; sy = t.clientY; st = Date.now(); ok = !blocked(e.target);
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!ok) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st > 600 || Math.abs(dx) < 80 || Math.abs(dy) > 60) return;
    const hash = location.hash || "#/";
    if (hash.startsWith("#/event/")) { if (dx > 0) location.hash = "#/planning"; return; }
    if (DETAIL.test(hash)) return;
    const keys = NAV.map(([h]) => h);
    const cur = keys.findIndex((h) => (h === "#/" ? hash === "#/" || hash === "" : hash.startsWith(h)));
    const next = cur + (dx < 0 ? 1 : -1);
    if (cur < 0 || next < 0 || next >= keys.length) return;
    S.swipeDir = dx < 0 ? "left" : "right";
    haptic(8);
    location.hash = keys[next];
  }, { passive: true });
}

// Tirer vers le bas pour rafraîchir (mobile)
function initPullToRefresh() {
  const ind = document.createElement("div");
  ind.className = "ptr";
  ind.innerHTML = icon("refresh");
  document.body.appendChild(ind);
  let y0 = null, dy = 0;
  let x0 = 0;
  const innerScrolled = (t) => { for (let n = t; n && n !== document.body; n = n.parentElement) { if (n.scrollTop > 0) return true; } return false; };
  document.addEventListener("touchstart", (e) => {
    const t = e.target;
    const okZone = window.scrollY <= 0 && S.me && !/^#\/(compo|strat|playbook)\//.test(location.hash) && !$(".modal-bg") && !document.body.classList.contains("fs-edit") && !t.closest?.(".sbx, .modal, input, textarea, select") && !innerScrolled(t);
    y0 = okZone ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; dy = 0;
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (y0 == null) return;
    if (window.scrollY > 0 || Math.abs(e.touches[0].clientX - x0) > Math.abs(e.touches[0].clientY - y0)) { y0 = null; ind.style.transform = ""; ind.style.opacity = "0"; return; }
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy <= 0) return;
    const p = Math.min(1, dy / 110);
    ind.style.transform = `translate(-50%, ${Math.min(dy * 0.5, 70)}px) rotate(${p * 270}deg)`;
    ind.style.opacity = String(p);
    ind.classList.toggle("ready", p >= 1);
  }, { passive: true });
  document.addEventListener("touchend", async () => {
    if (y0 == null) return;
    const go = dy >= 110;
    y0 = null;
    if (go) {
      haptic(15);
      ind.classList.add("spinning");
      await route();
      ind.classList.remove("spinning");
    }
    ind.style.transform = ""; ind.style.opacity = "0"; ind.classList.remove("ready");
  });
}

// Clavier du téléphone : sa hauteur est dans --kb, les barres du bas se poussent
function initKeyboard() {
  const vv = window.visualViewport;
  const field = (n) => n?.matches?.("textarea, [contenteditable], input:not([type=range], [type=checkbox], [type=date], [type=time], [type=hidden])");
  let hide = 0;
  const upd = () => {
    const kb = vv ? Math.round(innerHeight - vv.height - vv.offsetTop) : 0;
    document.documentElement.style.setProperty("--kb", kb > 80 ? `${kb}px` : "0px");
    // Le menu revient avec un délai : sinon il apparaît sous le doigt qui touche « Enregistrer » et avale le toucher
    clearTimeout(hide);
    if (isPhone() && field(document.activeElement)) document.body.classList.add("kb-open");
    else hide = setTimeout(() => document.body.classList.remove("kb-open"), 300);
  };
  addEventListener("scroll", () => document.body.classList.toggle("scrolled", scrollY > 6), { passive: true });
  vv?.addEventListener("resize", upd); vv?.addEventListener("scroll", upd);
  document.addEventListener("focusin", upd);
  document.addEventListener("focusout", () => setTimeout(upd));
}

// Hors ligne : on garde la dernière version connue à l'écran, avec un bandeau
function setOffline(v) {
  S.offline = v;
  document.body.classList.toggle("offline", v);
}

// Petite explosion de particules (routine terminée)
function celebrate(fromEl) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = fromEl?.getBoundingClientRect() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const cv = document.createElement("canvas");
  cv.className = "confetti"; cv.width = innerWidth; cv.height = innerHeight;
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  const parts = Array.from({ length: 70 }, () => {
    const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 7;
    return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, s: 3 + Math.random() * 5, r: Math.random() * 6, c: ["#ffffff", "#d4d4d4", "#9a9a9a", "#8fd6b0"][Math.floor(Math.random() * 4)] };
  });
  const t0 = performance.now();
  const frame = (now) => {
    const t = now - t0;
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= 0.98; p.r += 0.1;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / 1100); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore();
    });
    if (t < 1100) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
  haptic([20, 40, 20]);
}

// Erreur renvoyée par Discord / Supabase après la connexion (dans l'adresse)
function readAuthError() {
  const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.replace(/^#/, ""));
  const d = q.get("error_description") || h.get("error_description");
  if (!d) return;
  S.authError = /email/i.test(d)
    ? "Ton compte Discord n'a pas d'adresse e-mail vérifiée. Ajoute ou confirme ton e-mail dans Discord (Paramètres → Mon compte), puis réessaie."
    : /access_denied|denied/i.test(q.get("error") || h.get("error") || "") ? "Connexion annulée." : `Connexion impossible : ${d}`;
  history.replaceState(null, "", location.pathname);
}

async function boot() {
  readAuthError();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.installPrompt = e; });
  window.addEventListener("hashchange", () => { if (S.me) route(); });
  initNoZoom();
  initSpotlight();
  initSwipeTabs();
  initPullToRefresh();
  initKeyboard();
  history.scrollRestoration = "manual";
  PHONE.addEventListener("change", () => { if (S.me) route(); });
  window.addEventListener("online", () => { if (S.offline) start(); });
  window.addEventListener("offline", () => setOffline(true));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && S.me && (S.rtPending || Date.now() - S.lastRender > 60e3) && !$(".modal-bg")) { S.rtPending = false; route(); }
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
  if (!uid) { S.me = null; stopRealtime(); return renderLogin(); }
  // Ouverture instantanée : on affiche tout de suite la dernière version connue, puis on rafraîchit
  const cached = readCache(uid);
  if (cached && !$("#view")) {
    S.me = cached.me; S.members = cached.members;
    renderShell();
    showSnapshot(location.hash || "#/");
  }
  const me = await sb.from("ph_members").select("*").eq("id", uid).maybeSingle();
  if (S.startedFor !== uid) return;
  if (me.error) {
    if (!cached) renderFatal(me.error);
    else if (isNetError(me.error)) { setOffline(true); route(); }
    return;
  }
  if (!me.data) { clearLocalCache(); return renderJoin(); }
  S.me = me.data;
  await loadMembers();
  syncDiscordProfile();
  if (!$("#view")) renderShell();
  route();
  startRealtime();
  refreshPushSubscription();
}

async function loadMembers() {
  S.members = sortMembers(ok(await sb.from("ph_members").select("*")) || []);
  S.me = member(S.session.user.id) || S.me;
  try { localStorage.setItem("ph_cache", JSON.stringify({ uid: S.me.id, me: S.me, members: S.members })); } catch (_) {}
}

// ---------- Cache local (ouverture instantanée) ----------
function readCache(uid) {
  try { const c = JSON.parse(localStorage.getItem("ph_cache") || "null"); return c && c.uid === uid ? c : null; } catch (_) { return null; }
}
const SNAP_ROUTES = /^#\/(planning|dispos|progres(\/\w+)?|equipe)?$/;
function saveSnapshot(hash, view) {
  if (!SNAP_ROUTES.test(hash)) return;
  try { const h = view.innerHTML; if (h.length < 120000) localStorage.setItem("ph_snap:" + hash, h); } catch (_) {}
}
function showSnapshot(hash) {
  try {
    const h = localStorage.getItem("ph_snap:" + hash);
    if (h) { const v = $("#view"); v.innerHTML = h; v.classList.add("stale"); return true; }
  } catch (_) {}
  return false;
}
function clearLocalCache() {
  try { Object.keys(localStorage).filter((k) => k.startsWith("ph_snap:") || k === "ph_cache").forEach((k) => localStorage.removeItem(k)); } catch (_) {}
}

// ---------- Temps réel : l'écran se met à jour quand un coéquipier répond ----------
function startRealtime() {
  if (S.rt || !sb.channel) return;
  const RT_PAGES = {
    ph_events: /^#\/(?:$|planning|event)/, ph_rsvps: /^#\/(?:$|planning|event)/,
    ph_absences: /^#\/(?:$|planning|event|dispos)/, ph_availability: /^#\/(?:$|dispos)/,
    ph_comps: /^#\/(?:strats\/|compo\/|event)/,
  };
  const onChange = (p) => {
    const re = RT_PAGES[p?.table];
    if (re && !re.test(location.hash || "#/")) { S.rtPending = true; return; }
    clearTimeout(S.rtTimer);
    S.rtTimer = setTimeout(() => {
      if (Date.now() < (S.quietUntil || 0)) return;
      if (document.visibilityState !== "visible") { S.rtPending = true; return; }
      const a = document.activeElement;
      if ($(".modal-bg") || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { S.rtPending = true; return; }
      S.rtPending = false;
      route();
    }, 700);
  };
  S.rt = sb.channel("prizm-live");
  ["ph_events", "ph_rsvps", "ph_availability", "ph_absences", "ph_comps"].forEach((table) =>
    S.rt.on("postgres_changes", { event: "*", schema: "public", table }, onChange));
  S.rt.subscribe();
}
function stopRealtime() {
  if (S.rt) { try { sb.removeChannel(S.rt); } catch (_) {} S.rt = null; }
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
  document.body.classList.remove("in-app");
  $("#app").innerHTML = `<div class="auth"><div class="auth-card">
    <span class="logo-chrome" role="img" aria-label="PRIZM"></span>
    <div class="hub">Hub</div>
    ${S.authError ? `<div class="auth-error">${esc(S.authError)}</div>` : ""}
    <button class="btn block discord-btn" id="login">Se connecter avec Discord</button>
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
  document.body.classList.remove("in-app");
  const { name, avatar: a } = discordMeta();
  $("#app").innerHTML = `<div class="auth"><div class="auth-card">
    <span class="logo-chrome" role="img" aria-label="PRIZM"></span>
    <div class="hub">Hub</div>
    <div class="card stack" style="text-align:left">
      <div class="row">${avatar({ display_name: name, avatar_url: a }, "lg")}<b>${esc(name)}</b></div>
      <label class="field">Code équipe
        <input class="input code-input" id="code" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="······">
      </label>
      <button class="btn primary block" id="join">Rejoindre PRIZM</button>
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
  ["#/strats", "layers", "Strats"],
  ["#/equipe", "users", "Équipe"],
];
function renderShell() {
  document.body.classList.add("in-app");
  $("#app").innerHTML = `<div class="shell">
    <header class="topbar"><span class="logo-chrome" role="img" aria-label="PRIZM"></span><span class="hub">Hub</span><span class="spacer"></span>
      <a href="#/equipe" aria-label="Mon profil">${avatar(S.me)}</a></header>
    <nav class="tabs">
      <div class="brand"><span class="logo-chrome" role="img" aria-label="PRIZM"></span><div class="hub">Hub</div></div>
      ${NAV.map(([h, ic, l]) => `<a href="${h}" data-nav="${h}">${icon(ic)}<span>${l}</span></a>`).join("")}
      <div class="me">${avatar(S.me, "sm")}<span class="grow">${esc(S.me.display_name)}</span></div>
    </nav>
    <main id="view"></main>
    <div class="offbar" role="status">${icon("cloud")}<span class="grow">Hors ligne, dernière version connue</span><button class="btn sm" id="offRetry">Réessayer</button></div>
  </div>`;
  $("#offRetry").onclick = () => start();
  setPending(S.pending || 0);
}
// Nombre d'événements sans réponse, affiché sur l'onglet Planning (téléphone)
function setPending(n) {
  S.pending = n;
  const a = $('[data-nav="#/planning"]');
  if (!a) return;
  $(".nbadge", a)?.remove();
  if (n) a.insertAdjacentHTML("beforeend", `<i class="nbadge" aria-label="${n} sans réponse">${n > 9 ? "9+" : n}</i>`);
}
const PENDING_DAYS = 21;
const pendingOf = (events, rsvps, abs) => events.filter((e) => !e.cancelled && new Date(e.starts_at) > Date.now() && new Date(e.starts_at) < Date.now() + PENDING_DAYS * 864e5
  && !effStatus(rsvps, abs, S.me.id, e).status);

// Sections d'une page longue : tout s'affiche sur PC, une seule à la fois sur téléphone
function secTabs(key, tabs) {
  if (!tabs.some(([k]) => k === S.sec[key])) S.sec[key] = tabs[0][0];
  return `<div class="sec-tabs phone-only" role="tablist" data-secs="${key}">${tabs.map(([k, l]) => `<button role="tab" data-go="${k}" aria-selected="${S.sec[key] === k}" class="${S.sec[key] === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
}
const secAttr = (key, k) => `data-sec="${k}" ${S.sec[key] === k ? "" : 'data-off="1"'}`;
function bindSecs(el) {
  $$("[data-secs]", el).forEach((bar) => bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    S.sec[bar.dataset.secs] = b.dataset.go; haptic(8);
    $$("[data-go]", bar).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
    $$("[data-sec]", el).forEach((x) => x.toggleAttribute("data-off", x.dataset.sec !== b.dataset.go));
    const top = bar.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(bar).top || 0);
    if (scrollY > top) window.scrollTo(0, top);
  }));
}
// Menu d'actions (feuille du bas) : [icône, libellé, fonction, danger]
function openActions(title, items) {
  openModal(title, `<div class="pp-list">${items.map(([ic, l, , d], i) => `<button class="pp ${d ? "danger" : ""}" data-act="${i}">${icon(ic)}<span class="grow">${l}</span></button>`).join("")}</div>`,
    (m, close) => $$("[data-act]", m).forEach((b) => b.onclick = () => { close(); items[+b.dataset.act][2](); }));
}

const ROUTES = [
  [/^#\/planning$/, (el) => pagePlanning(el)],
  [/^#\/event\/([\w-]+)(?:\?do=(\w+))?$/, (el, m) => pageEvent(el, m[1], m[2])],
  [/^#\/dispos$/, (el) => pageDispos(el)],
  [/^#\/progres(?:\/(stats|routine|retours))?$/, (el, m) => pageProgres(el, m[1] || "stats")],
  [/^#\/equipe$/, (el) => pageEquipe(el)],
  [/^#\/strats$/, (el) => pageStratsHome(el)],
  [/^#\/compos$/, (el) => pageComposGrid(el)],
  [/^#\/compos\/compare\?ids=([\w,-]*)$/, (el, m) => pageCompare(el, m[1].split(",").filter(Boolean))],
  [/^#\/playbook$/, (el) => pagePlaybook(el)],
  [/^#\/playbook\/(new|[\w-]+)(?:\?cat=([^&]+))?$/, (el, m) => pagePlaybookEdit(el, m[1], m[2])],
  [/^#\/strats\/(\w+)(\?compos)?$/, (el, m) => pageStratsHome(el, m[1], m[2] ? "compos" : "strats")],
  [/^#\/strat\/(new|[\w-]+)(?:\?map=(\w+))?$/, (el, m) => pageStratEdit(el, m[1], m[2])],
  [/^#\/compo\/(new|[\w-]+)(?:\?map=(\w+))?$/, (el, m) => pageCompoEdit(el, m[1], m[2])],
];
let routeSeq = 0;
// Écrans de détail : plein écran sur téléphone, avec un bouton retour à la place du menu
const DETAIL = /^#\/(event|compo|strat|playbook)\/|^#\/compos\/compare/;
const SKELETON = `<div><div class="page-head"><h1>&nbsp;</h1></div><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`;
async function route() {
  if (!$("#view")) renderShell();
  if (S.editFlush) { const f = S.editFlush; if (!/^#\/(compo|strat|playbook)\//.test(location.hash)) S.editFlush = null; f(); }
  clearTimers();
  const hash = location.hash || "#/";
  const seq = ++routeSeq;
  const view = $("#view");
  const from = S.lastHash, moving = from !== undefined && from !== hash;
  if (moving && S.shown === from) S.scrollPos[from] = window.scrollY;
  document.body.classList.toggle("fs-edit", /^#\/strat\//.test(hash));
  document.body.classList.toggle("detail", DETAIL.test(hash));
  // Retour d'un détail vers sa liste : on retrouve l'endroit où on était
  const backTo = moving && isPhone() && DETAIL.test(from) && !DETAIL.test(hash) ? S.scrollPos[hash] || 0 : 0;
  // Téléphone : l'écran change dès le toucher (dernière version connue ou squelette), les données suivent
  let shownEarly = false;
  if (moving && isPhone() && S.shown !== hash) {
    shownEarly = showSnapshot(hash);
    if (!shownEarly) view.innerHTML = SKELETON;
    S.shown = hash;
    window.scrollTo(0, backTo);
  }
  document.body.classList.add("loading");
  const navKey = hash.startsWith("#/event") ? "#/planning" : /^#\/(compo|strat|playbook)/.test(hash) ? "#/strats" : (NAV.find(([h]) => h !== "#/" && hash.startsWith(h))?.[0] || "#/");
  $$("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === navKey));
  const r = ROUTES.map(([re, fn]) => [hash.match(re), fn]).find(([m]) => m);
  const box = document.createElement("div");
  try {
    if (r) await r[1](box, r[0]); else await pageHome(box);
    if (seq === routeSeq) setOffline(false);
  } catch (e) {
    console.error(e);
    if (seq !== routeSeq) return;
    if (isNetError(e)) {
      setOffline(true);
      if (shownEarly || S.lastHash === hash || showSnapshot(hash)) { S.lastHash = S.shown = hash; document.body.classList.remove("loading"); return; }
    }
    box.innerHTML = `<div class="card empty"><b>Oups</b>${esc(friendlyError(e))}<br><br><button class="btn sm" id="retry">Réessayer</button></div>`;
    box.querySelector("#retry")?.addEventListener("click", route);
  }
  if (seq !== routeSeq) return;
  const changed = S.lastHash !== hash;
  S.lastHash = S.shown = hash;
  document.body.classList.remove("loading");
  view.classList.toggle("view-enter", changed && !shownEarly);
  view.classList.remove("from-left", "from-right");
  if (changed && S.swipeDir) view.classList.add(S.swipeDir === "left" ? "from-right" : "from-left");
  S.swipeDir = null;
  view.replaceChildren(box);
  if (changed) animateCounters(view);
  S.lastRender = Date.now();
  view.classList.remove("stale");
  if (changed && !shownEarly) window.scrollTo(0, backTo);
  saveSnapshot(hash, view);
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
    haptic();
    act(async () => { await setRsvp(box.dataset.rsvp, b.dataset.s); after?.(); }, b.dataset.s === "absent" ? "Absence notée" : "Réponse enregistrée");
  }));
}
function evRow(e, rs, quick = false, abs = []) {
  const mine = effStatus(rs, abs, S.me.id, e).status;
  const present = rs.filter((r) => r.status === "present").length;
  const sub = [eventName(e) === TYPES[e.type] ? null : TYPES[e.type], e.map, e.score_us != null ? `${e.score_us}–${e.score_them}` : null].filter(Boolean).map(esc).join(" · ");
  const right = quick && !mine && !e.cancelled
    ? `<div class="quick" data-rsvp="${e.id}" aria-label="Répondre">
        <button data-s="present" title="Présent">${icon("check")}<span class="phone-only">Présent</span></button><button data-s="peut_etre" title="Peut-être">${icon("maybe")}<span class="phone-only">Peut-être</span></button><button data-s="absent" title="Absent">${icon("x")}<span class="phone-only">Absent</span></button></div>`
    : `<div class="ev-right">${e.cancelled ? '<span class="tiny muted">Annulé</span>' : `<span class="tiny muted mono">${present} ${icon("check", "xs")}</span>`}${mine ? `<span class="st-lbl phone-only ${mine}">${RSVP[mine]}</span>` : ""}<i class="dot ${mine || "none"}" title="${mine ? RSVP[mine] : "Pas répondu"}"></i></div>`;
  return `<div class="ev ${e.cancelled ? "cancelled" : ""} ${quick && !mine && !e.cancelled ? "ask" : ""}">
    <a class="ev-link" href="#/event/${e.id}"><div class="time mono">${fmtTime(e.starts_at)}</div>
      <div class="grow"><div class="title">${esc(eventName(e))}</div><div class="meta">${sub}</div></div></a>
    ${right}
  </div>`;
}

// ---------- Absences, check-in, semaine (partagé) ----------
async function fetchAbsences() {
  return ok(await sb.from("ph_absences").select("*").gte("end_date", dayKey(Date.now() - 2 * 864e5)).order("start_date")) || [];
}
const absenceFor = (abs, mid, d) => { const k = dayKey(d); return (abs || []).find((a) => a.member_id === mid && a.start_date <= k && a.end_date >= k); };
function effStatus(rs, abs, mid, e) {
  const away = absenceFor(abs, mid, e.starts_at);
  const r = rs.find((x) => x.member_id === mid && x.event_id === e.id);
  if (away) return { status: "absent", away, r };
  return { status: r?.status, r };
}
const inCheckinWindow = (e) => { const t = new Date(e.starts_at) - Date.now(); return !e.cancelled && t <= 2 * 3600e3 && t > -45 * 60e3; };
const ABS_REASONS = ["Vacances", "Exams", "Malade", "Autre"];
const fmtShort = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const absLabel = (a) => `${a.start_date === a.end_date ? fmtShort(a.start_date) : `${fmtShort(a.start_date)} → ${fmtShort(a.end_date)}`}${a.reason ? ` · ${esc(a.reason)}` : ""}`;

async function setCheckin(eventId, checkin, late) {
  const cur = ok(await sb.from("ph_rsvps").select("status").eq("event_id", eventId).eq("member_id", S.me.id).maybeSingle());
  ok(await sb.from("ph_rsvps").upsert({
    event_id: eventId, member_id: S.me.id,
    status: cur?.status && cur.status !== "absent" ? cur.status : "present",
    checkin, late_minutes: checkin === "retard" ? (late ?? 10) : null, checkin_at: new Date().toISOString(),
  }));
}
function checkinHTML(e, r) {
  const c = r?.checkin;
  return `<div data-checkin="${e.id}">
    <div class="rsvp two">
      <button data-c="pret" class="present ${c === "pret" ? "on" : ""}">${icon("check")} Prêt</button>
      <button data-c="retard" class="${c === "retard" ? "on" : ""}">${icon("clock")} En retard</button>
    </div>
    <div class="chips late ${c === "retard" ? "" : "hidden"}" style="margin-top:8px">${[5, 10, 15, 30].map((n) => `<button class="chip ${r?.late_minutes === n ? "on" : ""}" data-late="${n}">+${n} min</button>`).join("")}</div>
  </div>`;
}
function bindCheckin(el, after) {
  $$("[data-checkin]", el).forEach((box) => {
    const id = box.dataset.checkin;
    box.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-c]"), l = ev.target.closest("[data-late]");
      if (b) {
        $$("[data-c]", box).forEach((x) => x.classList.toggle("on", x === b));
        $(".late", box).classList.toggle("hidden", b.dataset.c !== "retard");
        haptic();
        act(async () => { await setCheckin(id, b.dataset.c); after?.(); }, b.dataset.c === "pret" ? "Prêt ✓" : "Retard noté");
      }
      if (l) {
        $$("[data-late]", box).forEach((x) => x.classList.toggle("on", x === l));
        act(async () => { await setCheckin(id, "retard", +l.dataset.late); after?.(); }, `Retard : ${l.dataset.late} min`);
      }
    });
  });
}
function lobbyHTML(e) {
  if (!e.lobby) return "";
  const isLink = /^https?:\/\//i.test(e.lobby);
  return `<div class="lobby"><span class="tiny muted">Lobby</span>${isLink ? `<a class="grow mono ellipsis" href="${esc(e.lobby)}" target="_blank" rel="noopener">${esc(e.lobby)}</a>` : `<code class="grow">${esc(e.lobby)}</code>`}
    <button class="btn icon ghost sm" data-copy-text="${esc(e.lobby)}" aria-label="Copier">${icon("copy")}</button></div>`;
}
function bindCopy(el) {
  $$("[data-copy-text]", el).forEach((b) => b.onclick = () => act(async () => { await navigator.clipboard.writeText(b.dataset.copyText); }, "Copié"));
}
function weekStart(offset = 0) {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - wdIdx(d) + 7 * offset); return d;
}
function weekHTML(events, rsvps, ws, abs = []) {
  return `<div class="week">${Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws); d.setDate(d.getDate() + i);
    const k = dayKey(d);
    const evs = events.filter((e) => dayKey(e.starts_at) === k);
    const away = absenceFor(abs, S.me.id, d);
    return `<div class="wday ${k === todayKey() ? "today" : ""}">
      <div class="wd-head"><span>${DAYS[i]}</span><b>${d.getDate()}</b></div>
      <div class="wd-body">${evs.map((e) => {
        const st = effStatus(rsvps, abs, S.me.id, e).status;
        return `<a class="wev ${e.cancelled ? "cancelled" : ""}" href="#/event/${e.id}"><span class="mono wtime">${fmtTime(e.starts_at)}</span><span class="wname">${esc(eventName(e))}</span><i class="dot ${st || "none"}"></i></a>`;
      }).join("")}${away ? `<span class="wempty">Absent</span>` : (evs.length ? "" : `<button class="wadd" data-addday="${k}" aria-label="Ajouter un événement">${icon("plus")}</button>`)}</div>
    </div>`;
  }).join("")}</div>`;
}

// ============================================================
//  ACCUEIL (tableau de bord)
// ============================================================
async function pageHome(el) {
  const now = Date.now();
  const ws = weekStart(0);
  const [upcoming, past, abs, routine, status] = await Promise.all([
    sb.from("ph_events").select("*").eq("cancelled", false)
      .gte("starts_at", new Date(Math.min(now - 6 * 3600e3, +ws)).toISOString())
      .lte("starts_at", new Date(now + 21 * 864e5).toISOString()).order("starts_at").then(ok),
    sb.from("ph_events").select("*").eq("cancelled", false)
      .gte("starts_at", new Date(now - 60 * 864e5).toISOString()).lt("starts_at", new Date(now).toISOString())
      .order("starts_at", { ascending: false }).then(ok),
    fetchAbsences(),
    loadRoutine(S.me.id),
    S.me.is_admin ? sb.from("ph_status").select("*").eq("key", "reminders").maybeSingle().then(ok).catch(() => null) : null,
  ]);
  const events = (upcoming || []).filter((e) => eventEnd(e) > now);
  const recent30 = (past || []).filter((e) => new Date(e.starts_at) > now - 30 * 864e5);
  const rsvps = await fetchRsvps([...new Set([...(upcoming || []), ...recent30].map((e) => e.id))]);
  const rsOf = (id) => rsvps.filter((r) => r.event_id === id);
  const next = events[0];
  const later = events.slice(1, 5);
  const first = S.me.display_name.split(/\s+/)[0];
  const pct = routine.items.length ? Math.round((routine.todayDone / routine.items.length) * 100) : 0;
  const mineNext = next ? effStatus(rsvps, abs, S.me.id, next) : null;

  // Forme récente + map pool (matchs/praccs/tournois avec score)
  const scored = (past || []).filter((e) => COMPETITIVE_TYPES.includes(e.type) && e.score_us != null && e.score_them != null);
  const form = scored.slice(0, 5);
  const wins = scored.filter((e) => e.score_us > e.score_them).length;
  // Présence sur 30 jours
  const players = S.members.filter((m) => m.status !== "staff");
  const presence = players.map((m) => {
    const n = recent30.length;
    const p = recent30.filter((e) => effStatus(rsvps, abs, m.id, e).status === "present").length;
    return { m, n, pct: n ? Math.round((p / n) * 100) : null };
  });
  const stale = status && (Date.now() - new Date(status.updated_at) > 20 * 60e3 || status.value?.ok === false);

  setPending(pendingOf(events, rsvps, abs).length);
  el.innerHTML = `
    <div class="page-head home"><span class="logo-chrome phone-only" role="img" aria-label="PRIZM"></span><h1>Salut ${esc(first)}</h1>
      <button class="btn icon" data-new aria-label="Nouvel événement">${icon("plus")}</button></div>
    <div class="stack">
      ${stale ? `<div class="notice warn">${icon("info")}<div><b>Les rappels automatiques ne tournent plus</b><p>Dernier passage ${relTime(status.updated_at)}</p></div></div>` : ""}
      ${await pushNoticeHTML()}
      <div class="dash">
        ${next ? `
        <div class="card hero span2">
          <a href="#/event/${next.id}" class="block-link">
            <div class="tiny muted">${relDay(next.starts_at)} · ${fmtTime(next.starts_at)}${next.map ? ` · ${esc(next.map)}` : ""}</div>
            <h2 class="hero-title">${esc(eventName(next))}</h2>
          </a>
          <div class="countdown" id="cd"></div>
          ${lobbyHTML(next)}
          ${mineNext.away ? `<div class="notice" style="margin-top:4px">${icon("info")}<div><b>Tu es absent</b><p>${absLabel(mineNext.away)}</p></div></div>`
            : inCheckinWindow(next) && mineNext.status !== "absent" ? checkinHTML(next, mineNext.r)
            : rsvpButtons(next.id, mineNext.status)}
        </div>` : `
        <div class="card empty span2"><b>Rien de prévu</b><br><button class="btn primary" data-new>${icon("plus")} Créer un événement</button></div>`}

        ${routine.items.length ? `<div class="card phone-only"><div class="card-title"><h2>Routine du jour</h2><a class="tiny muted" href="#/progres/routine">${routine.streak ? `${routine.streak} jour${routine.streak > 1 ? "s" : ""} d'affilée` : "Voir"}</a></div>
          ${routine.items.map((it) => routineRow(it, routine.doneToday.has(it.id))).join("")}</div>` : ""}
        <a class="card routine-mini ${routine.items.length ? "desk-only" : ""}" href="#/progres/routine">
          <div class="row between"><h2 style="margin:0">Routine</h2><span class="small muted mono">${routine.items.length ? `${routine.todayDone}/${routine.items.length}` : "À créer"}</span></div>
          ${routine.items.length ? `<div class="progress" style="margin-top:14px"><div style="width:${pct}%"></div></div>
            <div class="streak" style="margin-top:16px"><div class="num" data-count="${routine.streak}">${routine.streak}</div><div class="muted small">jour${routine.streak > 1 ? "s" : ""}<br>d'affilée</div></div>` : ""}
        </a>

        ${later.length ? `<div class="card"><div class="card-title"><h2>Ensuite</h2><a class="tiny muted" href="#/planning">Tout voir</a></div>
          ${later.map((e) => evRow(e, rsOf(e.id), true, abs)).join("")}</div>` : ""}

        <div class="card desk-only"><div class="card-title"><h2>Forme</h2>${scored.length ? `<span class="tiny muted">${Math.round((wins / scored.length) * 100)}% sur ${scored.length}</span>` : ""}</div>
          ${form.length ? `<div class="form-pills">${form.map((e) => `<a href="#/event/${e.id}" class="fpill ${e.score_us > e.score_them ? "w" : "l"}" title="${esc(eventName(e))} ${e.score_us}–${e.score_them}">${e.score_us > e.score_them ? "V" : "D"}</a>`).join("")}</div>
            <div class="tiny muted" style="margin-top:12px">${form.slice(0, 3).map((e) => `${esc(e.opponent || TYPES[e.type])} ${e.score_us}–${e.score_them}`).join(" · ")}</div>`
          : '<div class="muted small">Entre les scores dans le bilan des matchs.</div>'}
        </div>

        <div class="card desk-only"><div class="card-title"><h2>Présence</h2></div>
          ${recent30.length ? presence.map(({ m, pct: p }) => `<div class="bar-row clickable" data-player="${m.id}"><span class="grow ellipsis">${esc(m.display_name)}</span>
            <div class="bar"><div style="width:${p ?? 0}%"></div></div><span class="mono tiny muted" style="width:36px;text-align:right">${p ?? "—"}%</span></div>`).join("")
          : '<div class="muted small">Pas encore d\'historique.</div>'}
        </div>

        <div class="card desk-only span3"><div class="card-title"><h2>Cette semaine</h2><a class="tiny muted" href="#/planning" data-week>Planning</a></div>
          ${weekHTML((upcoming || []).filter((e) => new Date(e.starts_at) >= ws && new Date(e.starts_at) < +ws + 7 * 864e5), rsvps, ws, abs)}
        </div>
      </div>
    </div>`;

  bindRsvp(el, () => setTimeout(route, 300));
  bindCheckin(el, () => setTimeout(route, 300));
  bindCopy(el);
  $("[data-week]", el)?.addEventListener("click", () => { S.planTab = "semaine"; S.weekOffset = 0; });
  $$("[data-new]", el).forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openEventForm(); }));
  bindPushNotice(el);
  bindPlayerLinks(el);
  bindWeekAdd(el);
  bindRoutine(el);
  if (next) {
    const cd = $("#cd", el);
    const tick = () => {
      const ms = new Date(next.starts_at) - Date.now();
      if (ms <= 0) { cd.innerHTML = `<div style="min-width:auto;padding:10px 16px"><b style="font-size:1.1rem">En cours</b></div>`; return; }
      const d = Math.floor(ms / 864e5), h = Math.floor(ms / 3600e3) % 24, m = Math.floor(ms / 60e3) % 60, s = Math.floor(ms / 1e3) % 60;
      cd.innerHTML = (d ? `<div><b>${d}</b><span>j</span></div>` : "") + `<div><b>${pad(h)}</b><span>h</span></div><div><b>${pad(m)}</b><span>min</span></div>` + (d ? "" : `<div><b>${pad(s)}</b><span>s</span></div>`);
    };
    tick();
    S.timers.push(setInterval(tick, 1000));
  }
}
function bindPlayerLinks(el) {
  $$("[data-player]", el).forEach((b) => b.addEventListener("click", (e) => {
    if (e.target.closest("[data-manage]")) return;
    S.statsMember = b.dataset.player; S.statsFilter = {};
    location.hash = "#/progres/stats";
  }));
}
function bindWeekAdd(el) {
  $$("[data-addday]", el).forEach((b) => b.onclick = (e) => { e.preventDefault(); openEventForm(null, { date: b.dataset.addday }); });
}
function relTime(d) {
  const m = Math.round((Date.now() - new Date(d)) / 60e3);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 48) return `il y a ${h} h`;
  return `le ${fmtShort(d)}`;
}

// ============================================================
//  PLANNING (liste ou semaine)
// ============================================================
async function pagePlanning(el) {
  const now = Date.now();
  const tab = S.planTab || "avenir";
  S.weekOffset ??= 0;
  let events = [], ws = null;
  if (tab === "semaine") {
    ws = weekStart(S.weekOffset);
    events = ok(await sb.from("ph_events").select("*").gte("starts_at", ws.toISOString()).lt("starts_at", new Date(+ws + 7 * 864e5).toISOString()).order("starts_at")) || [];
  } else if (tab === "avenir") {
    events = (ok(await sb.from("ph_events").select("*").gte("starts_at", new Date(now - 6 * 3600e3).toISOString()).order("starts_at").limit(150)) || []).filter((e) => eventEnd(e) > now);
  } else {
    events = (ok(await sb.from("ph_events").select("*").lt("starts_at", new Date(now).toISOString()).order("starts_at", { ascending: false }).limit(60)) || []).filter((e) => eventEnd(e) <= now);
  }
  const [rsvps, abs] = await Promise.all([fetchRsvps(events.map((e) => e.id)), fetchAbsences()]);
  const groups = new Map();
  events.forEach((e) => { const k = dayKey(e.starts_at); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
  const wsEnd = ws ? new Date(+ws + 6 * 864e5) : null;

  el.innerHTML = `
    <div class="page-head"><h1>Planning</h1>
      <button class="btn primary" id="new" aria-label="Nouvel événement">${icon("plus")} <span class="desk-only">Nouveau</span></button></div>
    <div class="seg main-seg" style="margin-bottom:18px">
      <button data-tab="avenir" class="${tab === "avenir" ? "on" : ""}">À venir</button>
      <button data-tab="semaine" class="${tab === "semaine" ? "on" : ""}">Semaine</button>
      <button data-tab="passes" class="${tab === "passes" ? "on" : ""}">Passés</button></div>
    ${tab === "semaine" ? `
      <div class="row between" style="margin-bottom:12px">
        <button class="btn icon ghost" data-wk="-1" aria-label="Semaine précédente">${icon("back")}</button>
        <div class="center"><b>${fmtShort(ws)} – ${fmtShort(wsEnd)}</b>${S.weekOffset ? `<div><button class="btn ghost sm" data-wk="0">Cette semaine</button></div>` : ""}</div>
        <button class="btn icon ghost" data-wk="1" aria-label="Semaine suivante"><span style="transform:rotate(180deg);display:grid">${icon("back")}</span></button>
      </div>
      <div class="card">${weekHTML(events, rsvps, ws, abs)}</div>`
    : events.length ? [...groups].map(([k, evs]) => `
      <div class="day-group"><div class="day-label ${k === todayKey() ? "today" : ""}">${relDay(evs[0].starts_at)}</div>
        ${evs.map((e) => evRow(e, rsvps.filter((r) => r.event_id === e.id), tab === "avenir", abs)).join("")}</div>`).join("")
    : `<div class="card empty"><b>${tab === "avenir" ? "Rien de prévu" : "Rien pour l'instant"}</b></div>`}
    `;
  if (tab === "avenir") setPending(pendingOf(events, rsvps, abs).length);
  $$("[data-tab]", el).forEach((b) => b.onclick = () => { S.planTab = b.dataset.tab; route(); });
  bindWeekAdd(el);
  $$("[data-wk]", el).forEach((b) => b.onclick = () => { const v = +b.dataset.wk; S.weekOffset = v === 0 ? 0 : S.weekOffset + v; route(); });
  bindRsvp(el, () => setTimeout(route, 300));
  $("#new", el).onclick = () => openEventForm();
}

// ---------- Détail d'un événement ----------
async function pageEvent(el, id, doAct) {
  // Action venant d'un bouton de notification (Présent, Absent, Prêt, En retard)
  if (doAct) {
    history.replaceState(null, "", `#/event/${id}`);
    S.lastHash = `#/event/${id}`;
    try {
      if (["present", "peut_etre", "absent"].includes(doAct)) { await setRsvp(id, doAct); toast(`Réponse : ${RSVP[doAct]}`); }
      if (doAct === "pret" || doAct === "retard") { await setCheckin(id, doAct); toast(doAct === "pret" ? "Prêt ✓" : "Retard noté (10 min)"); }
    } catch (err) { toast(friendlyError(err), true); }
  }
  const e = ok(await sb.from("ph_events").select("*").eq("id", id).maybeSingle());
  if (!e) { el.innerHTML = `<a class="btn ghost sm" href="#/planning">${icon("back")} Planning</a><div class="card empty" style="margin-top:12px"><b>Événement introuvable</b></div>`; return; }
  const started = new Date(e.starts_at) <= Date.now();
  const [rsvps, abs, feedback, myFb] = await Promise.all([
    fetchRsvps([id]),
    fetchAbsences(),
    started ? sb.from("ph_feedback").select("id,event_id,target_id,kind,content,created_at").eq("event_id", id).order("created_at", { ascending: false }).then(ok) : [],
    started ? sb.rpc("ph_my_feedback_ids").then(ok) : [],
  ]);
  const st = (mid) => effStatus(rsvps, abs, mid, e);
  const mine = st(S.me.id);
  const compCard = await eventCompHTML(e).catch(() => "");
  const tit = titulaires();
  const titOk = tit.filter((m) => st(m.id).status === "present").length;
  const missing = Math.max(0, Math.min(5, tit.length || 5) - titOk);
  const myFbIds = new Set((myFb || []).map((x) => (typeof x === "string" ? x : Object.values(x)[0])));
  const competitive = COMPETITIVE_TYPES.includes(e.type);
  const checkin = inCheckinWindow(e) && mine.status !== "absent";

  const memberLine = (m) => {
    const s = st(m.id), r = s.r;
    const label = s.away ? `Absent · ${esc(s.away.reason || "absence")}` : s.status ? RSVP[s.status] : "—";
    const ck = !s.away && r?.checkin === "pret" ? '<span class="badge ok">Prêt</span>' : !s.away && r?.checkin === "retard" ? `<span class="badge warn">+${r.late_minutes || "?"} min</span>` : "";
    return `<div class="mrow">${avatar(m, "sm")}<div class="grow"><span class="name">${esc(m.display_name)}</span>${m.id === S.me.id ? ' <span class="tiny muted">(toi)</span>' : ""}
      ${r?.comment && !s.away ? `<div class="tiny muted">« ${esc(r.comment)} »</div>` : ""}</div>
      ${ck}<span class="row tiny ${s.status ? "muted" : "dim"}" style="gap:6px">${label} <i class="dot ${s.status || "none"}"></i></span></div>`;
  };

  el.innerHTML = `
    <div class="row between ev-bar" style="margin:-6px 0 12px">
      <a class="btn ghost sm" href="#/planning" style="margin-left:-8px" aria-label="Retour au planning">${icon("back")} <span class="desk-only">Planning</span></a>
      <b class="bar-title phone-only ellipsis">${esc(eventName(e))}</b>
      <button class="btn icon ghost phone-only" id="evmore" aria-label="Plus d'actions">${icon("dots")}</button>
      <div class="row desk-only" style="gap:4px">
        <button class="btn icon ghost" id="edit" title="Modifier">${icon("edit")}</button>
        <button class="btn icon ghost" id="cancel" title="${e.cancelled ? "Rétablir" : "Annuler l'événement"}">${icon("ban")}</button>
        <button class="btn icon ghost" id="del" title="Supprimer">${icon("trash")}</button>
      </div>
    </div>
    <div class="grid two ev-grid">
      <div class="stack">
        <div class="card hero">
          <div class="tiny muted">${TYPES[e.type]}${e.map ? ` · ${esc(e.map)}` : ""}${e.cancelled ? " · Annulé" : ""}</div>
          <h1 class="hero-title">${esc(eventName(e))}</h1>
          <div class="muted">${cap(fmtDate(e.starts_at))} · ${fmtTime(e.starts_at)}${e.ends_at ? `–${fmtTime(e.ends_at)}` : ""}</div>
          ${e.notes ? `<div style="white-space:pre-wrap;line-height:1.5;margin-top:14px" class="small">${esc(e.notes)}</div>` : ""}
          <div style="margin-top:14px">${lobbyHTML(e)}</div>
          ${mine.away ? `<div class="notice" style="margin-top:12px">${icon("info")}<div><b>Tu es absent</b><p>${absLabel(mine.away)}</p></div></div>`
            : checkin ? `<div class="dock" style="margin-top:16px">${checkinHTML(e, mine.r)}</div>`
            : !started && !e.cancelled ? `<div class="dock" style="margin-top:16px">${rsvpButtons(e.id, mine.status)}</div>
              <input class="input" id="comment" placeholder="Un mot ?" value="${esc(mine.r?.comment || "")}" style="margin-top:10px" maxlength="120">` : ""}
        </div>

        ${started && competitive ? `<div class="card ev-bilan"><h2>Bilan</h2>
          <div class="score-row">
            <label class="field">PRIZM<input class="input mono center" id="su" type="number" min="0" max="99" inputmode="numeric" value="${e.score_us ?? ""}"></label>
            <span class="score-sep">–</span>
            <label class="field">${esc(e.opponent || "Adversaire")}<input class="input mono center" id="st" type="number" min="0" max="99" inputmode="numeric" value="${e.score_them ?? ""}"></label>
            <label class="field grow">Map<select class="input" id="smap"><option value="">—</option>${MAPS.map((m) => `<option ${m === e.map ? "selected" : ""}>${m}</option>`).join("")}</select></label>
          </div>
          <div class="stack" style="margin-top:12px">
            <label class="field">Ce qui a marché<input class="input" id="dg" maxlength="160" value="${esc(e.debrief_good || "")}" ></label>
            <label class="field">À bosser<input class="input" id="db" maxlength="160" value="${esc(e.debrief_bad || "")}" ></label>
            <button class="btn block" id="saveDebrief">Enregistrer le bilan</button>
          </div></div>` : ""}

        ${compCard}

        ${started ? `<div class="card"><div class="card-title"><h2>Retours anonymes</h2><button class="btn sm" id="fb">${icon("plus")} Retour</button></div>
          ${feedback.length ? feedback.map((f) => fbHTML(f, myFbIds.has(f.id), true)).join("") : '<div class="muted small">Aucun retour.</div>'}</div>` : ""}
      </div>

      <div class="card ev-pres">
        <div class="card-title"><h2>Présences</h2>${!started && !e.cancelled && tit.length
          ? (missing === 0 ? '<span class="badge ok">Complet</span>' : `<span class="badge warn">Manque ${missing}</span>`) : ""}</div>
        ${["titulaire", "remplacant", "staff"].map((s) => {
          const ms = S.members.filter((m) => m.status === s);
          return ms.length ? `<div class="section-label">${STATUS[s]}s</div>${ms.map(memberLine).join("")}` : "";
        }).join("")}
      </div>
    </div>`;

  bindRsvp(el, () => setTimeout(route, 250));
  bindCheckin(el, () => setTimeout(route, 250));
  bindCopy(el);
  $("#comment", el)?.addEventListener("change", (ev) => act(async () => {
    await setRsvp(e.id, $(".rsvp button.on", el)?.dataset.s || mine.status || "present", ev.target.value.trim());
  }, "Commentaire enregistré"));
  $("#edit", el).onclick = () => openEventForm(e);
  $("#cancel", el).onclick = () => act(async () => { ok(await sb.from("ph_events").update({ cancelled: !e.cancelled }).eq("id", e.id)); route(); }, e.cancelled ? "Événement rétabli" : "Événement annulé");
  $("#del", el).onclick = () => confirmModal("Supprimer cet événement ?", "Les réponses et les retours liés seront aussi supprimés.", "Supprimer", async () => {
    ok(await sb.from("ph_events").delete().eq("id", e.id));
    toast("Événement supprimé");
    location.hash = "#/planning";
  });
  $("#saveDebrief", el)?.addEventListener("click", () => act(async () => {
    const v = (x) => (x === "" ? null : Math.max(0, parseInt(x, 10)));
    ok(await sb.from("ph_events").update({
      score_us: v($("#su", el).value), score_them: v($("#st", el).value), map: $("#smap", el).value || null,
      debrief_good: $("#dg", el).value.trim() || null, debrief_bad: $("#db", el).value.trim() || null,
    }).eq("id", e.id));
  }, "Bilan enregistré"));
  $("#evmore", el).onclick = () => openActions(eventName(e), [
    ["edit", "Modifier", () => $("#edit", el).click()],
    ["ban", e.cancelled ? "Rétablir l'événement" : "Annuler l'événement", () => $("#cancel", el).click()],
    ["trash", "Supprimer", () => $("#del", el).click(), true],
  ]);
  $("#fb", el)?.addEventListener("click", () => openFeedbackForm(e.id));
  $("#evcomp", el)?.addEventListener("change", (ev) => act(async () => {
    ok(await sb.from("ph_events").update({ comp_id: ev.target.value || null }).eq("id", e.id)); route();
  }, "Compo mise à jour"));
  bindFbDelete(el);
}

function confirmModal(title, text, btn, fn) {
  openModal(title, `<p class="muted" style="margin-top:0">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>Retour</button><button class="btn danger" id="yes">${esc(btn)}</button></div>`,
    (m, close) => { const b = $("#yes", m); b.onclick = async () => { b.disabled = true; await act(async () => { await fn(); close(); }); b.disabled = false; }; });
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
        <label class="field full" id="oppField">Adversaire<input class="input" id="opp" maxlength="60"  value="${esc(e?.opponent || "")}"></label>
        <label class="field full">Titre<input class="input" id="title" maxlength="80"  value="${esc(e && !e.opponent ? e.title : "")}"></label>
        <label class="field">Date<input class="input" id="date" type="date" value="${date}" required></label>
        <label class="field">Heure<input class="input" id="time" type="time" value="${time}" step="300" required></label>
        <label class="field">Durée<select class="input" id="dur">${durOpts.sort((a, b) => a - b).map((d) => `<option value="${d}" ${d === dur ? "selected" : ""}>${d >= 60 ? `${Math.floor(d / 60)} h${d % 60 ? pad(d % 60) : ""}` : `${d} min`}</option>`).join("")}</select></label>
        <label class="field">Map<select class="input" id="map"><option value="">—</option>${MAPS.map((m) => `<option ${m === (e?.map || pre.map) ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        <label class="field full">Lobby<input class="input" id="lobby" maxlength="200" value="${esc(e?.lobby || "")}" autocapitalize="off"></label>
        <label class="field full">Notes<textarea class="input" id="notes" maxlength="1000" >${esc(e?.notes || "")}</textarea></label>
        ${e ? "" : `<label class="field full">Répéter<select class="input" id="rep"><option value="1">Non</option><option value="4">Chaque semaine, 4 fois</option><option value="8">Chaque semaine, 8 fois</option><option value="12">Chaque semaine, 12 fois</option></select></label>`}
      </div>
      <button class="btn primary block" id="save">${e ? "Enregistrer" : "Créer l'événement"}</button>
      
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
      const base = { type: t, title, opponent: opp || null, map: $("#map", m).value || null, lobby: $("#lobby", m).value.trim() || null, notes: $("#notes", m).value.trim() || null };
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
        // L'équipe est prévenue tout de suite (une seule notif pour une série), sans bloquer l'écran
        sb.functions.invoke("hub-api", { body: { action: "new-event", event: created[0].id, count: n } }).then(({ data, error }) => {
          if (error) throw error;
          if (data?.sent) toast(data.sent > 1 ? `${data.sent} joueurs prévenus` : "1 joueur prévenu");
        }).catch((err) => { console.error(err); toast("Événement créé, mais l'équipe n'a pas pu être prévenue", true); });
      }
    });
  });
}

// ============================================================
//  DISPOS
// ============================================================
// Les 7 prochains jours à partir d'aujourd'hui (les jours passés ne s'affichent pas)
const next7 = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
const dayTitle = (d, i) => (i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : cap(DAYS_LONG[wdIdx(d)]));
const daySub = (d) => `${DAYS[wdIdx(d)].toLowerCase()}. ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const HOUR_GROUPS = [["Journée", 0, 8], ["Soir", 8, 14], ["Nuit", 14, 16]]; // index dans HOURS
const absentOn = (abs, mid, key) => abs.some((a) => a.member_id === mid && a.start_date <= key && a.end_date >= key);
// Heure en cours (dans HOURS) ; -1 hors de la plage 10h–02h
const curHourIdx = () => HOURS.indexOf(new Date().getHours());

function hourHead() {
  return `<div class="dg-row dg-headrow"><span></span><span class="dg-groups">${HOUR_GROUPS.map(([l, a, b]) => `<span style="grid-column:${a + 1} / ${b + 1}">${l}</span>`).join("")}</span></div>
    <div class="dg-row dg-headrow"><span></span><span class="dg-hours">${HOURS.map((h, i) => `<span class="${i === 8 || i === 14 ? "sep" : ""}">${pad(h)}</span>`).join("")}</span></div>`;
}

async function pageDispos(el) {
  const [rows, absAll] = await Promise.all([sb.from("ph_availability").select("member_id,weekday,hour").then(ok), fetchAbsences()]);
  const absUpcoming = (absAll || []).filter((a) => a.end_date >= todayKey());
  const myAbs = absUpcoming.filter((a) => a.member_id === S.me.id);
  const byMember = new Map();
  rows.forEach((r) => {
    if (!byMember.has(r.member_id)) byMember.set(r.member_id, Array.from({ length: 7 }, () => new Set()));
    byMember.get(r.member_id)[r.weekday].add(r.hour);
  });
  const daysOf = (mid) => byMember.get(mid) || Array.from({ length: 7 }, () => new Set());
  const mine = daysOf(S.me.id);
  const tit = titulaires();
  const n = tit.length;
  const noFill = S.members.filter((m) => m.status !== "staff" && !daysOf(m.id).some((d) => d.size));
  const days = next7();
  const nowI = curHourIdx();

  // Titulaires dispo à une date donnée (absents exclus)
  const freeAt = (d, h) => { const k = dayKey(d), w = wdIdx(d); return tit.filter((m) => daysOf(m.id)[w].has(h) && !absentOn(absUpcoming, m.id, k)); };

  const row = (d, i, cells, sum, attrs) => `<button class="dg-row dg-day ${i === 0 ? "today" : ""}" ${attrs}>
      <span class="dg-name"><b class="lg">${dayTitle(d, i)}</b><b class="sm">${i === 0 ? "Auj." : i === 1 ? "Demain" : DAYS[wdIdx(d)]}</b><small>${daySub(d)}</small></span>
      <span class="dg-cells">${cells}</span>
      <span class="dg-sum ${sum.dim ? "dim" : ""}">${sum.txt}</span></button>`;

  const myRows = days.map((d, i) => {
    const w = wdIdx(d), k = dayKey(d), away = absentOn(myAbs, S.me.id, k);
    const r = runs(HOURS.filter((h) => mine[w].has(h)));
    const cells = HOURS.map((h, j) => `<i class="${away ? "away" : mine[w].has(h) ? "on" : ""} ${i === 0 && j === nowI ? "now" : ""} ${j === 8 || j === 14 ? "sep" : ""}"></i>`).join("");
    return row(d, i, cells, away ? { txt: "Absent", dim: true } : r.length ? { txt: r.map(rangeLabel).join("  ·  ") } : { txt: "Pas dispo — touche pour remplir", dim: true }, `data-day="${w}" data-label="${esc(dayTitle(d, i))}"`);
  }).join("");

  const teamRows = days.map((d, i) => {
    const counts = HOURS.map((h) => freeAt(d, h).length);
    const full = n ? runs(HOURS.filter((h, j) => counts[j] >= n)) : [];
    const almost = n > 1 ? runs(HOURS.filter((h, j) => counts[j] === n - 1)) : [];
    const cells = counts.map((c, j) => `<i class="${!c ? "" : c >= n ? "full" : c === n - 1 ? "almost" : "part"} ${i === 0 && j === nowI ? "now" : ""} ${j === 8 || j === 14 ? "sep" : ""}">${c ? c : ""}</i>`).join("");
    const txt = full.length ? `Tous là ${full.map(rangeLabel).join("  ·  ")}` : almost.length ? `${n - 1}/${n} ${almost.slice(0, 2).map(rangeLabel).join("  ·  ")}` : "Aucun créneau commun";
    return row(d, i, cells, { txt, dim: !full.length && !almost.length }, `data-tday="${i}"`);
  }).join("");

  el.innerHTML = `
    <div class="page-head"><h1>Dispos</h1></div>
    <div class="seg main-seg" style="margin-bottom:16px"><button data-v="moi" class="${S.dispoView === "moi" ? "on" : ""}">Moi</button><button data-v="equipe" class="${S.dispoView === "equipe" ? "on" : ""}">Équipe</button></div>
    ${S.dispoView === "moi" ? `
      <div class="card dgrid-card">
        <div class="card-title"><h2>Mes 7 prochains jours</h2><span class="legend"><span><i class="lg-on"></i>Dispo</span></span></div>
        <div class="dgrid">${hourHead()}${myRows}</div>
      </div>
      <div class="card narrow" style="margin-top:14px">
        <div class="card-title"><h2>Absences</h2><button class="btn sm" id="addAbs">${icon("plus")} Ajouter</button></div>
        ${myAbs.length ? myAbs.map((a) => `<div class="mrow"><span class="grow">${absLabel(a)}</span><button class="btn icon ghost sm" data-delabs="${a.id}" aria-label="Supprimer">${icon("trash")}</button></div>`).join("") : ""}
      </div>` : `
      <div class="card dgrid-card">
        <div class="card-title"><h2>Titulaires · 7 jours</h2><span class="legend"><span><i class="lg-full"></i>${n}/${n}</span><span><i class="lg-almost"></i>${Math.max(0, n - 1)}/${n}</span><span><i class="lg-part"></i>moins</span></span></div>
        <div class="dgrid">${hourHead()}${teamRows}</div>
        ${noFill.length ? `<div class="tiny dim" style="margin-top:12px">Pas encore rempli : ${noFill.map((m) => esc(m.display_name)).join(", ")}</div>` : ""}
      </div>
      ${absUpcoming.length ? `<div class="card narrow" style="margin-top:14px"><h2>Absences à venir</h2>
        ${absUpcoming.map((a) => `<div class="mrow">${avatar(member(a.member_id), "sm")}<span class="name" style="width:110px">${esc(member(a.member_id)?.display_name || "?")}</span><span class="grow small muted">${absLabel(a)}</span></div>`).join("")}</div>` : ""}`}`;

  $$("[data-v]", el).forEach((b) => b.onclick = () => { S.dispoView = b.dataset.v; route(); });
  $$("[data-day]", el).forEach((b) => b.onclick = () => openDayEditor(+b.dataset.day, mine, b.dataset.label));
  $("#addAbs", el)?.addEventListener("click", openAbsenceForm);
  $$("[data-delabs]", el).forEach((b) => b.onclick = () => act(async () => { ok(await sb.from("ph_absences").delete().eq("id", b.dataset.delabs)); route(); }, "Absence supprimée"));
  $$("[data-tday]", el).forEach((b) => b.onclick = () => { const d = days[+b.dataset.tday]; openTeamDay(d, (dd, h) => freeAt(dd, h), n, dayTitle(d, +b.dataset.tday)); });
}

function openAbsenceForm() {
  const t = todayKey();
  openModal("Absence", `<div class="stack">
    <div class="form-grid">
      <label class="field">Du<input class="input" type="date" id="a1" value="${t}" min="${t}"></label>
      <label class="field">Au<input class="input" type="date" id="a2" value="${t}" min="${t}"></label>
    </div>
    <div class="chips" style="flex-wrap:wrap">${ABS_REASONS.map((r, i) => `<button class="chip ${i === 0 ? "on" : ""}" data-r="${r}">${r}</button>`).join("")}</div>
    <button class="btn primary block" id="saveAbs">Enregistrer</button></div>`, (m, close) => {
    let reason = ABS_REASONS[0];
    $$("[data-r]", m).forEach((b) => b.onclick = () => { reason = b.dataset.r; $$("[data-r]", m).forEach((x) => x.classList.toggle("on", x === b)); });
    $("#a1", m).onchange = () => { if ($("#a2", m).value < $("#a1", m).value) $("#a2", m).value = $("#a1", m).value; };
    $("#saveAbs", m).onclick = () => act(async () => {
      const a = $("#a1", m).value, b = $("#a2", m).value;
      if (!a || !b) throw new Error("Choisis les dates");
      if (b < a) throw new Error("La date de fin est avant le début");
      ok(await sb.from("ph_absences").insert({ member_id: S.me.id, start_date: a, end_date: b, reason }));
      close(); route();
    }, "Absence ajoutée");
  });
}

// Regroupe des heures (dans l'ordre de HOURS) en plages continues
function runs(hours) {
  const out = [];
  let cur = [];
  HOURS.forEach((h) => {
    if (hours.includes(h)) cur.push(h);
    else if (cur.length) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
}
const rangeLabel = (r) => `${hourLabel(r[0])}–${hourLabel((r[r.length - 1] + 1) % 24)}`;

// Frise horaire : une case par heure de 10h à 02h
function timeline(values, max) {
  return `<span class="tl">${values.map((v) => {
    if (!v) return "<i></i>";
    if (v >= max) return '<i class="full"></i>';
    return `<i class="part" style="opacity:${(0.3 + 0.45 * (v / max)).toFixed(2)}"></i>`;
  }).join("")}</span>`;
}
const tlScale = () => `<span class="tl-scale"><span>10h</span><span>14h</span><span>18h</span><span>22h</span><span>02h</span></span>`;
const slotEnd = (v) => hourLabel((HOURS[v - 1] + 1) % 24); // fin d'une plage qui s'arrête avant la case v

// Éditeur d'une journée : on touche les heures où on est dispo
function openDayEditor(w, mine, label) {
  let sel = new Set(mine[w]);
  const copyTo = new Set();
  const PRESETS = [["Aprèm", [14, 15, 16, 17]], ["Soir", [18, 19, 20, 21, 22, 23]], ["Aprèm + soir", [14, 15, 16, 17, 18, 19, 20, 21, 22, 23]], ["Tard", [21, 22, 23, 0, 1]], ["Rien", []]];
  const html = `
    <div class="stack">
      <div class="de-sum" id="sum"></div>
      ${HOUR_GROUPS.map(([l, a, b]) => `<div><div class="small muted" style="margin-bottom:6px">${l}</div>
        <div class="hour-btns">${HOURS.slice(a, b).map((h) => `<button class="hb" data-h="${h}"><b>${pad(h)}h</b><small>→ ${pad((h + 1) % 24)}h</small></button>`).join("")}</div></div>`).join("")}
      <div class="chips fit" style="flex-wrap:wrap">${PRESETS.map(([l], i) => `<button class="chip" data-p="${i}">${l}</button>`).join("")}</div>
      <div class="divider" style="margin:4px 0"></div>
      <div class="small muted">Pareil pour</div>
      <div class="chips fit" style="flex-wrap:wrap">${DAYS.map((d, i) => i === w ? "" : `<button class="chip" data-copy="${i}">${d}</button>`).join("")}</div>
      <button class="btn primary block" id="save">Enregistrer</button>
    </div>`;
  openModal(`${label || cap(DAYS_LONG[w])}${label && label !== cap(DAYS_LONG[w]) ? ` · ${DAYS_LONG[w]}` : ""}`, html, (m, close) => {
    const draw = () => {
      $$("[data-h]", m).forEach((b) => b.classList.toggle("on", sel.has(+b.dataset.h)));
      const r = runs(HOURS.filter((h) => sel.has(h)));
      $("#sum", m).innerHTML = r.length ? `<span class="tiny muted">Dispo</span><b>${r.map(rangeLabel).join("  ·  ")}</b>` : `<span class="tiny muted">Dispo</span><b class="dim">Pas dispo</b>`;
    };
    draw();
    // Glisser d'une heure à l'autre coche (ou décoche) toute la plage
    let from = null, painted = false, mode = true;
    m.addEventListener("pointerdown", (e) => { from = e.target.closest?.("[data-h]"); painted = false; });
    m.addEventListener("pointermove", (e) => {
      if (!from || !e.buttons) return;
      const b = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-h]");
      if (!b || (b === from && !painted)) return;
      if (!painted) { painted = true; mode = !sel.has(+from.dataset.h); }
      const n = sel.size;
      [from, b].forEach((x) => { const h = +x.dataset.h; mode ? sel.add(h) : sel.delete(h); });
      if (sel.size !== n) { haptic(6); draw(); }
    });
    ["pointerup", "pointercancel"].forEach((t) => m.addEventListener(t, () => { from = null; }));
    $$("[data-h]", m).forEach((b) => b.onclick = () => { if (painted) { painted = false; return; } const h = +b.dataset.h; sel.has(h) ? sel.delete(h) : sel.add(h); haptic(8); draw(); });
    $$("[data-p]", m).forEach((b) => b.onclick = () => { sel = new Set(PRESETS[+b.dataset.p][1]); haptic(8); draw(); });
    $$("[data-copy]", m).forEach((b) => b.onclick = () => { const d = +b.dataset.copy; copyTo.has(d) ? copyTo.delete(d) : copyTo.add(d); b.classList.toggle("on", copyTo.has(d)); });
    $("#save", m).onclick = () => act(async () => {
      const days = [w, ...copyTo];
      ok(await sb.from("ph_availability").delete().eq("member_id", S.me.id).in("weekday", days));
      const ins = days.flatMap((d) => [...sel].map((h) => ({ member_id: S.me.id, weekday: d, hour: h })));
      if (ins.length) ok(await sb.from("ph_availability").insert(ins));
      close(); route();
    }, "Dispos enregistrées");
  });
}

// Détail équipe d'une journée : qui est là, heure par heure
function openTeamDay(d, freeAt, n, label) {
  const list = HOURS.map((h) => {
    const free = freeAt(d, h);
    const missing = titulaires().filter((m) => !free.includes(m));
    return { h, free, missing };
  }).filter((x) => x.free.length);
  const full = n ? runs(HOURS.filter((h) => freeAt(d, h).length >= n)) : [];
  openModal(label || cap(DAYS_LONG[wdIdx(d)]), `
    ${list.length ? list.map(({ h, free, missing }) => `<div class="mrow">
      <span class="mono" style="width:86px;font-weight:600">${pad(h)}h → ${pad((h + 1) % 24)}h</span>
      <div class="grow small">${free.length === n ? '<span class="badge prism">Tous là</span>' : `<span class="muted">Manque ${missing.map((m) => esc(m.display_name)).join(", ")}</span>`}</div>
      <span class="tiny muted mono">${free.length}/${n}</span></div>`).join("")
    : '<div class="muted small">Aucun titulaire dispo ce jour-là.</div>'}
    ${full.length ? `<button class="btn primary block" id="plan" style="margin-top:16px">Planifier un pracc ${rangeLabel(full[0])}</button>` : ""}`,
  (m, close) => {
    $("#plan", m)?.addEventListener("click", () => {
      const r = full[0];
      close();
      const date = new Date(d); if (r[0] === 0 || r[0] === 1) date.setDate(date.getDate() + 1);
      openEventForm(null, { date: dayKey(date), time: `${pad(r[0])}:00`, duration: Math.min(r.length, 3) * 60 });
    });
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
  const tabs = `<div class="seg main-seg" style="margin-bottom:16px">
    <button data-sub="stats" class="${sub === "stats" ? "on" : ""}">Stats</button>
    <button data-sub="routine" class="${sub === "routine" ? "on" : ""}">Routine</button>
    <button data-sub="retours" class="${sub === "retours" ? "on" : ""}">Retours</button></div>`;
  const body = document.createElement("div");
  if (sub === "stats") await renderStats(body);
  if (sub === "routine") await renderRoutine(body);
  if (sub === "retours") await renderRetours(body);
  el.innerHTML = `<div class="page-head"><h1>Progrès</h1></div>${tabs}`;
  el.appendChild(body);
  $$("[data-sub]", el).forEach((b) => b.onclick = () => { location.hash = `#/progres/${b.dataset.sub}`; });
}

// ---------- Stats ----------
// Seules les parties qui comptent : classées + Premier, ou customs (praccs, tournois)
const isRanked = (s) => /compet/i.test(s.mode || "");
const isPremier = (s) => /premier/i.test(s.mode || "");
const isCustom = (s) => /custom/i.test(s.mode || "");
const STAT_MODES = [["ranked", "Ranked", isRanked], ["premier", "Premier", isPremier], ["custom", "Custom", isCustom]];
const MODE_FR = { competitive: "Ranked", premier: "Premier", custom: "Custom" };
const modeFr = (m) => MODE_FR[(m || "").toLowerCase()] || m || "";

function summarize(list) {
  const n = list.length;
  if (!n) return null;
  const sum = (f) => list.reduce((a, s) => a + (s[f] || 0), 0);
  const wins = list.filter((s) => s.won === true).length;
  const hs = list.filter((s) => s.hs_pct != null);
  const acs = list.filter((s) => s.acs != null);
  return {
    n, wins, wr: Math.round((wins / n) * 100),
    kd: sum("deaths") ? +(sum("kills") / sum("deaths")).toFixed(2) : sum("kills"),
    acs: acs.length ? Math.round(acs.reduce((a, s) => a + s.acs, 0) / acs.length) : 0,
    hs: hs.length ? +(hs.reduce((a, s) => a + Number(s.hs_pct), 0) / hs.length).toFixed(1) : 0,
    k: (sum("kills") / n).toFixed(1), d: (sum("deaths") / n).toFixed(1), a: (sum("assists") / n).toFixed(1),
  };
}
function groupBy(list, key) {
  const m = {};
  list.forEach((s) => { const k = s[key]; if (!k) return; (m[k] ||= []).push(s); });
  return Object.entries(m).map(([k, v]) => ({ key: k, list: v, sm: summarize(v) })).sort((a, b) => b.list.length - a.list.length);
}

// ---------- Images Valorant (agents, maps) via valorant-api.com ----------
const VAPI = "https://valorant-api.com/v1";
async function gameAssets() {
  if (S.assets) return S.assets;
  try {
    const c = JSON.parse(localStorage.getItem("ph_assets") || "null");
    if (c && c.v === 5 && Date.now() - c.t < 7 * 864e5) return (S.assets = c.d);
  } catch (_) {}
  try {
    const [a, m, t] = await Promise.all([
      fetch(`${VAPI}/agents?isPlayableCharacter=true`).then((r) => r.json()),
      fetch(`${VAPI}/maps`).then((r) => r.json()),
      fetch(`${VAPI}/competitivetiers`).then((r) => r.json()).catch(() => ({ data: [] })),
    ]);
    const tiers = (t.data || []).at(-1)?.tiers || [];
    const d = {
      agents: Object.fromEntries((a.data || []).map((x) => [x.displayName.toLowerCase(), {
        name: x.displayName, icon: x.displayIcon, bust: x.bustPortrait || x.fullPortrait, role: x.role?.displayName,
        abilities: (x.abilities || []).filter((b) => b.slot !== "Passive" && b.displayIcon).map((b) => ({ slot: b.slot, name: b.displayName, icon: b.displayIcon })),
        color: x.backgroundGradientColors?.[0] ? `#${x.backgroundGradientColors[0].slice(0, 6)}` : null,
      }])),
      maps: Object.fromEntries((m.data || []).map((x) => {
        const uv = (l) => [Math.round((l.y * x.xMultiplier + x.xScalarToAdd) * 1000), Math.round((l.x * x.yMultiplier + x.yScalarToAdd) * 1000)];
        return [x.displayName.toLowerCase(), {
          banner: x.listViewIcon, splash: x.splash, minimap: x.xMultiplier ? x.displayIcon : null,
          // unités de jeu = cm → 1 m = 100 unités ; minimap ramenée à 1000 px
          ppm: x.xMultiplier ? Math.abs(x.xMultiplier) * 1e5 : null,
          callouts: x.xMultiplier ? (x.callouts || []).filter((c) => c.location).map((c) => { const [u, v] = uv(c.location); return { n: c.regionName, s: c.superRegionName, u, v }; }) : [],
        }];
      })),
      // icônes officielles des rôles (fournies avec les agents)
      roles: Object.fromEntries((a.data || []).filter((x) => x.role?.displayIcon).map((x) => [x.role.displayName, x.role.displayIcon])),
      tiers: Object.fromEntries(tiers.filter((x) => x.largeIcon).map((x) => [x.tier, { icon: x.largeIcon, color: x.color ? `#${x.color.slice(0, 6)}` : null }])),
    };
    try { localStorage.setItem("ph_assets", JSON.stringify({ v: 5, t: Date.now(), d })); } catch (_) {}
    return (S.assets = d);
  } catch (_) { return { agents: {}, maps: {}, tiers: {} }; }
}
const RANK_FR = { Iron: "Fer", Bronze: "Bronze", Silver: "Argent", Gold: "Or", Platinum: "Platine", Diamond: "Diamant", Ascendant: "Ascendant", Immortal: "Immortel", Radiant: "Radiant", Unrated: "Non classé", Unranked: "Non classé" };
const rankFr = (n) => (n ? n.replace(/^(\w+)/, (w) => RANK_FR[w] || w) : "Non classé");
function rankBadge(A, m, big = false) {
  if (!m?.rank_tier || m.rank_tier < 3) return `<span class="rank-badge none ${big ? "big" : ""}"><span class="rb-ic"></span><span><b>Non classé</b></span></span>`;
  const t = (A.tiers || {})[m.rank_tier] || {};
  return `<span class="rank-badge ${big ? "big" : ""}">${t.icon ? `<img class="rb-ic" src="${esc(t.icon)}" alt="" loading="lazy">` : '<span class="rb-ic"></span>'}
    <span><b>${esc(rankFr(m.rank_name))}</b>${m.rank_rr != null ? `<small>${m.rank_rr} RR</small>` : ""}</span></span>`;
}
const agentOf = (A, name) => A.agents[(name || "").toLowerCase()] || {};
const mapOf = (A, name) => A.maps[(name || "").toLowerCase()] || {};
const ROLE_FR = { Duelist: "Duelliste", Initiator: "Initiateur", Controller: "Contrôleur", Sentinel: "Sentinelle", Flex: "Flex", IGL: "IGL" };
// Icône d'un rôle : celle du jeu pour les 4 rôles, une icône maison pour Flex et IGL
const ROLE_SVG = {
  // Flex : deux flèches qui tournent autour d'un losange = joue tous les rôles
  Flex: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8.5 15.5 12 12 15.5 8.5 12z" fill="currentColor"/><path d="M19.5 9.5A8 8 0 0 0 6 6.2M4.5 14.5A8 8 0 0 0 18 17.8"/><path d="M6 2.8v3.4h3.4M18 21.2v-3.4h-3.4"/></svg>',
  // IGL : mégaphone = celui qui fait les calls
  IGL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l7 4.5v-13L7 10z" fill="currentColor" fill-opacity=".25"/><path d="M17.5 9a4 4 0 0 1 0 6M20 6.5a7.5 7.5 0 0 1 0 11"/><path d="M7 14l1.2 5h2.6l-.9-4"/></svg>',
};
const ROLE_GLYPH = { Duelist: "bolt", Initiator: "radar", Controller: "cloud", Sentinel: "shield" };
const roleIcon = (A, role, cls = "") => {
  if (!role) return "";
  if (ROLE_SVG[role]) return `<span class="role-ic svg ${cls}" title="${esc(ROLE_FR[role] || role)}">${ROLE_SVG[role]}</span>`;
  const u = A?.roles?.[role];
  return u ? `<img class="role-ic ${cls}" src="${esc(u)}" alt="" title="${esc(ROLE_FR[role] || role)}" loading="lazy">` : "";
};
function agentIcon(A, name, cls = "") {
  const a = agentOf(A, name);
  return a.icon ? `<img class="agent-ic ${cls}" src="${esc(a.icon)}" alt="${esc(name)}" loading="lazy">` : `<span class="agent-ic ${cls} ph">${esc((name || "?").slice(0, 2))}</span>`;
}
const mapBg = (A, name) => { const m = mapOf(A, name); return m.banner ? `style="--bg:url('${esc(m.banner)}')"` : ""; };
// Grande image de la map, redimensionnée et compressée (wsrv.nl) ; si le service ne répond pas, la bannière d'origine prend le relais
const hdUrl = (url, w) => `https://wsrv.nl/?url=${encodeURIComponent(url.replace(/^https?:\/\//, ""))}&w=${w}&output=webp&q=80`;
const mapBgHD = (A, name, w = 800) => { const m = mapOf(A, name); if (!m.splash) return mapBg(A, name); return `style="--bg:url('${esc(hdUrl(m.splash, w))}') center / cover, url('${esc(m.banner || "")}')"`; };

function acsChart(list, A) {
  const pts = list.filter((s) => s.acs != null).slice().reverse();
  if (pts.length < 2) return '<div class="muted small">Pas assez de parties pour une évolution.</div>';
  const max = Math.max(...pts.map((p) => p.acs));
  const avg = Math.round(pts.reduce((a, p) => a + p.acs, 0) / pts.length);
  const best = pts.reduce((a, p) => (p.acs > a.acs ? p : a), pts[0]);
  const k = Math.min(5, Math.floor(pts.length / 2));
  const recent = pts.slice(-k), before = pts.slice(0, -k);
  const mean = (a) => a.reduce((x, p) => x + p.acs, 0) / a.length;
  const trend = before.length ? Math.round(((mean(recent) - mean(before)) / mean(before)) * 100) : 0;
  return `<div class="trend-row">
      <div><span class="tiny muted">Moyenne</span><b>${avg}</b></div>
      <div><span class="tiny muted">Meilleure</span><b>${best.acs}</b><small>${esc(best.agent || "")}${best.map ? ` · ${esc(best.map)}` : ""}</small></div>
      <div><span class="tiny muted">${k} dernières</span><b class="${trend > 0 ? "up" : trend < 0 ? "down" : ""}">${trend > 0 ? "↗ +" : trend < 0 ? "↘ " : "→ "}${trend}%</b></div>
    </div>
    <div class="bars">
      <div class="bavg" style="bottom:${(avg / max) * 100}%"><span>moy. ${avg}</span></div>
      ${pts.map((p) => `<button class="barcol" data-match="${esc(p.match_id)}" aria-label="${p.acs} ACS">
        <span class="bval">${p.acs}</span>
        <span class="bfill ${p.won ? "w" : p.won === false ? "l" : ""}" style="height:${Math.max(4, (p.acs / max) * 100)}%"></span>
      </button>`).join("")}
    </div>
    `;
}
function openMatchSheet(s, A) {
  const a = agentOf(A, s.agent), m = mapOf(A, s.map);
  const kd = s.deaths ? (s.kills / s.deaths).toFixed(2) : s.kills;
  openModal(s.map || "Partie", `
    <div class="match-sheet ${s.won ? "w" : s.won === false ? "l" : ""}" ${m.splash || m.banner ? `style="--bg:url('${esc(m.splash || m.banner)}')"` : ""}>
      <div class="ms-top">${agentIcon(A, s.agent, "lg")}<div><b>${esc(s.agent || "?")}</b><div class="tiny muted role-line">${a.role ? `${roleIcon(A, a.role)}${ROLE_FR[a.role] || a.role}` : ""}</div></div></div>
      <div class="ms-score"><b>${s.rounds_won ?? "?"}–${s.rounds_lost ?? "?"}</b><span>${s.won ? "Victoire" : s.won === false ? "Défaite" : ""}</span></div>
    </div>
    <div class="stat-grid" style="margin-top:12px">
      <div class="stat"><b>${s.kills}/${s.deaths}/${s.assists}</b><span>K/D/A</span></div>
      <div class="stat"><b>${s.acs ?? "—"}</b><span>ACS</span></div>
      <div class="stat"><b>${kd}</b><span>K/D</span></div>
      <div class="stat"><b>${s.hs_pct ?? "—"}%</b><span>HS</span></div>
    </div>
    <div class="tiny muted" style="margin-top:14px;text-align:center">${modeFr(s.mode)} · ${new Date(s.played_at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</div>`);
}

async function renderStats(el) {
  const [all, secrets, teamGames, A] = await Promise.all([
    sb.from("ph_stats").select("*").order("played_at", { ascending: false }).limit(1500).then(ok),
    sb.rpc("ph_secret_status").then(ok).catch(() => []),
    sb.from("ph_events").select("map,score_us,score_them,type").not("score_us", "is", null).not("map", "is", null).then(ok).catch(() => []),
    gameAssets(),
  ]);
  const keySet = (secrets || []).find((s) => s.name === "henrik_api_key")?.is_set;
  if (!STAT_MODES.some(([k]) => k === S.statsMode)) S.statsMode = "ranked";
  const modeTest = STAT_MODES.find(([k]) => k === S.statsMode)[2];
  const pool = (all || []).filter(modeTest);
  const modeCount = Object.fromEntries(STAT_MODES.map(([k, , f]) => [k, (all || []).filter((x) => x.member_id === (member(S.statsMember) ? S.statsMember : S.me.id) && f(x)).length]));
  const players = S.members.filter((m) => m.status !== "staff");
  if (!S.statsMember || !member(S.statsMember)) S.statsMember = S.me.id;
  const sel = member(S.statsMember);
  if (S.statsFilterFor !== sel.id) { S.statsFilter = {}; S.statsFilterFor = sel.id; }
  const F = S.statsFilter || (S.statsFilter = {});
  const base = pool.filter((s) => s.member_id === sel.id).slice(0, 20);
  const mine = base.filter((s) => (!F.agent || s.agent === F.agent) && (!F.map || s.map === F.map));
  const sm = summarize(mine);
  const agents = groupBy(base.filter((s) => !F.map || s.map === F.map), "agent");
  const maps = groupBy(base.filter((s) => !F.agent || s.agent === F.agent), "map");
  const main = F.agent || agents[0]?.key;
  const mainA = agentOf(A, main);
  const team = players.filter((m) => m.riot_name).map((m) => {
    const list = pool.filter((x) => x.member_id === m.id).slice(0, 20);
    return { m, s: summarize(list), main: groupBy(list, "agent")[0]?.key };
  }).sort((a, b) => ((b.m.rank_elo ?? -1) - (a.m.rank_elo ?? -1)) || ((b.s?.acs ?? 0) - (a.s?.acs ?? 0)));
  const teamMaps = Object.values((teamGames || []).filter((g) => g.score_them != null).reduce((acc, g) => {
    acc[g.map] ??= { map: g.map, n: 0, w: 0 };
    acc[g.map].n++; if (g.score_us > g.score_them) acc[g.map].w++;
    return acc;
  }, {})).sort((a, b) => b.n - a.n);

  const STAT_IC = { ACS: "crosshair", "K/D": "swords", HS: "target", Victoires: "trophy" };
  const statTile = (label, valueHTML, hint) => `<div class="stat">${STAT_IC[label] ? `<span class="stat-ic">${icon(STAT_IC[label])}</span>` : ""}${valueHTML}<span>${label}</span><small>${hint}</small></div>`;

  const SEC = "stats";
  const statSecs = secTabs(SEC, [...(sel.riot_name && sm ? [["evo", "Évolution"], ["agents", "Agents"], ["maps", "Maps"], ["parties", "Parties"]] : []), ["equipe", "Équipe"]]);
  el.innerHTML = `<div class="stack">
    ${!keySet ? `<div class="notice warn">${icon("info")}<div><b>Clé HenrikDev manquante</b></div></div>` : ""}
    <div class="chips players">${players.map((m) => `<button class="chip ${m.id === sel.id ? "on" : ""}" data-m="${m.id}">${avatar(m, "xs")}${esc(m.display_name)}</button>`).join("")}</div>
    <div class="row between">
      <div class="seg">${STAT_MODES.map(([k, l]) => `<button data-mode="${k}" class="${S.statsMode === k ? "on" : ""}">${l}${modeCount[k] ? ` <i class="seg-n">${modeCount[k]}</i>` : ""}</button>`).join("")}</div>
      <button class="btn icon" id="sync" title="Mettre à jour">${icon("refresh")}</button>
    </div>

    ${F.agent || F.map ? `<div class="chips">${F.agent ? `<button class="chip on" data-clear="agent">${agentIcon(A, F.agent, "xs")}${esc(F.agent)} ${icon("x", "xs")}</button>` : ""}${F.map ? `<button class="chip on" data-clear="map">${esc(F.map)} ${icon("x", "xs")}</button>` : ""}<span class="tiny muted" style="align-self:center">${mine.length} partie${mine.length > 1 ? "s" : ""}</span></div>` : ""}
    ${!sel.riot_name ? `<div class="card empty"><b>Pas de Riot ID</b>${sel.id === S.me.id ? 'Ajoute ton Riot ID dans <a href="#/equipe" style="text-decoration:underline">Équipe → Mon profil</a>.' : `${esc(sel.display_name)} n'a pas encore mis son Riot ID.`}</div>`
    : !sm ? `<div class="card empty"><b>Aucune partie ${STAT_MODES.find(([k]) => k === S.statsMode)[1]}</b></div>`
    : `
    <div class="card player-hero" ${mainA.color ? `style="--agent:${esc(mainA.color)}"` : ""}>
      ${mainA.bust ? `<img class="hero-agent" src="${esc(mainA.bust)}" alt="" decoding="async" fetchpriority="high">` : ""}
      <div class="ph-info">
        <div class="tiny muted">${esc(sel.riot_name)}#${esc(sel.riot_tag)}</div>
        <h2 class="hero-title">${esc(sel.display_name)}</h2>
        <div style="margin:8px 0 6px">${rankBadge(A, sel, true)}</div>
        ${main ? `<div class="small muted role-line">Main ${esc(main)}${mainA.role ? ` · ${roleIcon(A, mainA.role)}${ROLE_FR[mainA.role] || mainA.role}` : ""}${sel.rank_peak ? ` · Pic ${esc(rankFr(sel.rank_peak))}` : ""}</div>` : ""}
        <div class="form-strip">${mine.slice(0, 10).map((s) => `<i class="${s.won ? "w" : s.won === false ? "l" : ""}"></i>`).join("")}</div>
      </div>
      <div class="stat-grid">
        ${statTile("ACS", counter(sm.acs), "")}
        ${statTile("K/D", counter(sm.kd, 2), "")}
        ${statTile("HS", counter(sm.hs, 1, "%"), "")}
        ${statTile("Victoires", counter(sm.wr, 0, "%"), `${sm.wins}/${sm.n}`)}
      </div>
    </div>

    ${statSecs}
    <div class="card" ${secAttr(SEC, "evo")}><div class="card-title"><h2>Évolution de l'ACS</h2></div>${acsChart(mine, A)}</div>

    <div class="card" ${secAttr(SEC, "agents")}><div class="card-title"><h2>Agents</h2></div>
      <div class="agent-grid">${agents.slice(0, 6).map((g) => `<button class="agent-card ${F.agent === g.key ? "on" : ""}" data-fagent="${esc(g.key)}">
        ${agentIcon(A, g.key, "lg")}
        <div class="grow"><b>${esc(g.key)}</b><div class="tiny muted">${g.list.length} partie${g.list.length > 1 ? "s" : ""} · ${g.sm.wr}% V</div></div>
        <div class="ac-stats"><span><b>${g.sm.acs}</b> ACS</span><span><b>${g.sm.kd}</b> K/D</span></div></button>`).join("")}</div>
    </div>

    <div class="card" ${secAttr(SEC, "maps")}><div class="card-title"><h2>Maps</h2></div>
      <div class="map-grid">${maps.slice(0, 6).map((g) => `<button class="map-card ${F.map === g.key ? "on" : ""}" data-fmap="${esc(g.key)}" ${mapBgHD(A, g.key, 480)}>
        <div class="mc-name">${esc(g.key)}</div>
        <div class="mc-rec"><b>${g.sm.wins}V ${g.list.length - g.sm.wins}D</b><span>${g.sm.wr}%</span></div>
        <div class="mc-bar"><div style="width:${g.sm.wr}%"></div></div></button>`).join("")}</div>
    </div>

    <div class="card" ${secAttr(SEC, "parties")}><h2>Dernières parties</h2>
      <div class="matches">${mine.slice(0, 10).map((s) => `<button class="match ${s.won ? "w" : s.won === false ? "l" : ""}" data-match="${esc(s.match_id)}" ${mapBgHD(A, s.map, 480)}>
        ${agentIcon(A, s.agent)}
        <div class="m-main"><b>${esc(s.map || "—")}</b><span class="tiny muted">${modeFr(s.mode)} · ${new Date(s.played_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span></div>
        <div class="m-score"><b>${s.rounds_won ?? "?"}–${s.rounds_lost ?? "?"}</b><span>${s.won ? "Victoire" : s.won === false ? "Défaite" : ""}</span></div>
        <div class="m-stats"><span><b>${s.kills}/${s.deaths}/${s.assists}</b>K/D/A</span><span><b>${s.acs ?? "—"}</b>ACS</span><span class="desk-inline"><b>${s.hs_pct ?? "—"}%</b>HS</span></div>
      </button>`).join("")}</div>
    </div>`}

    ${sel.riot_name && sm ? "" : statSecs}
    ${team.length ? `<div class="card" ${secAttr(SEC, "equipe")}><div class="card-title"><h2>Classement de l'équipe</h2></div>
      ${team.map((t, i) => `<button class="rank-row ${t.m.id === sel.id ? "on" : ""}" data-m="${t.m.id}">
        <span class="rank">${i + 1}</span>
        ${t.main ? agentIcon(A, t.main) : avatar(t.m, "sm")}
        <div class="grow" style="text-align:left;min-width:0"><b class="ellipsis" style="display:block">${esc(t.m.display_name)}</b>${rankBadge(A, t.m)}</div>
        ${t.s ? `<div class="rank-stats"><span><b>${t.s.acs}</b>ACS</span><span><b>${t.s.kd}</b>K/D</span><span class="desk-inline"><b>${t.s.wr}%</b>V</span></div>` : '<span class="tiny dim">pas de parties</span>'}</button>`).join("")}
    </div>` : ""}

    ${teamMaps.length ? `<div class="card" ${secAttr(SEC, "equipe")}><div class="card-title"><h2>Maps de l'équipe</h2></div>
      <div class="map-grid">${teamMaps.map((p) => `<div class="map-card" ${mapBgHD(A, p.map, 480)}>
        <div class="mc-name">${esc(p.map)}</div>
        <div class="mc-rec"><b>${p.w}V ${p.n - p.w}D</b><span>${Math.round((p.w / p.n) * 100)}%</span></div>
        <div class="mc-bar"><div style="width:${Math.round((p.w / p.n) * 100)}%"></div></div></div>`).join("")}</div></div>` : ""}
  </div>`;

  bindSecs(el);
  $$("[data-m]", el).forEach((b) => b.onclick = () => { haptic(8); S.statsMember = b.dataset.m; route(); });
  $$("[data-fagent]", el).forEach((b) => b.onclick = () => { haptic(8); F.agent = F.agent === b.dataset.fagent ? null : b.dataset.fagent; route(); });
  $$("[data-fmap]", el).forEach((b) => b.onclick = () => { haptic(8); F.map = F.map === b.dataset.fmap ? null : b.dataset.fmap; route(); });
  $$("[data-clear]", el).forEach((b) => b.onclick = () => { F[b.dataset.clear] = null; route(); });
  $$("[data-match]", el).forEach((b) => b.onclick = () => { const m = base.find((x) => x.match_id === b.dataset.match); if (m) openMatchSheet(m, A); });
  setTimeout(() => animateCounters(el), 30);
  $$("[data-mode]", el).forEach((b) => b.onclick = () => { S.statsMode = b.dataset.mode; route(); });
  $("#sync", el).onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true; b.classList.add("spin");
    await act(async () => {
      toast(`Récupération des parties de ${sel.display_name}…`);
      const { data, error } = await sb.functions.invoke("hub-api", { body: { action: "sync-stats", member: sel.id } });
      if (error) { let msg = error.message; try { msg = (await error.context.json()).error || msg; } catch (_) {} throw new Error(msg); }
      const errs = Object.entries(data.result || {}).filter(([, v]) => typeof v === "string");
      if (errs.length) toast(`${member(errs[0][0])?.display_name || "Un joueur"} : ${errs[0][1]}`, true);
      else toast("Stats à jour");
    });
    route();
  };
}

// ============================================================
//  COMPOS
// ============================================================
const ROLE_KEYS = ["Duelist", "Initiator", "Controller", "Sentinel"];
const ROLE_SHORT = { Duelist: "Duel", Initiator: "Init", Controller: "Contrôle", Sentinel: "Senti" };
const ROLE_COLOR = { Duelist: "#f08a6c", Initiator: "#8fd6b0", Controller: "#a99cf0", Sentinel: "#e8c97a", Flex: "#7fd3e8", IGL: "#f0b35a" };
const roleTag = (A, name) => { const r = agentOf(A, name).role; return r ? `<span class="role-tag" style="--rc:${ROLE_COLOR[r]}">${roleIcon(A, r)}${ROLE_SHORT[r]}</span>` : ""; };

async function loadCompData() {
  const [comps, stats, A] = await Promise.all([
    sb.from("ph_comps").select("*").order("updated_at", { ascending: false }).then(ok),
    sb.from("ph_agent_pool").select("member_id,agent,map,n,w,acs_sum").then(ok).catch(() => []),
    gameAssets(),
  ]);
  return { comps: comps || [], stats: stats || [], A };
}
const allAgents = (A) => Object.values(A.agents || {}).filter((a) => a.name)
  .sort((a, b) => (ROLE_KEYS.indexOf(a.role) - ROLE_KEYS.indexOf(b.role)) || a.name.localeCompare(b.name));
const compPlayers = () => S.members.filter((m) => m.status !== "staff")
  .sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9));

// Pool d'un joueur : par agent, parties / victoires / ACS, au total et sur la map
function agentPool(stats, memberId, map) {
  const out = {};
  // lignes déjà agrégées par la base (ph_agent_pool) : joueur × agent × map
  stats.forEach((s) => {
    if (s.member_id !== memberId || !s.agent) return;
    const o = (out[s.agent] ||= { agent: s.agent, n: 0, w: 0, acs: 0, nm: 0, wm: 0 });
    o.n += s.n; o.w += s.w; o.acs += s.acs_sum || 0;
    if (map && s.map === map) { o.nm += s.n; o.wm += s.w; }
  });
  return Object.values(out).map((o) => {
    o.acs = Math.round(o.acs / o.n);
    o.wr = Math.round((o.w / o.n) * 100);
    o.wrm = o.nm ? Math.round((o.wm / o.nm) * 100) : null;
    o.score = Math.log2(1 + o.n + 2 * o.nm) * (0.5 + (o.w + o.wm + 2.5) / (o.n + o.nm + 5));
    return o;
  }).sort((a, b) => b.score - a.score);
}
const poolLine = (o) => (o ? (o.nm ? `${o.nm}p ici · ${o.wrm}%` : `${o.n}p · ${o.wr}%`) : "");

// Remplit les cases vides : meilleur couple joueur/agent d'abord, sans doublon
function autoFill(slots, stats, map) {
  const used = new Set(slots.map((x) => x.agent).filter(Boolean));
  const taken = new Set(slots.map((x) => x.member).filter(Boolean));
  const free = compPlayers().filter((m) => !taken.has(m.id) && stats.some((s) => s.member_id === m.id))
    .concat(compPlayers().filter((m) => !taken.has(m.id) && !stats.some((s) => s.member_id === m.id)));
  slots.forEach((x) => { if (!x.member && free.length) x.member = free.shift().id; });
  const pairs = [];
  slots.forEach((x, i) => { if (!x.agent && x.member) agentPool(stats, x.member, map).forEach((o) => pairs.push({ i, agent: o.agent, score: o.score })); });
  pairs.sort((a, b) => b.score - a.score);
  const done = new Set();
  pairs.forEach((p) => { if (done.has(p.i) || used.has(p.agent)) return; slots[p.i].agent = p.agent; used.add(p.agent); done.add(p.i); });
  return done.size;
}

// Affichage compact (liste, événement)
function compMiniHTML(c, A) {
  const slots = [...(c.slots || [])]; while (slots.length < 5) slots.push({});
  return `<div class="comp-mini">${slots.map((x) => {
    const m = x.member ? member(x.member) : null, a = agentOf(A, x.agent);
    return `<div class="cm ${x.agent ? "" : "empty"}" ${a.color ? `style="--agent:${esc(a.color)}"` : ""}>
      <div class="cm-pic">${x.agent ? `<img src="${esc(a.icon || "")}" alt="" loading="lazy">` : ""}</div>
      <b class="ellipsis">${esc(x.agent || "—")}</b>
      <span class="cm-player ellipsis">${m ? esc(m.display_name) : ""}</span></div>`;
  }).join("")}</div>`;
}

// Choix de map : grille d'images
function openMapSheet(current, counts, onPick, withAll = false, noneLabel = null) {
  return getAssetsThen((A) => openModal("Map", `<div class="map-sheet">
    ${withAll ? `<button class="ms-tile all ${!current ? "on" : ""}" data-pick=""><b>Toutes</b>${counts ? `<i>${Object.values(counts).reduce((a, b) => a + b, 0)}</i>` : ""}</button>` : ""}
    ${noneLabel ? `<button class="ms-tile all ${!current ? "on" : ""}" data-pick=""><b>${noneLabel}</b></button>` : ""}
    ${MAPS.map((m) => `<button class="ms-tile ${current === m ? "on" : ""}" data-pick="${m}" ${mapBgHD(A, m, 480)}><b>${m}</b>${counts?.[m] ? `<i>${counts[m]}</i>` : ""}</button>`).join("")}
  </div>`, (box, close) => {
    $$("[data-pick]", box).forEach((b) => b.onclick = () => { haptic(10); close(); onPick(b.dataset.pick || null); });
  }));
}
async function getAssetsThen(fn) { fn(await gameAssets()); }

// ---------- Éditeur ----------
async function pageCompoEdit(el, id, preMap) {
  const { comps, stats, A } = await loadCompData();
  const c = id === "new" ? null : comps.find((x) => x.id === id);
  if (id !== "new" && !c) { el.innerHTML = `<a class="btn ghost sm" href="#/strats">${icon("back")} Strats</a><div class="card empty" style="margin-top:12px"><b>Compo introuvable</b></div>`; return; }
  const key = c ? c.id : `new:${preMap || ""}`;
  // Brouillon gardé en mémoire : un rafraîchissement ne perd rien
  if (!S.compDraft || S.compDraft.key !== key || (!S.compDraft.dirty && c && S.compDraft.stamp !== c.updated_at)) {
    const slots = (c?.slots || []).map((x) => ({ agent: x.agent || null, member: x.member || null }));
    while (slots.length < 5) slots.push({ agent: null, member: null });
    S.compDraft = { key, id: c?.id || null, stamp: c?.updated_at, dirty: false, status: c ? "saved" : "new",
      map: c ? (c.map || null) : (MAPS.includes(preMap) ? preMap : null),
      name: c?.name || "", notes: c?.notes || "", tags: [...(c?.tags || [])], slots, active: 0, role: null, q: "", undo: [], redo: [] };
  }
  const D = S.compDraft;
  const snap = () => JSON.stringify({ map: D.map, name: D.name, notes: D.notes, slots: D.slots, tags: D.tags });
  const restore = (j) => { const o = JSON.parse(j); D.map = o.map; D.name = o.name; D.notes = o.notes; D.slots = o.slots; D.tags = o.tags || []; };
  // Chaque changement : historique (annuler) + sauvegarde auto
  const change = (fn, rerender = true) => { D.undo.push(snap()); if (D.undo.length > 60) D.undo.shift(); D.redo = []; fn(); save(); if (rerender) paint(); };
  let timer = null;
  const save = () => { D.dirty = true; D.status = "saving"; setStatus(); clearTimeout(timer); timer = setTimeout(flush, 700); };
  const flush = async () => {
    clearTimeout(timer); timer = null;
    if (!D.dirty) return;
    const row = { map: D.map, name: D.name.trim() || null, notes: D.notes.trim() || null, tags: D.tags, slots: D.slots.map((x) => ({ agent: x.agent || null, member: x.member || null })) };
    D.dirty = false; S.quietUntil = Date.now() + 2500;
    try {
      if (D.id) { const r = ok(await sb.from("ph_comps").update(row).eq("id", D.id).select("updated_at").single()); D.stamp = r.updated_at; }
      else {
        const r = ok(await sb.from("ph_comps").insert(row).select("id,updated_at").single());
        D.id = r.id; D.key = r.id; D.stamp = r.updated_at;
        if (location.hash.startsWith("#/compo/new")) { history.replaceState(null, "", `#/compo/${r.id}`); S.lastHash = `#/compo/${r.id}`; }
      }
      D.status = D.dirty ? "saving" : "saved";
    } catch (err) { D.dirty = true; D.status = "error"; toast(friendlyError(err), true); }
    setStatus();
  };
  S.editFlush = flush;
  const setStatus = () => {
    const s = $("#cstatus", el); if (!s) return;
    s.className = `save-dot ${D.status}`;
    s.title = { saving: "Enregistrement…", saved: "Enregistré", error: "Erreur", new: "" }[D.status] || "";
    s.innerHTML = D.status === "saved" ? icon("check") : D.status === "error" ? icon("x") : "";
  };

  const players = compPlayers();
  const agents = allAgents(A);

  const slotHTML = (x, i) => {
    const a = agentOf(A, x.agent), m = x.member ? member(x.member) : null;
    const pool = m ? agentPool(stats, m.id, D.map) : [];
    const o = x.agent && pool.find((p) => p.agent === x.agent);
    return `<div class="slot ${D.active === i ? "on" : ""}" data-slot="${i}" ${a.color ? `style="--agent:${esc(a.color)}"` : ""}>
      <div class="slot-agent" data-drag-slot="${i}">
        ${x.agent ? `${a.bust || a.icon ? `<img src="${esc(a.icon)}" alt="" draggable="false">` : ""}<button class="slot-x" data-rm="${i}" aria-label="Retirer">${icon("x")}</button>` : `<span class="slot-empty">${i + 1}</span>`}
      </div>
      <b class="ellipsis">${esc(x.agent || "—")}</b>${x.agent ? roleTag(A, x.agent) : ""}
      <button class="slot-player ${m ? "" : "none"}" data-player="${i}">${m ? `${avatar(m, "xs")}<span class="ellipsis">${esc(m.display_name)}</span>` : `<span>Joueur</span>`}</button>
      <span class="slot-stat">${o ? poolLine(o) : m && x.agent && pool.length ? "jamais joué" : ""}</span>
    </div>`;
  };

  const paletteHTML = () => {
    const cur = D.slots[D.active];
    const pool = cur.member ? agentPool(stats, cur.member, D.map) : [];
    const by = Object.fromEntries(pool.map((o) => [o.agent, o]));
    const where = Object.fromEntries(D.slots.map((x, i) => [x.agent, i]).filter(([a]) => a));
    const q = D.q.trim().toLowerCase();
    let list = agents.filter((a) => (!D.role || a.role === D.role) && (!q || a.name.toLowerCase().includes(q)));
    if (pool.length) list = [...list].sort((a, b) => (by[b.name]?.score || 0) - (by[a.name]?.score || 0));
    return list.map((a) => {
      const o = by[a.name], w = where[a.name];
      return `<button class="ap ${o ? "played" : ""} ${w != null ? (w === D.active ? "on" : "used") : ""}" data-ag="${esc(a.name)}" style="${a.color ? `--agent:${esc(a.color)};` : ""}--rc:${ROLE_COLOR[a.role] || "transparent"}" title="${esc(a.name)}">
        <img src="${esc(a.icon)}" alt="" draggable="false" loading="lazy">
        <span class="ellipsis">${esc(a.name)}</span>
        ${w != null && w !== D.active ? `<i class="ap-at">${w + 1}</i>` : ""}
        ${o ? `<small>${o.nm ? `${o.nm}p·${o.wrm}%` : `${o.n}p·${o.wr}%`}</small>` : ""}</button>`;
    }).join("") || '<div class="muted small" style="grid-column:1/-1;padding:12px 0">Aucun agent</div>';
  };

  const paint = () => {
    const cur = D.slots[D.active], who = cur.member ? member(cur.member) : null;
    el.innerHTML = `
      <div class="ce-bar">
        <a class="btn icon ghost" href="#/compos" aria-label="Compos">${icon("back")}</a>
        <button class="map-chip ${D.map ? "" : "nomap"}" id="cmap" ${mapBgHD(A, D.map, 480)}><b>${D.map || "Sans map"}</b>${icon("chevron")}</button>
        <span class="grow"></span>
        <span id="cstatus" class="save-dot"></span>
        <button class="btn icon ghost" id="undo" ${D.undo.length ? "" : "disabled"} title="Annuler (Ctrl+Z)">${icon("undo")}</button>
        <button class="btn icon ghost" id="redo" ${D.redo.length ? "" : "disabled"} title="Rétablir (Ctrl+Y)">${icon("redo")}</button>
        ${D.id ? `<button class="btn icon ghost" id="more" title="Plus">${icon("dots")}</button>` : ""}
      </div>
      <input class="ce-name" id="cname" maxlength="60" value="${esc(D.name)}" placeholder="Nom de la compo">

      <div class="slots" id="slots">${D.slots.map(slotHTML).join("")}</div>
      <div class="ce-tools">
        <button class="btn sm" id="auto">${icon("wand")} Remplir avec les stats</button>
        <button class="btn sm ghost" id="clear">${icon("trash")} Tout vider</button>
      </div>

      <div class="card tags-card"><div class="card-title"><h2>Étiquettes</h2><button class="btn sm" id="ctags">${icon(D.tags.length ? "edit" : "plus")} ${D.tags.length ? "Modifier" : "Ajouter"}</button></div>
        ${D.tags.length ? `<div class="style-tags">${D.tags.map((t) => tagChip(t)).join("")}</div>` : `<div class="small muted">Agressive, Retake, Anti-éco… c'est vous qui décidez.</div>`}</div>
      <div class="card palette">
        <div class="pal-head">
          <div class="pal-for">${who ? `${avatar(who, "xs")}<span class="ellipsis">${esc(who.display_name)}</span>` : `<span class="muted">Case ${D.active + 1}</span>`}</div>
          <label class="pal-search">${icon("search")}<input id="q" value="${esc(D.q)}" placeholder="Agent" autocomplete="off"></label>
        </div>
        <div class="seg sm pal-roles"><button data-role="" class="${!D.role ? "on" : ""}">Tous</button>${ROLE_KEYS.map((r) => `<button data-role="${r}" class="${D.role === r ? "on" : ""}" style="--rc:${ROLE_COLOR[r]}">${roleIcon(A, r, "tint")}${ROLE_SHORT[r]}</button>`).join("")}</div>
        <div class="agent-pick" id="pal">${paletteHTML()}</div>
      </div>

      <div class="card"><label class="field">Notes<textarea class="input" id="cnotes" maxlength="2000" placeholder="Rôles, plan, qui call…">${esc(D.notes)}</textarea></label></div>`;
    setStatus();
    bind();
  };

  const place = (agent, at = D.active) => change(() => {
    const from = D.slots.findIndex((x) => x.agent === agent);
    if (from === at) return;
    if (from >= 0) D.slots[from].agent = D.slots[at].agent; // échange
    D.slots[at].agent = agent;
    if (from < 0) { const next = D.slots.findIndex((x, i) => i > at && !x.agent); if (next >= 0) D.active = next; }
  });
  const removeAgent = (i) => change(() => { D.slots[i].agent = null; D.active = i; });
  const moveSlotAgent = (from, to) => change(() => { const t = D.slots[to].agent; D.slots[to].agent = D.slots[from].agent; D.slots[from].agent = t; D.active = to; });

  const openPlayerSheet = (i) => {
    const x = D.slots[i];
    openModal(`Joueur · case ${i + 1}`, `<div class="pp-list">
      ${players.map((m) => {
        const pool = agentPool(stats, m.id, D.map), at = D.slots.findIndex((s) => s.member === m.id);
        const o = x.agent && pool.find((p) => p.agent === x.agent);
        return `<button class="pp ${x.member === m.id ? "on" : ""}" data-pp="${m.id}">${avatar(m, "sm")}
          <span class="grow" style="min-width:0"><b class="ellipsis" style="display:block">${esc(m.display_name)}${at >= 0 && at !== i ? ` <span class="tiny dim">· case ${at + 1}</span>` : ""}</b>
          <span class="tiny muted">${x.agent ? (o ? `${esc(x.agent)} ${poolLine(o)}` : pool.length ? `jamais ${esc(x.agent)}` : "pas de stats") : pool.length ? "" : "pas de stats"}</span></span>
          <span class="pp-agents">${pool.slice(0, 3).map((p) => agentIcon(A, p.agent, "xs")).join("")}</span></button>`;
      }).join("")}
      ${x.member ? `<button class="pp" data-pp="">${icon("x")}<span class="grow muted">Retirer le joueur</span></button>` : ""}
    </div>`, (box, close) => {
      $$("[data-pp]", box).forEach((b) => b.onclick = () => {
        haptic(10); close();
        change(() => {
          const mid = b.dataset.pp || null;
          const other = D.slots.findIndex((s, j) => mid && s.member === mid && j !== i);
          if (other >= 0) D.slots[other].member = x.member; // échange
          x.member = mid; D.active = i;
        });
      });
    });
  };

  function bind() {
    $("#cmap", el).onclick = () => openMapSheet(D.map, null, (m) => { if (m !== D.map) change(() => { D.map = m || null; }); }, false, "Sans map");
    $("#cname", el).oninput = (ev) => { if (!D.typing) { D.undo.push(snap()); D.redo = []; D.typing = true; } D.name = ev.target.value; save(); };
    $("#cname", el).onblur = () => { D.typing = false; };
    $("#cnotes", el).oninput = (ev) => { if (!D.typing) { D.undo.push(snap()); D.redo = []; D.typing = true; } D.notes = ev.target.value; save(); };
    $("#cnotes", el).onblur = () => { D.typing = false; };
    $("#q", el).oninput = (ev) => { D.q = ev.target.value; $("#pal", el).innerHTML = paletteHTML(); };
    $$("[data-role]", el).forEach((b) => b.onclick = () => { D.role = b.dataset.role || null; $$("[data-role]", el).forEach((x) => x.classList.toggle("on", x === b)); $("#pal", el).innerHTML = paletteHTML(); });
    $("#undo", el).onclick = undo; $("#redo", el).onclick = redo;
    $("#auto", el).onclick = () => {
      let n = 0;
      change(() => { n = autoFill(D.slots, stats, D.map); });
      haptic(14); toast(n ? `${n} agent${n > 1 ? "s" : ""} placé${n > 1 ? "s" : ""}` : "Pas assez de parties", !n);
    };
    $("#ctags", el).onclick = () => openTagPicker(D.tags, [...new Set(comps.flatMap((x) => x.tags || []))], (tags) => change(() => { D.tags = tags; }));
    $("#clear", el).onclick = () => change(() => { D.slots.forEach((x) => { x.agent = null; x.member = null; }); D.active = 0; });
    $("#more", el)?.addEventListener("click", async () => {
      const pages = await sb.from("ph_playbook").select("id,title").contains("refs", [{ kind: "compo", id: D.id }]).then(ok).catch(() => []);
      openModal(D.name || D.map || "Compo", `<div class="pp-list">
        <button class="pp" id="mcmp">${icon("columns")}<span class="grow">Comparer avec…</span></button>
        <button class="pp" id="mpb">${icon("book")}<span class="grow">Ajouter au playbook</span></button>
        <button class="pp" id="mdup">${icon("copy")}<span class="grow">Dupliquer</span></button>
        <button class="pp danger" id="mdel">${icon("trash")}<span class="grow">Supprimer</span></button></div>
        ${pages.length ? `<div class="pn-label">Dans le playbook</div>${pages.map((p) => `<a class="pb-backlink" href="#/playbook/${p.id}">${icon("book")}<span class="ellipsis">${esc(p.title || "Sans titre")}</span></a>`).join("")}` : ""}`, (box, close) => {
      $$(".pb-backlink", box).forEach((x) => x.addEventListener("click", close));
      $("#mpb", box).onclick = async () => { close(); await flush(); addToPlaybook("compo", D.id, D.name || `Compo ${D.map || "sans map"}`); };
      $("#mcmp", box).onclick = async () => { close(); await flush(); openComparePicker([D.id]); };
      $("#mdup", box).onclick = () => act(async () => {
        await flush();
        const n = ok(await sb.from("ph_comps").insert({ map: D.map, name: `${D.name || D.map || "Compo"} (copie)`.slice(0, 60), notes: D.notes || null, tags: D.tags, slots: D.slots }).select("id").single());
        close(); S.compDraft = null; location.hash = `#/compo/${n.id}`;
      }, "Compo dupliquée");
      $("#mdel", box).onclick = () => { close(); confirmModal("Supprimer cette compo ?", D.name || D.map || "", "Supprimer", async () => {
        clearTimeout(timer); D.dirty = false; S.editFlush = null;
        ok(await sb.from("ph_comps").delete().eq("id", D.id));
        S.compDraft = null; toast("Compo supprimée"); location.hash = "#/compos";
      }); };
    });
    });
    $$("[data-player]", el).forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); openPlayerSheet(+b.dataset.player); });
    $$("[data-rm]", el).forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); haptic(10); removeAgent(+b.dataset.rm); });
    bindDrag();
  }

  // Glisser-déposer : palette → case, case → case (échange), case → dehors (retire).
  // Souris : immédiat. Doigt : appui court puis glisser, sinon c'est un simple toucher.
  function bindDrag() {
    const start = (ev, src) => {
      if (ev.button > 0 || ev.target.closest(".slot-x")) return;
      const x0 = ev.clientX, y0 = ev.clientY, touch = ev.pointerType !== "mouse";
      let drag = null, armed = !touch, hold = touch ? setTimeout(() => { armed = true; haptic(15); begin(ev); }, 230) : null;
      const begin = (e) => {
        if (drag) return;
        const img = src.el.querySelector("img"); if (!img) return;
        drag = document.createElement("img"); drag.src = img.src; drag.className = "drag-ghost";
        document.body.appendChild(drag); document.body.classList.add("dragging"); moveGhost(e);
        src.el.classList.add("drag-src");
      };
      const moveGhost = (e) => {
        drag.style.transform = `translate(${e.clientX - 32}px, ${e.clientY - 32}px)`;
        $$(".slot.drop", el).forEach((s) => s.classList.remove("drop"));
        drag.hidden = true; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest(".slot"); drag.hidden = false;
        t?.classList.add("drop");
      };
      const move = (e) => {
        const far = Math.hypot(e.clientX - x0, e.clientY - y0) > 7;
        if (!armed) { if (far) cleanup(); return; }
        if (!drag && far) begin(e);
        if (drag) { e.preventDefault(); moveGhost(e); }
      };
      const end = (e) => {
        if (drag) {
          drag.hidden = true; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest(".slot");
          cleanup(); suppressClick();
          if (t) {
            const to = +t.dataset.slot;
            if (src.slot != null) { if (to !== src.slot) moveSlotAgent(src.slot, to); }
            else place(src.agent, to);
          } else if (src.slot != null) removeAgent(src.slot);
        } else cleanup();
      };
      const blockScroll = (e) => { if (drag || (armed && touch)) e.preventDefault(); };
      const cleanup = () => {
        clearTimeout(hold); drag?.remove(); drag = null;
        document.body.classList.remove("dragging"); src.el.classList.remove("drag-src");
        $$(".slot.drop", el).forEach((s) => s.classList.remove("drop"));
        window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", cleanup);
        window.removeEventListener("touchmove", blockScroll);
      };
      window.addEventListener("pointermove", move, { passive: false });
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", cleanup);
      window.addEventListener("touchmove", blockScroll, { passive: false });
    };
    const suppressClick = () => { const k = (e) => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener("click", k, true); setTimeout(() => window.removeEventListener("click", k, true), 50); };
    $$("[data-ag]", el).forEach((b) => {
      b.onpointerdown = (ev) => start(ev, { el: b, agent: b.dataset.ag });
      b.oncontextmenu = (e) => e.preventDefault();
      b.onclick = () => { haptic(10); const w = D.slots.findIndex((x) => x.agent === b.dataset.ag); if (w === D.active) removeAgent(w); else place(b.dataset.ag); };
    });
    $$("[data-drag-slot]", el).forEach((s) => {
      const i = +s.dataset.dragSlot;
      if (D.slots[i].agent) s.onpointerdown = (ev) => start(ev, { el: s, slot: i });
      s.oncontextmenu = (e) => e.preventDefault();
    });
    $$("[data-slot]", el).forEach((s) => s.onclick = () => { if (D.active === +s.dataset.slot) return; haptic(8); D.active = +s.dataset.slot; paint(); });
    // Le palette se met à jour sans tout redessiner quand on change de case
    $("#pal", el).onclick = (e) => { if (!e.target.closest("[data-ag]")) return; };
  }

  const undo = () => { if (!D.undo.length) return; D.redo.push(snap()); restore(D.undo.pop()); D.typing = false; save(); paint(); };
  const redo = () => { if (!D.redo.length) return; D.undo.push(snap()); restore(D.redo.pop()); D.typing = false; save(); paint(); };
  // Raccourcis clavier (PC) : 1-5 case, Suppr retire, Ctrl+Z / Ctrl+Y
  S.compKeys && document.removeEventListener("keydown", S.compKeys);
  S.compKeys = (e) => {
    if (!location.hash.startsWith("#/compo/") || $(".modal-bg")) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !typing) { e.preventDefault(); redo(); return; }
    if (typing) return;
    if (/^[1-5]$/.test(e.key)) { D.active = +e.key - 1; paint(); }
    if (e.key === "Delete" || e.key === "Backspace") { if (D.slots[D.active].agent) removeAgent(D.active); }
  };
  document.addEventListener("keydown", S.compKeys);
  paint();
}

// ============================================================
//  STRATS
// ============================================================
// Tailles des compétences, en mètres. Sources : valeurs du jeu (valorant.gs) et
// wiki officiel (wiki.playvalorant.com). est: true = estimation, réglable.
// k : circle (r) · rect (len × w, orientable) · line (len, orientable) · cross (bras len) · lane (len, écart w)
const ABILITY_SIZES = {
  // Astra
  "nova pulse": { k: "circle", r: 5.25 }, "nebula": { k: "circle", r: 4.75 }, "gravity well": { k: "circle", r: 4.75 }, "cosmic divide": { k: "line", len: 120, est: true },
  // Breach
  "aftershock": { k: "rect", len: 10, w: 6 }, "fault line": { k: "rect", len: 30, w: 7, est: true }, "rolling thunder": { k: "rect", len: 32, w: 18, est: true },
  // Brimstone
  "sky smoke": { k: "circle", r: 4.1 }, "stim beacon": { k: "circle", r: 6.5 }, "orbital strike": { k: "circle", r: 9 }, "incendiary": { k: "circle", r: 4.5, est: true },
  // Chamber
  "trademark": { k: "circle", r: 10 }, "rendezvous": { k: "circle", r: 18 },
  // Clove
  "meddle": { k: "circle", r: 4 }, "ruse": { k: "circle", r: 4 },
  // Cypher
  "cyber cage": { k: "circle", r: 3.45 }, "trapwire": { k: "line", len: 15 },
  // Deadlock
  "gravnet": { k: "circle", r: 6.5 }, "barrier mesh": { k: "cross", len: 10 }, "annihilation": { k: "line", len: 40 },
  // Fade
  "seize": { k: "circle", r: 6.58 }, "haunt": { k: "circle", r: 30 }, "nightfall": { k: "rect", len: 40, w: 25, est: true },
  // Gekko
  "mosh pit": { k: "circle", r: 6.2 }, "thrash": { k: "circle", r: 8 },
  // Harbor
  "cove": { k: "circle", r: 4.6 }, "high tide": { k: "line", len: 60 }, "storm surge": { k: "circle", r: 6 }, "reckoning": { k: "rect", len: 40, w: 5.6 },
  // Hush
  "displacement": { k: "circle", r: 5.75 }, "suspension": { k: "circle", r: 9 },
  // Iso
  "undercut": { k: "rect", len: 29.5, w: 6 }, "kill contract": { k: "rect", len: 36, w: 14 },
  // Jett
  "cloudburst": { k: "circle", r: 3.35 },
  // KAY/O
  "frag/ment": { k: "circle", r: 4 }, "zero/point": { k: "circle", r: 15 }, "null/cmd": { k: "circle", r: 42.5 },
  // Killjoy
  "nanoswarm": { k: "circle", r: 5.25 }, "alarmbot": { k: "circle", r: 5.5 }, "lockdown": { k: "circle", r: 32 },
  // Miks
  "waveform": { k: "circle", r: 4.72 }, "m-pulse": { k: "circle", r: 5.25 }, "bassquake": { k: "rect", len: 40, w: 20, est: true },
  // Neon
  "fast lane": { k: "lane", len: 45, w: 3.5 }, "relay bolt": { k: "circle", r: 5 },
  // Omen
  "dark cover": { k: "circle", r: 4.1 }, "paranoia": { k: "rect", len: 25, w: 8.6 },
  // Phoenix
  "blaze": { k: "line", len: 50 }, "hot hands": { k: "circle", r: 4.5, est: true },
  // Raze
  "blast pack": { k: "circle", r: 5 }, "paint shells": { k: "circle", r: 5.5 }, "boom bot": { k: "circle", r: 6 }, "showstopper": { k: "circle", r: 7 },
  // Sage
  "barrier orb": { k: "line", len: 10.4, w: 1.5 }, "slow orb": { k: "circle", r: 7, est: true },
  // Skye
  "regrowth": { k: "circle", r: 18 },
  // Sova
  "shock bolt": { k: "circle", r: 4 }, "recon bolt": { k: "circle", r: 30 }, "hunter's fury": { k: "rect", len: 66, w: 3.5 },
  // Tejo
  "special delivery": { k: "circle", r: 5.25 }, "guided salvo": { k: "circle", r: 4.5 }, "stealth drone": { k: "circle", r: 16 },
  // Veto
  "chokehold": { k: "circle", r: 6.58 }, "interceptor": { k: "circle", r: 7 },
  // Viper
  "poison cloud": { k: "circle", r: 4.5 }, "snake bite": { k: "circle", r: 4.5 }, "toxic screen": { k: "line", len: 60 }, "viper's pit": { k: "circle", r: 15, est: true },
  // Vyse
  "shear": { k: "line", len: 12 }, "razorvine": { k: "circle", r: 6.25 }, "steel garden": { k: "circle", r: 28 },
  // Waylay
  "saturate": { k: "circle", r: 6 },
};
const abilitySize = (name) => {
  const n = (name || "").toLowerCase().replace(/[’`]/g, "'");
  const key = Object.keys(ABILITY_SIZES).find((k) => n === k || n.startsWith(k));
  return key ? { ...ABILITY_SIZES[key] } : null;
};
const sizeLabel = (z) => !z ? "" : `${z.est ? "≈ " : ""}${z.k === "circle" ? `${z.r} m` : z.k === "rect" || z.k === "lane" ? `${z.len}×${z.w} m` : `${z.len} m`}`;
const SLOT_KEY = { Grenade: "C", Ability1: "Q", Ability2: "E", Ultimate: "X" };
const SLOT_ORDER = ["Grenade", "Ability1", "Ability2", "Ultimate"];
const DRAW_COLORS = ["#f4f4f4", "#8fd6b0", "#e79a9a", "#e3c98a", "#8fb8e7"];
const SIDE = { atk: "Attaque", def: "Défense" };
const uid = () => Math.random().toString(36).slice(2, 9);

async function loadStratData(id = null) {
  const [strats, comps, A] = await Promise.all([
    id ? sb.from("ph_strats").select("*").eq("id", id).then(ok)
      : sb.from("ph_strats").select("id,map,side,title,comp_id,updated_at,nsteps,first:steps->0->objs").order("updated_at", { ascending: false }).then(ok),
    sb.from("ph_comps").select("*").order("updated_at", { ascending: false }).then(ok).catch(() => []),
    gameAssets(),
  ]);
  return { strats: strats || [], comps: comps || [], A };
}

// ---------- Strats & compos : vue outil (filtres + liste) ----------
async function pageStratsHome(el, preMap, preTab) {
  if (preMap !== undefined) { S.stMap = MAPS.includes(preMap) ? preMap : null; }
  if (preTab === "compos") { location.hash = "#/compos"; return; }
  S.stTab = "strats"; S.stSide ||= "all"; S.stQ ??= "";
  const { strats, comps, A } = await loadStratData();
  const isS = S.stTab === "strats";
  const items = isS ? strats : comps;
  const cnt = (m) => items.filter((x) => x.map === m).length;
  const mapsShown = MAPS.filter((m) => cnt(m) || m === S.stMap).concat(MAPS.filter((m) => !cnt(m) && m !== S.stMap));
  const newHref = `${isS ? "#/strat/new" : "#/compo/new"}${S.stMap ? `?map=${S.stMap}` : ""}`;

  el.innerHTML = `
    ${stratsNav("strats")}
    <div class="page-head row between"><h1>Strats</h1><a class="btn primary sm" href="${newHref}">${icon("plus")} Strat</a></div>
    <div class="st-layout">
      <aside class="strat-filter">
        <label class="st-search">${icon("search")}<input id="stq" placeholder="Chercher un nom" value="${esc(S.stQ)}" autocomplete="off"></label>
        <div class="st-maps">
          <button class="st-map ${!S.stMap ? "on" : ""}" data-sm=""><span class="grow">Toutes les maps</span><i>${items.length}</i></button>
          ${mapsShown.map((m) => `<button class="st-map ${S.stMap === m ? "on" : ""} ${cnt(m) ? "" : "empty"}" data-sm="${m}"><span class="st-thumb" ${mapBg(A, m)}></span><span class="grow">${m}</span>${cnt(m) ? `<i>${cnt(m)}</i>` : ""}</button>`).join("")}
        </div>
        ${isS ? `<div class="seg sm st-side"><button data-ss="all" class="${S.stSide === "all" ? "on" : ""}">Tous</button><button data-ss="atk" class="${S.stSide === "atk" ? "on" : ""}">ATK</button><button data-ss="def" class="${S.stSide === "def" ? "on" : ""}">DEF</button></div>` : ""}
      </aside>
      <section class="st-list" id="stList"></section>
    </div>`;

  const drawList = () => {
    const q = S.stQ.trim().toLowerCase();
    const list = items.filter((x) => (!S.stMap || x.map === S.stMap) && (!isS || S.stSide === "all" || x.side === S.stSide)
      && (!q || (isS ? x.title || "" : x.name || "").toLowerCase().includes(q)));
    const groups = S.stMap ? [[S.stMap, list]] : MAPS.map((m) => [m, list.filter((x) => x.map === m)]).filter(([, l]) => l.length);
    const stratRow = (s) => {
      const mm = mapOf(A, s.map), comp = comps.find((c) => c.id === s.comp_id), k = s.nsteps ?? (s.steps || []).length;
      return `<a class="srow" href="#/strat/${s.id}">
        <span class="sr-thumb">${mm.minimap ? `<img src="${esc(mm.minimap)}" alt="" loading="lazy">` : ""}${stratThumb(s)}</span>
        <span class="sr-main"><b class="ellipsis">${esc(s.title || "Sans titre")}</b>
          <span class="sr-meta"><span class="side-badge ${s.side}">${s.side === "def" ? "DEF" : "ATK"}</span><span>${k} étape${k > 1 ? "s" : ""}</span><span>${relDay(s.updated_at || Date.now())}</span></span></span>
        ${comp ? `<span class="sr-comp">${(comp.slots || []).filter((x) => x.agent).map((x) => agentIcon(A, x.agent, "xs")).join("")}</span>` : ""}
        ${icon("chevron", "rot dim")}</a>`;
    };
    const compRow = (c) => `<a class="srow comp" href="#/compo/${c.id}">
        <span class="sr-main"><b class="ellipsis">${esc(c.name || c.map)}</b><span class="sr-meta"><span>${relDay(c.updated_at || Date.now())}</span></span></span>
        <span class="sr-agents">${[0, 1, 2, 3, 4].map((i) => { const x = (c.slots || [])[i] || {}, m = x.member ? member(x.member) : null, a = agentOf(A, x.agent);
          return `<span class="sra" style="--rc:${ROLE_COLOR[a.role] || "var(--line2)"}">${x.agent ? `<img src="${esc(a.icon || "")}" alt="" loading="lazy">` : "<em></em>"}<small class="ellipsis">${m ? esc(m.display_name) : x.agent ? esc(x.agent) : "—"}</small></span>`; }).join("")}</span>
        ${icon("chevron", "rot dim")}</a>`;
    $("#stList", el).innerHTML = groups.length ? groups.map(([m, l]) => `
      <div class="st-group"><div class="st-ghead"><span class="st-thumb" ${mapBg(A, m)}></span><b>${m}</b><span class="tiny muted">${l.length}</span>
        <span class="grow"></span><a class="btn ghost sm" href="${isS ? "#/strat/new" : "#/compo/new"}?map=${m}">${icon("plus")}</a></div>
        <div class="st-rows">${l.map(isS ? stratRow : compRow).join("")}</div></div>`).join("")
      : `<div class="card empty"><b>${q ? "Aucun résultat" : `Aucune ${isS ? "strat" : "compo"}${S.stMap ? ` sur ${S.stMap}` : ""}`}</b>
          <a class="btn sm" style="margin-top:12px" href="${newHref}">${icon("plus")} ${isS ? "Créer une strat" : "Créer une compo"}</a></div>`;
  };
  drawList();
  $$("[data-st]", el).forEach((b) => b.onclick = () => { S.stTab = b.dataset.st; haptic(8); route(); });
  $$("[data-sm]", el).forEach((b) => b.onclick = () => { S.stMap = b.dataset.sm || null; haptic(8); route(); });
  $$("[data-ss]", el).forEach((b) => b.onclick = () => { S.stSide = b.dataset.ss; $$("[data-ss]", el).forEach((x) => x.classList.toggle("on", x === b)); drawList(); });
  $("#stq", el).oninput = (e) => { S.stQ = e.target.value; drawList(); };
  const on = $(".st-map.on", el); if (on && matchMedia("(max-width: 899px)").matches) requestAnimationFrame(() => on.scrollIntoView({ inline: "center", block: "nearest" }));
}

function stratThumb(st) {
  const objs = (st.first || st.steps?.[0]?.objs || []).filter((o) => o.t === "agent").slice(0, 10);
  return `<svg viewBox="0 0 1000 1000" class="sc-dots">${objs.map((o) => `<circle cx="${o.x}" cy="${o.y}" r="24" fill="${o.foe ? "#e79a9a" : "#f4f4f4"}" stroke="#0a0a0a" stroke-width="6"/>`).join("")}</svg>`;
}

// ---------- Éditeur plein écran ----------
async function pageStratEdit(el, id, preMap) {
  const { strats, comps, A } = await loadStratData(id === "new" ? "00000000-0000-0000-0000-000000000000" : id);
  const st = id === "new" ? null : strats.find((x) => x.id === id);
  if (id !== "new" && !st) { el.innerHTML = `<a class="btn ghost sm" href="#/strats">${icon("back")} Strats</a><div class="card empty" style="margin-top:12px"><b>Strat introuvable</b></div>`; return; }
  const key = st ? st.id : `new:${preMap || ""}`;
  if (!S.stratDraft || S.stratDraft.key !== key || (!S.stratDraft.dirty && st && S.stratDraft.stamp !== st.updated_at)) {
    S.stratDraft = { key, id: st?.id || null, stamp: st?.updated_at, dirty: false, status: st ? "saved" : "new",
      map: st?.map || (MAPS.includes(preMap) ? preMap : MAPS[0]), side: st?.side || "atk",
      title: st?.title || "", notes: st?.notes || "", comp_id: st?.comp_id || null,
      steps: st?.steps?.length ? st.steps : [{ id: uid(), name: "Setup", objs: [] }],
      step: 0, tool: "move", sel: null, panel: null, color: DRAW_COLORS[0], arrow: true, foe: false, callouts: true,
      abAgent: null, agFilter: "all", view: { cx: 500, cy: 500, s: 1 }, undo: [], redo: [] };
  }
  const D = S.stratDraft;
  D.panel ??= null;
  const MM = () => mapOf(A, D.map);
  const PPM = () => MM().ppm || 7;
  const step = () => D.steps[Math.min(D.step, D.steps.length - 1)];
  const comp = () => comps.find((c) => c.id === D.comp_id);
  const back = "#/strats";

  // --- historique + sauvegarde auto ---
  const snap = () => JSON.stringify({ map: D.map, side: D.side, title: D.title, notes: D.notes, comp_id: D.comp_id, steps: D.steps });
  const restore = (j) => { Object.assign(D, JSON.parse(j)); D.step = Math.min(D.step, D.steps.length - 1); D.sel = null; };
  const change = (fn, full = false) => { D.undo.push(snap()); if (D.undo.length > 80) D.undo.shift(); D.redo = []; fn(); save(); full ? paint() : refresh(); };
  let timer = null;
  const save = () => { D.dirty = true; D.status = "saving"; setStatus(); clearTimeout(timer); timer = setTimeout(flush, 800); };
  const flush = async () => {
    clearTimeout(timer); timer = null;
    if (!D.dirty) return;
    const row = { map: D.map, side: D.side, title: D.title.trim() || null, notes: D.notes.trim() || null, comp_id: D.comp_id || null, steps: D.steps };
    D.dirty = false; S.quietUntil = Date.now() + 2500;
    try {
      if (D.id) { const r = ok(await sb.from("ph_strats").update(row).eq("id", D.id).select("updated_at").single()); D.stamp = r.updated_at; }
      else {
        const r = ok(await sb.from("ph_strats").insert(row).select("id,updated_at").single());
        D.id = r.id; D.key = r.id; D.stamp = r.updated_at;
        if (location.hash.startsWith("#/strat/new")) { history.replaceState(null, "", `#/strat/${r.id}`); S.lastHash = `#/strat/${r.id}`; }
      }
      D.status = D.dirty ? "saving" : "saved";
    } catch (err) { D.dirty = true; D.status = "error"; toast(friendlyError(err), true); }
    setStatus();
  };
  S.editFlush = flush;
  const setStatus = () => {
    const s = $("#cstatus", el); if (!s) return;
    s.className = `save-dot ${D.status}`;
    s.innerHTML = D.status === "saved" ? icon("check") : D.status === "error" ? icon("x") : "";
    const u = $("#undo", el), r = $("#redo", el); if (u) u.disabled = !D.undo.length; if (r) r.disabled = !D.redo.length;
  };

  const selObj = () => step().objs.find((o) => o.id === D.sel);
  const compAgents = () => { const c = comp(); return c ? (c.slots || []).filter((x) => x.agent).map((x) => ({ name: x.agent, member: x.member })) : []; };
  const addObj = (o, at) => change(() => {
    const c = at || { x: D.view.cx, y: D.view.cy };
    o.id = uid(); o.x = Math.round(c.x + (at ? 0 : Math.random() * 30 - 15)); o.y = Math.round(c.y + (at ? 0 : Math.random() * 30 - 15));
    step().objs.push(o); D.sel = o.id;
  });

  // Clé d'un objet sans sa position : si elle ne change pas, on anime juste le déplacement
  const objKey = (o) => { const { x, y, ...r } = o; return esc(JSON.stringify(r)).slice(0, 400); };
  // --- rendu des objets (coordonnées : minimap = 1000 × 1000) ---
  const objSVG = (o) => {
    const sel = o.id === D.sel ? "sel" : "";
    if (o.t === "agent") {
      const a = agentOf(A, o.agent), m = o.member ? member(o.member) : null;
      const nm = m ? m.display_name.slice(0, 14) : "", tw = nm.length * 8.4 + 18;
      return `<g class="ob agent ${o.foe ? "foe" : "ally"} ${sel}" data-ob="${o.id}" data-k="${objKey(o)}" style="transform:translate(${o.x}px,${o.y}px)">
        <circle r="28" class="halo"/><circle r="24" class="ring"/>${a.icon ? `<image href="${esc(a.icon)}" x="-21" y="-21" width="42" height="42" clip-path="url(#clipAg)"/>` : ""}
        ${m ? `<g class="tag" transform="translate(0 44)"><rect x="${(-tw / 2).toFixed(1)}" y="-12" width="${tw.toFixed(1)}" height="24" rx="12"/><text y="1">${esc(nm)}</text></g>` : ""}</g>`;
    }
    if (o.t === "ability") {
      const z = o.size, p = PPM(), col = o.foe ? "#e79a9a" : (agentOf(A, o.agent).color || "#f4f4f4"), rot = o.rot || 0;
      let shape = "";
      if (z?.k === "circle") shape = `<circle r="${(z.r * p).toFixed(1)}" class="area" style="--c:${col}"/>`;
      if (z?.k === "rect") shape = `<rect x="0" y="${(-z.w * p / 2).toFixed(1)}" width="${(z.len * p).toFixed(1)}" height="${(z.w * p).toFixed(1)}" rx="4" class="area" style="--c:${col}" transform="rotate(${rot})"/>`;
      if (z?.k === "line") { const L = (z.len * p).toFixed(1), W = Math.max(7, (z.w || 0) * p); shape = `<g transform="rotate(${rot})" style="--c:${col};--w:${W.toFixed(1)};--wo:${(W + 5).toFixed(1)}"><line x1="0" y1="0" x2="${L}" y2="0" class="wall-o"/><line x1="0" y1="0" x2="${L}" y2="0" class="wall"/></g>`; }
      if (z?.k === "cross") { const L = (z.len * p).toFixed(1); shape = `<g transform="rotate(${rot})" class="wallg" style="--c:${col}"><line x1="-${L}" y1="0" x2="${L}" y2="0" class="wall"/><line x1="0" y1="-${L}" x2="0" y2="${L}" class="wall"/></g>`; }
      if (z?.k === "lane") { const L = (z.len * p).toFixed(1), h = (z.w * p / 2).toFixed(1); shape = `<g transform="rotate(${rot})" style="--c:${col}"><rect x="0" y="-${h}" width="${L}" height="${(z.w * p).toFixed(1)}" class="area faint"/><line x1="0" y1="-${h}" x2="${L}" y2="-${h}" class="wall"/><line x1="0" y1="${h}" x2="${L}" y2="${h}" class="wall"/></g>`; }
      const len = z ? (z.k === "circle" ? 0 : z.len * p) : 0;
      const handle = sel && len ? `<circle class="rot-h" data-rot="${o.id}" r="12" cx="${(len * Math.cos(rot * Math.PI / 180)).toFixed(1)}" cy="${(len * Math.sin(rot * Math.PI / 180)).toFixed(1)}"/>` : "";
      return `<g class="ob ability ${o.foe ? "foe" : "ally"} ${sel}" data-ob="${o.id}" data-k="${objKey(o)}" style="--c:${col};transform:translate(${o.x}px,${o.y}px)">${shape}
        <circle r="16" class="ab-bg"/><image href="${esc(o.icon)}" x="-11" y="-11" width="22" height="22"/>${handle}</g>`;
    }
    if (o.t === "draw") {
      const d = o.pts.map((pt, i) => `${i ? "L" : "M"}${pt[0]} ${pt[1]}`).join("");
      return `<g class="ob draw ${sel}" data-ob="${o.id}" data-k="${objKey(o)}"><path d="${d}" class="hit"/><path d="${d}" class="stroke-o"/><path d="${d}" class="stroke" style="--c:${o.color}" ${o.arrow ? 'marker-end="url(#arr)"' : ""}/></g>`;
    }
    if (o.t === "text") return `<g class="ob txt ${sel}" data-ob="${o.id}" data-k="${objKey(o)}" style="transform:translate(${o.x}px,${o.y}px)"><text class="note" style="--c:${o.color}">${esc(o.text)}</text></g>`;
    return "";
  };


  // --- options (panneau à gauche sur PC, feuille en bas sur téléphone) ---
  const panelHTML = () => {
    const o = selObj();
    if (o) {
      const z = o.size;
      return `<div class="pn-head"><b class="ellipsis grow">${o.t === "agent" ? agentIcon(A, o.agent, "xs") : o.icon ? `<img class="agent-ic xs" src="${esc(o.icon)}" alt="">` : ""} ${esc(o.t === "agent" ? o.agent : o.t === "ability" ? o.ab : o.t === "text" ? o.text : "Trait")}</b><button class="btn icon ghost sm" data-close-panel title="Fermer (Échap)">${icon("x")}</button></div>
        ${o.t === "agent" || o.t === "ability" ? `<div class="seg sm full2"><button data-foe="0" class="${!o.foe ? "on" : ""}">Allié</button><button data-foe="1" class="${o.foe ? "on" : ""}">Ennemi</button></div>` : ""}
        ${o.t === "agent" ? `<select class="input sm" id="omember" style="margin-top:8px;width:100%"><option value="">Joueur —</option>${compPlayers().map((m) => `<option value="${m.id}" ${o.member === m.id ? "selected" : ""}>${esc(m.display_name)}</option>`).join("")}</select>` : ""}
        ${o.t === "ability" ? `<div class="seg sm shape-seg" style="margin-top:8px"><button data-k="" class="${!z ? "on" : ""}">Icône</button><button data-k="circle" class="${z?.k === "circle" ? "on" : ""}">Zone</button><button data-k="line" class="${z?.k === "line" ? "on" : ""}">Mur</button><button data-k="rect" class="${z?.k === "rect" ? "on" : ""}">Couloir</button></div>
          ${z ? `<div class="size-rows">
            ${z.k === "circle" ? `<label class="size-row"><span>Rayon</span><input type="range" min="1" max="45" step="0.25" value="${z.r}" data-sz="r"><b>${z.r} m</b></label>` : `<label class="size-row"><span>Longueur</span><input type="range" min="2" max="120" step="0.5" value="${z.len}" data-sz="len"><b>${z.len} m</b></label>`}
            ${z.k === "rect" || z.k === "lane" ? `<label class="size-row"><span>Largeur</span><input type="range" min="1" max="30" step="0.25" value="${z.w}" data-sz="w"><b>${z.w} m</b></label>` : ""}
            ${z.k !== "circle" ? `<div class="tiny dim">Tourne avec le point vert</div>` : ""}${z.est ? '<div class="tiny dim">≈ taille estimée</div>' : ""}</div>` : ""}` : ""}
        ${o.t === "draw" || o.t === "text" ? `<div class="colors">${DRAW_COLORS.map((c) => `<button class="col ${o.color === c ? "on" : ""}" data-ocol="${c}" style="--c:${c}"></button>`).join("")}</div>` : ""}
        <div class="pn-row"><button class="btn sm" id="odup">${icon("copy")} Dupliquer</button><button class="btn sm danger" id="odel">${icon("trash")} Supprimer</button></div>`;
    }
    if (D.tool === "draw") return `<div class="pn-head"><b>Dessin</b></div><div class="colors">${DRAW_COLORS.map((c) => `<button class="col ${D.color === c ? "on" : ""}" data-col="${c}" style="--c:${c}"></button>`).join("")}</div>
        <div class="seg sm full2" style="margin-top:10px"><button data-arrow="1" class="${D.arrow ? "on" : ""}">Flèche</button><button data-arrow="0" class="${!D.arrow ? "on" : ""}">Trait</button></div>`;
    if (D.tool === "text") return `<div class="pn-head"><b>Texte</b></div><div class="pn-row" style="margin-top:0"><input class="input sm" id="ttext" maxlength="40" placeholder="Texte" style="flex:1"><button class="btn primary sm" id="tadd">Poser</button></div>
        <div class="colors" style="margin-top:10px">${DRAW_COLORS.map((c) => `<button class="col ${D.color === c ? "on" : ""}" data-col="${c}" style="--c:${c}"></button>`).join("")}</div>`;
    if (D.tool === "erase") return `<div class="pn-head"><b>Gomme</b></div><div class="small muted">Touche un élément pour l'effacer.</div>`;
    if (D.panel === "info") {
      const c = comp();
      return `<div class="pn-head"><b>Infos</b><button class="btn icon ghost sm" data-close-panel>${icon("x")}</button></div>
        <label class="field">Compo<select class="input sm" id="scomp" style="width:100%"><option value="">—</option>${comps.filter((x) => x.map === D.map || !x.map).map((x) => `<option value="${x.id}" ${x.id === D.comp_id ? "selected" : ""}>${esc(x.name || x.map || "Compo")}${x.map ? "" : " · sans map"}</option>`).join("")}</select></label>
        ${c ? `<div style="margin-top:8px">${compMiniHTML(c, A)}</div>` : ""}
        <label class="field" style="margin-top:10px">Notes · étape ${D.step + 1}<textarea class="input" id="snotes" maxlength="1000" rows="3" placeholder="Timing, calls, qui fait quoi…">${esc(step().note || "")}</textarea></label>
        <div id="pbLinks" class="pb-backlinks"></div>`;
    }
    return "";
  };

  // --- barre d'agents (en bas) ---
  const agentsHTML = () => {
    const fc = compAgents();
    let list = allAgents(A);
    if (D.agFilter === "comp") list = fc.map((f) => agentOf(A, f.name)).filter((a) => a.name);
    else if (ROLE_KEYS.includes(D.agFilter)) list = list.filter((a) => a.role === D.agFilter);
    const memberOf = (n) => fc.find((f) => f.name === n)?.member || null;
    const cur = D.abAgent && agentOf(A, D.abAgent).name ? D.abAgent : null;
    const abs = cur ? [...(agentOf(A, cur).abilities || [])].sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)) : [];
    return `
      ${cur ? `<div class="ag-abil">
        <button class="ab-pawn" data-put="${esc(cur)}" ${memberOf(cur) ? `data-mem="${memberOf(cur)}"` : ""} title="Poser ${esc(cur)}">${agentIcon(A, cur)}<span>Pion</span></button>
        ${abs.map((b) => { const z = abilitySize(b.name); return `<button class="ab-chip" data-ab="${esc(b.name)}" data-abic="${esc(b.icon)}" data-abagent="${esc(cur)}" title="${esc(b.name)}">
          <img src="${esc(b.icon)}" alt="" draggable="false"><span class="key ${b.slot === "Ultimate" ? "ult" : ""}">${SLOT_KEY[b.slot] || ""}</span><span class="ab-txt"><b class="ellipsis">${esc(b.name)}</b><small>${sizeLabel(z) || "icône"}</small></span></button>`; }).join("")}
        <button class="btn icon ghost sm" id="abClose" title="Fermer">${icon("x")}</button>
      </div>` : ""}
      <div class="ag-row">
        <div class="ag-filters">
          <div class="ag-roles">
            <button data-agf="all" class="${D.agFilter === "all" ? "on" : ""}">Tous</button>
            ${fc.length ? `<button data-agf="comp" class="${D.agFilter === "comp" ? "on" : ""}">Compo</button>` : ""}
            ${ROLE_KEYS.map((r) => `<button data-agf="${r}" class="role ${D.agFilter === r ? "on" : ""}" style="--rc:${ROLE_COLOR[r]}" title="${ROLE_FR[r]}">${roleIcon(A, r, "tint")}<span>${ROLE_SHORT[r]}</span></button>`).join("")}
          </div>
          <button class="foe-switch ${D.foe ? "foe" : ""}" id="foeSw" title="Camp des éléments posés"><span>${D.foe ? "Ennemi" : "Allié"}</span><i></i></button>
        </div>
        <div class="ag-strip" id="agStrip">${list.map((a) => `<button class="ag-tile ${cur === a.name ? "on" : ""}" data-agent="${esc(a.name)}" ${memberOf(a.name) ? `data-mem="${memberOf(a.name)}"` : ""} style="--rc:${ROLE_COLOR[a.role] || "transparent"}${a.color ? `;--agent:${esc(a.color)}` : ""}" title="${esc(a.name)}">
          <img src="${esc(a.icon || "")}" alt="" draggable="false" loading="lazy"><span class="ellipsis">${memberOf(a.name) ? esc(member(memberOf(a.name))?.display_name || a.name) : esc(a.name)}</span></button>`).join("") || '<span class="small muted" style="padding:0 12px">Aucun agent</span>'}</div>
      </div>`;
  };

  const TOOLS = [["move", "hand", "Main", "V"], ["draw", "pen", "Dessin", "D"], ["erase", "eraser", "Gomme", "E"], ["text", "type", "Texte", "T"], ["info", "info", "Infos", "I"]];
  const paint = () => {
    document.body.classList.add("fs-edit");
    el.innerHTML = `<div class="sbx2">
      <div class="s-top">
        <a class="btn icon ghost" href="${back}" aria-label="Retour">${icon("back")}</a>
        <button class="s-mapcard" id="smap" ${mapBgHD(A, D.map, 560)}><b>${D.map}</b><small class="phone-only ellipsis">${esc(D.title || "Sans nom")}</small>${icon("chevron")}</button>
        <button class="s-side ${D.side}" id="sside" title="Changer de camp">${icon("refresh")}<span>${D.side === "def" ? "Défense" : "Attaque"}</span></button>
        <input class="s-title" id="stitleTop" maxlength="80" value="${esc(D.title)}" placeholder="Nom de la strat">
      </div>
      <section class="s-steps">
        <div class="s-label">Séquence</div>
        <div class="s-stepgrid" id="steps"></div>
        <div class="s-play"><button class="btn icon sm ${D.playing ? "on" : ""}" id="play" title="Lecture">${icon(D.playing ? "pause" : "play")}</button><span class="ellipsis grow small" id="stepName"></span><button class="btn icon ghost sm" id="stepEdit" title="Renommer l'étape">${icon("edit")}</button></div>
      </section>
      <section class="s-tools">
        <div class="s-label">Outils</div>
        <div class="s-toolgrid">${TOOLS.map(([k, ic, l, kb]) => `<button class="tbtn2" data-tool="${k}" title="${l} (${kb})">${icon(ic)}<span>${l}</span></button>`).join("")}
          <button class="tbtn2" id="tcall" title="Noms des zones">${icon("tag")}<span>Zones</span></button></div>
        <div class="s-label s-del">Supprimer</div>
        <div class="s-delrow s-del"><button class="btn sm" id="delAll">Tout</button><button class="btn sm" id="delStep">Étape ${D.step + 1}</button></div>
      </section>
      <section class="s-panel" id="panel"></section>
      <div class="s-main" id="sbxMain"><svg id="board"></svg>
        <div class="scale-bar"><i></i><span>10 m</span></div>
      </div>
      <div class="s-act">
        <button class="btn icon" id="undo" title="Annuler (Ctrl+Z)">${icon("undo")}</button>
        <button class="btn icon" id="redo" title="Rétablir (Ctrl+Y)">${icon("redo")}</button>
        <span id="cstatus" class="save-dot"></span>
        <button class="btn icon" id="more" title="Plus">${icon("dots")}</button>
      </div>
      <div class="s-zoom">
        <button class="btn icon sm" id="zin" title="Zoom +">${icon("plus")}</button>
        <button class="btn icon sm" id="zout" title="Zoom −">${icon("minus")}</button>
        <button class="btn icon sm" id="zfit" title="Tout voir (F)">${icon("fit")}</button>
      </div>
      <button class="s-trash" id="trash" title="Supprimer la sélection (Suppr)">${icon("trash")}</button>
      <footer class="s-agents" id="agents"></footer>
    </div>`;
    setStatus(); bindTop(); refresh(); fitIfNeeded();
  };
  // Mise à jour partielle (sans recréer le cadre)
  const refresh = (opts = {}) => {
    $("#steps", el).innerHTML = `${D.steps.map((s, i) => `<button class="sn ${i === D.step ? "on" : ""}" data-step="${i}" title="${esc(s.name)}">${i + 1}</button>`).join("")}${D.steps.length < 20 ? `<button class="sn add" id="addStep" title="Nouvelle étape (copie de l'étape en cours)">${icon("plus")}</button>` : ""}`;
    $("#stepName", el).textContent = step().name;
    $("#delStep", el).textContent = `Étape ${D.step + 1}`;
    $$("[data-tool]", el).forEach((b) => b.classList.toggle("on", b.dataset.tool === "info" ? D.panel === "info" : b.dataset.tool === D.tool));
    $("#tcall", el).classList.toggle("on", D.callouts);
    $("#trash", el).classList.toggle("show", !!D.sel);
    const P = $("#panel", el), html = panelHTML();
    P.innerHTML = html; el.querySelector(".sbx2").classList.toggle("has-panel", !!html);
    $("#agents", el).innerHTML = agentsHTML();
    opts.morph ? morphBoard() : drawBoard();
    bindSteps(); bindPanel(); bindAgents(); setStatus();
    if (D.panel === "info") loadBacklinks();
  };
  const drawBoard = () => {
    const b = board(), mm = MM();
    b.setAttribute("class", `tool-${D.tool}`);
    b.innerHTML = `<defs><clipPath id="clipAg"><circle r="21"/></clipPath>
        <marker id="arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="context-stroke"/></marker></defs>
      ${mm.minimap ? `<image href="${esc(mm.minimap)}" x="0" y="0" width="1000" height="1000" class="mini"/>` : `<text x="500" y="500" class="lbl">Minimap indisponible</text>`}
      ${D.callouts ? `<g class="callouts">${(mm.callouts || []).map((c) => `<text x="${c.u}" y="${c.v}" class="co-${/^[ABC]$/.test(c.s) ? c.s : /mid/i.test(c.s) ? "M" : "X"}">${esc(c.n)}</text>`).join("")}</g>` : ""}
      <g id="objs">${step().objs.map(objSVG).join("")}</g><g id="live"></g>`;
    applyView();
  };
  // Passage d'une étape à l'autre : les éléments communs glissent vers leur nouvelle place
  const morphBoard = () => {
    const g = $("#objs", board()); if (!g) return drawBoard();
    board().setAttribute("class", `tool-${D.tool} morph`);
    const next = step().objs, keep = new Set(next.map((o) => o.id));
    $$("[data-ob]", g).forEach((n) => { if (!keep.has(n.dataset.ob)) { n.classList.add("gone"); setTimeout(() => n.remove(), 350); } });
    next.forEach((o) => {
      const n = g.querySelector(`[data-ob="${o.id}"]:not(.gone)`);
      const tmp = document.createElementNS("http://www.w3.org/2000/svg", "g"); tmp.innerHTML = objSVG(o); const fresh = tmp.firstElementChild;
      if (n && o.t !== "draw" && n.dataset.k === fresh.dataset.k) { n.style.transform = fresh.style.transform; n.setAttribute("class", fresh.getAttribute("class")); }
      else { if (n) n.remove(); fresh.classList.add("born"); g.appendChild(fresh); }
    });
  };
  const board = () => $("#board", el);
  const redrawObj = (o) => { const g = $(`[data-ob="${o.id}"]`, board()); if (g) g.outerHTML = objSVG(o); };
  const goStep = (i) => { D.step = i; D.sel = null; refresh({ morph: true }); };
  const stopPlay = () => { clearInterval(S.stratPlay); S.stratPlay = null; D.playing = false; const p = $("#play", el); if (p) { p.classList.remove("on"); p.innerHTML = icon("play"); } };
  const togglePlay = () => {
    if (D.playing) return stopPlay();
    if (D.steps.length < 2) return toast("Ajoute une 2e étape pour lancer la lecture", true);
    D.playing = true; const p = $("#play", el); p.classList.add("on"); p.innerHTML = icon("pause");
    goStep(0);
    S.stratPlay = setInterval(() => { if (!document.body.contains(board())) return stopPlay(); if (D.step >= D.steps.length - 1) return stopPlay(); goStep(D.step + 1); }, 1600);
  };
  const loadBacklinks = async () => {
    const box = $("#pbLinks", el); if (!box || !D.id) return;
    const pages = await sb.from("ph_playbook").select("id,title").contains("refs", [{ kind: "strat", id: D.id }]).then(ok).catch(() => []);
    box.innerHTML = pages.length ? `<div class="pn-label">Dans le playbook</div>${pages.map((p) => `<a class="pb-backlink" href="#/playbook/${p.id}">${icon("book")}<span class="ellipsis">${esc(p.title || "Sans titre")}</span></a>`).join("")}` : "";
  };

  // --- vue : centre (cx, cy) + zoom s ; 1 = la map entière tient à l'écran ---
  // --- vue : centre (cx, cy) + zoom s ; 1 = la map entière tient à l'écran ---
  const geo = () => { const r = $("#sbxMain", el).getBoundingClientRect(); const k = Math.min(r.width, r.height) / 1000 * 0.94 * D.view.s; return { r, k }; };
  const applyView = () => {
    const b = board(); if (!b) return;
    const { r, k } = geo(); if (!r.width || !r.height) return;
    const w = r.width / k, h = r.height / k;
    b.setAttribute("viewBox", `${D.view.cx - w / 2} ${D.view.cy - h / 2} ${w} ${h}`);
    const i = $(".scale-bar i", el); if (i) i.style.width = `${Math.round(10 * PPM() * k)}px`;
  };
  const clampView = () => { const v = D.view; v.s = Math.min(8, Math.max(0.6, v.s)); v.cx = Math.min(1000, Math.max(0, v.cx)); v.cy = Math.min(1000, Math.max(0, v.cy)); };
  const toSvg = (e) => { const { r, k } = geo(); return { x: D.view.cx + (e.clientX - r.left - r.width / 2) / k, y: D.view.cy + (e.clientY - r.top - r.height / 2) / k }; };
  const zoomAt = (f, e) => {
    const p = e ? toSvg(e) : null; D.view.s *= f; clampView();
    if (p) { const { r, k } = geo(); D.view.cx = p.x - (e.clientX - r.left - r.width / 2) / k; D.view.cy = p.y - (e.clientY - r.top - r.height / 2) / k; clampView(); }
    applyView();
  };
  const fitIfNeeded = () => {
    applyView();
    if (S.stratRO) S.stratRO.disconnect();
    S.stratRO = new ResizeObserver(() => { if (document.body.contains(board())) applyView(); else S.stratRO.disconnect(); });
    S.stratRO.observe($("#sbxMain", el));
  };


  function bindTop() {
    const pickMap = () => openMapSheet(D.map, null, (m) => { if (m && m !== D.map) change(() => { D.map = m; D.comp_id = null; D.view = { cx: 500, cy: 500, s: 1 }; }, true); });
    $("#smap", el).onclick = pickMap;
    $("#sside", el).onclick = () => change(() => { D.side = D.side === "atk" ? "def" : "atk"; }, true);
    const t = $("#stitleTop", el);
    t.oninput = () => { if (!D.typing) { D.undo.push(snap()); D.redo = []; D.typing = true; } D.title = t.value; save(); };
    t.onblur = () => { D.typing = false; };
    $("#undo", el).onclick = undo; $("#redo", el).onclick = redo;
    $$("[data-tool]", el).forEach((b) => b.onclick = () => setTool(b.dataset.tool));
    $("#tcall", el).onclick = () => { D.callouts = !D.callouts; refresh(); };
    $("#zin", el).onclick = () => zoomAt(1.35); $("#zout", el).onclick = () => zoomAt(1 / 1.35);
    $("#zfit", el).onclick = () => { D.view = { cx: 500, cy: 500, s: 1 }; applyView(); };
    $("#play", el).onclick = togglePlay;
    $("#stepEdit", el).onclick = () => stepMenu(D.step);
    $("#trash", el).onclick = () => { if (D.sel) change(() => { step().objs = step().objs.filter((x) => x.id !== D.sel); D.sel = null; }); };
    $("#delStep", el).onclick = () => { if (step().objs.length) change(() => { step().objs = []; D.sel = null; }); };
    $("#delAll", el).onclick = () => confirmModal("Tout effacer ?", "Toutes les étapes sont vidées.", "Tout effacer", async () => change(() => { D.steps.forEach((s) => { s.objs = []; }); D.sel = null; }));
    $("#more", el).onclick = () => openModal(D.title || "Strat", `<label class="field phone-only" style="margin-bottom:12px">Nom de la strat<input class="input" id="mname" maxlength="80" value="${esc(D.title)}" placeholder="Split A rapide" enterkeyhint="done"></label>
      <div class="pp-list">
      <button class="pp" id="mmap">${icon("grid")}<span class="grow">Changer de map</span></button>
      <button class="pp" id="mpb">${icon("book")}<span class="grow">Ajouter au playbook</span></button>
      ${D.id ? `<button class="pp" id="mdup">${icon("copy")}<span class="grow">Dupliquer la strat</span></button>
      <button class="pp danger" id="mdel">${icon("trash")}<span class="grow">Supprimer la strat</span></button>` : ""}</div>
      <div class="tiny dim desk-only" style="margin-top:12px">Raccourcis : V D E T I · 1–9 étapes · Espace lecture · Suppr · Ctrl+Z · F</div>`, (box, close) => {
      const nm = $("#mname", box);
      nm.oninput = () => { if (!D.typing) { D.undo.push(snap()); D.redo = []; D.typing = true; } D.title = nm.value; $("#smap small", el).textContent = D.title || "Sans nom"; $("#stitleTop", el).value = D.title; save(); };
      nm.onblur = () => { D.typing = false; };
      nm.onkeydown = (e) => { if (e.key === "Enter") { nm.blur(); close(); } };
      $("#mmap", box).onclick = () => { close(); pickMap(); };
      $("#mpb", box).onclick = async () => { close(); await flush(); if (!D.id) return toast("Pose d'abord quelque chose sur la map", true); addToPlaybook("strat", D.id, D.title || `Strat ${D.map}`); };
      $("#mdup", box)?.addEventListener("click", () => act(async () => {
        await flush();
        const n = ok(await sb.from("ph_strats").insert({ map: D.map, side: D.side, title: `${D.title || "Strat"} (copie)`.slice(0, 80), notes: D.notes || null, comp_id: D.comp_id, steps: D.steps }).select("id").single());
        close(); S.stratDraft = null; location.hash = `#/strat/${n.id}`;
      }, "Strat dupliquée"));
      $("#mdel", box)?.addEventListener("click", () => { close(); confirmModal("Supprimer cette strat ?", D.title || D.map, "Supprimer", async () => {
        clearTimeout(timer); D.dirty = false; S.editFlush = null;
        ok(await sb.from("ph_strats").delete().eq("id", D.id));
        S.stratDraft = null; toast("Strat supprimée"); location.hash = back;
      }); });
    });
    bindBoard();
  }
  const setTool = (t) => {
    haptic(8); D.sel = null;
    if (t === "info") D.panel = D.panel === "info" ? null : "info";
    else { D.tool = D.tool === t && t !== "move" ? "move" : t; D.panel = null; }
    refresh();
  };

  function bindSteps() {
    $$("[data-step]", el).forEach((b) => b.onclick = () => { const i = +b.dataset.step; stopPlay(); if (i === D.step) return stepMenu(i); goStep(i); });
    $("#addStep", el)?.addEventListener("click", () => {
      stopPlay();
      change(() => {
        const cur = step();
        // mêmes identifiants : les éléments glissent d'une étape à l'autre en lecture
        D.steps.splice(D.step + 1, 0, { id: uid(), name: ["Setup", "Exec", "Post-plant", "Retake"][D.steps.length] || `Étape ${D.steps.length + 1}`, objs: JSON.parse(JSON.stringify(cur.objs)) });
        D.step++; D.sel = null;
      });
    });
  }

  function bindPanel() {
    const P = $("#panel", el); if (!P) return;
    const o = selObj();
    $("[data-close-panel]", P)?.addEventListener("click", () => { D.sel = null; D.panel = null; refresh(); });
    $("#odel", P)?.addEventListener("click", () => change(() => { step().objs = step().objs.filter((x) => x.id !== D.sel); D.sel = null; }));
    $("#odup", P)?.addEventListener("click", () => change(() => { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); if (c.pts) c.pts = c.pts.map(([x, y]) => [x + 20, y + 20]); else { c.x += 20; c.y += 20; } step().objs.push(c); D.sel = c.id; }));
    $$("[data-foe]", P).forEach((b) => b.onclick = () => change(() => { o.foe = b.dataset.foe === "1"; }));
    $("#omember", P)?.addEventListener("change", (ev) => change(() => { o.member = ev.target.value || null; }));
    $$("[data-k]", P).forEach((b) => b.onclick = () => change(() => {
      const k = b.dataset.k;
      if (!k) { o.size = null; return; }
      const base = abilitySize(o.ab);
      o.size = base && base.k === k ? base : k === "circle" ? { k, r: 4, est: true } : k === "line" ? { k, len: 10, est: true } : { k, len: 15, w: 4, est: true };
    }));
    $$("[data-sz]", P).forEach((r) => {
      r.oninput = () => { if (!D.typing) { D.undo.push(snap()); D.redo = []; D.typing = true; } o.size[r.dataset.sz] = +r.value; r.nextElementSibling.textContent = `${r.value} m`; redrawObj(o); save(); };
      r.onchange = () => { D.typing = false; };
    });
    $$("[data-ocol]", P).forEach((b) => b.onclick = () => change(() => { o.color = b.dataset.ocol; }));
    $$("[data-col]", P).forEach((b) => b.onclick = () => { D.color = b.dataset.col; $$("[data-col]", P).forEach((x) => x.classList.toggle("on", x === b)); });
    $$("[data-arrow]", P).forEach((b) => b.onclick = () => { D.arrow = b.dataset.arrow === "1"; $$("[data-arrow]", P).forEach((x) => x.classList.toggle("on", x === b)); });
    const tadd = () => { const v = $("#ttext", P).value.trim(); if (v) addObj({ t: "text", text: v, color: D.color }); };
    $("#tadd", P)?.addEventListener("click", tadd);
    $("#ttext", P)?.addEventListener("keydown", (e) => { if (e.key === "Enter") tadd(); });
    $("#scomp", P)?.addEventListener("change", (ev) => change(() => { D.comp_id = ev.target.value || null; if (D.comp_id) D.agFilter = "comp"; }));
    const sn = $("#snotes", P);
    if (sn) { sn.oninput = () => { if (!D.typing) { D.undo.push(snap()); D.redo = []; D.typing = true; } step().note = sn.value; save(); }; sn.onblur = () => { D.typing = false; }; }
  }

  // Barre d'agents : toucher un agent = poser son pion + afficher ses utils ; glisser = poser où on lâche
  function bindAgents() {
    const F = $("#agents", el);
    $$("[data-agf]", F).forEach((b) => b.onclick = () => { D.agFilter = b.dataset.agf; $("#agents", el).innerHTML = agentsHTML(); bindAgents(); });
    $("#foeSw", F).onclick = () => { D.foe = !D.foe; $("#agents", el).innerHTML = agentsHTML(); bindAgents(); };
    $("#abClose", F)?.addEventListener("click", () => { D.abAgent = null; $("#agents", el).innerHTML = agentsHTML(); bindAgents(); });
    const pawn = (b) => () => ({ t: "agent", agent: b.dataset.agent || b.dataset.put, member: b.dataset.mem || null, foe: D.foe });
    $$("[data-agent]", F).forEach((b) => {
      const make = pawn(b);
      b.onclick = () => {
        haptic(10);
        if (D.abAgent !== b.dataset.agent) { D.abAgent = b.dataset.agent; $("#agents", el).innerHTML = agentsHTML(); bindAgents(); }
        else addObj(make());
      };
      b.onpointerdown = (e) => dragFromPalette(e, b, make);
      b.oncontextmenu = (e) => e.preventDefault();
    });
    $$("[data-put]", F).forEach((b) => { const make = pawn(b); b.onclick = () => { haptic(10); addObj(make()); }; b.onpointerdown = (e) => dragFromPalette(e, b, make); b.oncontextmenu = (e) => e.preventDefault(); });
    $$("[data-ab]", F).forEach((b) => {
      const make = () => ({ t: "ability", agent: b.dataset.abagent, ab: b.dataset.ab, icon: b.dataset.abic, size: abilitySize(b.dataset.ab), rot: D.side === "def" ? 180 : 0, foe: D.foe });
      b.onclick = () => { haptic(10); addObj(make()); };
      b.onpointerdown = (e) => dragFromPalette(e, b, make);
      b.oncontextmenu = (e) => e.preventDefault();
    });
    const s = $("#agStrip", F);
    s.onwheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { s.scrollLeft += e.deltaY; e.preventDefault(); } };
    const on = $(".ag-tile.on", s); if (on) on.scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  function stepMenu(i) {
    const s = D.steps[i];
    openModal(`Étape ${i + 1}`, `<label class="field">Nom<input class="input" id="sname" maxlength="24" value="${esc(s.name)}"></label>
      <div class="pp-list" style="margin-top:12px">
        ${i > 0 ? `<button class="pp" id="sleft">${icon("back")}<span class="grow">Avancer d'un cran</span></button>` : ""}
        ${D.steps.length > 1 ? `<button class="pp danger" id="sdel">${icon("trash")}<span class="grow">Supprimer l'étape</span></button>` : ""}
      </div><button class="btn primary block" id="sok" style="margin-top:12px">OK</button>`, (box, close) => {
      $("#sok", box).onclick = () => { const v = $("#sname", box).value.trim(); close(); if (v && v !== s.name) change(() => { s.name = v; }); };
      $("#sleft", box)?.addEventListener("click", () => { close(); change(() => { D.steps.splice(i - 1, 0, D.steps.splice(i, 1)[0]); D.step = i - 1; }); });
      $("#sdel", box)?.addEventListener("click", () => { close(); change(() => { D.steps.splice(i, 1); D.step = Math.max(0, i - 1); D.sel = null; }); });
    });
  }

  function dragFromPalette(ev, src, make) {
    if (ev.button > 0) return;
    const x0 = ev.clientX, y0 = ev.clientY, touch = ev.pointerType !== "mouse";
    let ghost = null, armed = !touch;
    const hold = touch ? setTimeout(() => { armed = true; haptic(15); begin(ev); }, 220) : null;
    const begin = (e) => {
      if (ghost) return;
      const img = src.querySelector("img"); if (!img) return;
      ghost = document.createElement("img"); ghost.src = img.src; ghost.className = "drag-ghost"; document.body.appendChild(ghost); document.body.classList.add("dragging"); move2(e);
    };
    const move2 = (e) => { ghost.style.transform = `translate(${e.clientX - 32}px, ${e.clientY - 32}px)`; };
    const mv = (e) => {
      const far = Math.hypot(e.clientX - x0, e.clientY - y0) > 7;
      if (!armed) { if (far) cleanup(); return; }
      if (!ghost && far) begin(e);
      if (ghost) { e.preventDefault(); move2(e); }
    };
    const up = (e) => {
      if (ghost) {
        ghost.hidden = true; const over = document.elementFromPoint(e.clientX, e.clientY);
        cleanup(); const k = (ce) => { ce.stopPropagation(); ce.preventDefault(); }; window.addEventListener("click", k, true); setTimeout(() => window.removeEventListener("click", k, true), 60);
        if (over && over.closest("#board")) { haptic(12); addObj(make(), toSvg(e)); }
      } else cleanup();
    };
    const block = (e) => { if (ghost || (armed && touch)) e.preventDefault(); };
    const cleanup = () => {
      clearTimeout(hold); ghost?.remove(); ghost = null; document.body.classList.remove("dragging");
      window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cleanup); window.removeEventListener("touchmove", block);
    };
    window.addEventListener("pointermove", mv, { passive: false }); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", cleanup); window.addEventListener("touchmove", block, { passive: false });
  }

  // Plateau : déplacer, tourner, dessiner, gommer, zoomer (molette / pincer), faire glisser la vue
  // Plateau : déplacer, tourner, dessiner, zoomer (molette / pincer), faire glisser la vue
  function bindBoard() {
    const b = board();
    const pts = new Map();
    let mode = null, target = null, start = null, orig = null, moved = false, path = null, pinch = null;
    b.onpointerdown = (e) => {
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [p1, p2] = [...pts.values()];
        if (mode === "move" && moved && target) { if (target.pts) target.pts = orig; else Object.assign(target, orig); redrawObj(target); }
        if (mode === "draw") { $("#live", b).innerHTML = ""; path = null; }
        pinch = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y), s: D.view.s, mid: toSvg({ clientX: (p1.x + p2.x) / 2, clientY: (p1.y + p2.y) / 2 }) };
        mode = "pinch"; return;
      }
      const p = toSvg(e); start = { p, cx: e.clientX, cy: e.clientY, view: { ...D.view } }; moved = false;
      const rot = e.target.closest("[data-rot]"), g = e.target.closest("[data-ob]");
      if (rot) { mode = "rotate"; target = selObj(); D.undo.push(snap()); D.redo = []; return; }
      if (D.tool === "erase" && g) { const id = g.dataset.ob; haptic(10); change(() => { step().objs = step().objs.filter((o) => o.id !== id); if (D.sel === id) D.sel = null; }); mode = null; return; }
      if (D.tool === "draw" && e.button !== 1) { mode = "draw"; path = [[Math.round(p.x), Math.round(p.y)]]; return; }
      if (g && e.button !== 1) { mode = "move"; target = step().objs.find((o) => o.id === g.dataset.ob); orig = target.pts ? target.pts.map((q) => [...q]) : { x: target.x, y: target.y }; return; }
      mode = "pan";
    };
    b.onpointermove = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === "pinch") {
        if (pts.size < 2) return;
        const [p1, p2] = [...pts.values()], d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        D.view.s = pinch.s * d / pinch.d; clampView();
        const { r, k } = geo(), mx = (p1.x + p2.x) / 2 - r.left - r.width / 2, my = (p1.y + p2.y) / 2 - r.top - r.height / 2;
        D.view.cx = pinch.mid.x - mx / k; D.view.cy = pinch.mid.y - my / k; clampView(); applyView(); return;
      }
      if (!mode) return;
      if (Math.hypot(e.clientX - start.cx, e.clientY - start.cy) > 4) moved = true;
      if (mode === "pan") { if (!moved) return; const { k } = geo(); D.view.cx = start.view.cx - (e.clientX - start.cx) / k; D.view.cy = start.view.cy - (e.clientY - start.cy) / k; clampView(); applyView(); return; }
      const p = toSvg(e);
      if (mode === "draw") {
        const last = path[path.length - 1];
        if (Math.hypot(p.x - last[0], p.y - last[1]) > 5 / D.view.s) path.push([Math.round(p.x), Math.round(p.y)]);
        $("#live", b).innerHTML = `<path d="${path.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join("")}" class="stroke" style="--c:${D.color}" ${D.arrow ? 'marker-end="url(#arr)"' : ""}/>`;
        return;
      }
      if (mode === "move" && moved) {
        const dx = p.x - start.p.x, dy = p.y - start.p.y;
        if (target.pts) target.pts = orig.map(([x, y]) => [Math.round(x + dx), Math.round(y + dy)]);
        else { target.x = Math.round(orig.x + dx); target.y = Math.round(orig.y + dy); }
        redrawObj(target); return;
      }
      if (mode === "rotate") { target.rot = Math.round(Math.atan2(p.y - target.y, p.x - target.x) * 180 / Math.PI); redrawObj(target); }
    };
    const end = (e) => {
      pts.delete(e.pointerId);
      if (mode === "pinch") { if (!pts.size) mode = null; return; }
      const m = mode; mode = null;
      if (m === "draw") {
        $("#live", b).innerHTML = "";
        if (path && path.length > 1) { const pp = path.filter((q, i) => i === 0 || i === path.length - 1 || i % 2 === 0); change(() => { step().objs.push({ id: uid(), t: "draw", pts: pp, color: D.color, arrow: D.arrow }); }); }
        path = null; return;
      }
      if (m === "move") {
        if (moved) {
          const now = target.pts ? target.pts : { x: target.x, y: target.y };
          if (target.pts) target.pts = orig; else Object.assign(target, orig);
          change(() => { if (target.pts) target.pts = now; else Object.assign(target, now); D.sel = target.id; });
        } else { D.sel = D.sel === target.id ? null : target.id; refresh(); }
        return;
      }
      if (m === "rotate") { save(); refresh(); return; }
      if (m === "pan" && !moved && D.sel) { D.sel = null; refresh(); }
    };
    b.onpointerup = end; b.onpointercancel = end;
    b.onwheel = (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e); };
  }

  const undo = () => { if (!D.undo.length) return; D.redo.push(snap()); restore(D.undo.pop()); D.typing = false; save(); paint(); };
  const redo = () => { if (!D.redo.length) return; D.undo.push(snap()); restore(D.redo.pop()); D.typing = false; save(); paint(); };
  S.stratKeys && document.removeEventListener("keydown", S.stratKeys);
  S.stratKeys = (e) => {
    if (!location.hash.startsWith("#/strat/") || $(".modal-bg")) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !typing) { e.preventDefault(); redo(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === "Delete" || e.key === "Backspace") && D.sel) change(() => { step().objs = step().objs.filter((x) => x.id !== D.sel); D.sel = null; });
    if (e.key === "Escape") { D.sel = null; D.panel = null; D.tool = "move"; refresh(); }
    if (e.key === " ") { e.preventDefault(); togglePlay(); }
    if (/^[1-9]$/.test(e.key) && +e.key <= D.steps.length) { stopPlay(); goStep(+e.key - 1); }
    if (e.key === "ArrowRight" && D.step < D.steps.length - 1) { stopPlay(); goStep(D.step + 1); }
    if (e.key === "ArrowLeft" && D.step > 0) { stopPlay(); goStep(D.step - 1); }
    if (e.key.toLowerCase() === "f") { D.view = { cx: 500, cy: 500, s: 1 }; applyView(); }
    const t = { v: "move", d: "draw", e: "erase", t: "text", i: "info" }[e.key.toLowerCase()];
    if (t) setTool(t);
  };
  document.addEventListener("keydown", S.stratKeys);
  paint();
}


// ---------- Onglets de la section Strats ----------
function stratsNav(cur) {
  const T = [["strats", "#/strats", "map", "Strats"], ["compos", "#/compos", "layers", "Compos"], ["playbook", "#/playbook", "book", "Playbook"]];
  return `<nav class="st-nav">${T.map(([k, h, ic, l]) => `<a href="${h}" class="${cur === k ? "on" : ""}">${icon(ic)}<span>${l}</span></a>`).join("")}</nav>`;
}

// ============================================================
//  COMPOS : une carte par map
// ============================================================
async function pageComposGrid(el) {
  const { comps, A } = await loadStratData();
  S.cgFilter ||= "all"; S.cgQ ??= "";
  const filled = (c) => (c.slots || []).filter((x) => x.agent).length;
  const byMap = Object.fromEntries(MAPS.map((m) => [m, comps.filter((c) => c.map === m).sort((a, b) => filled(b) - filled(a) || (b.updated_at || "").localeCompare(a.updated_at || ""))]));
  const complete = MAPS.filter((m) => byMap[m].some((c) => filled(c) === 5)).length;
  const allTags = [...new Set(comps.flatMap((c) => c.tags || []))].sort((a, b) => a.localeCompare(b));
  if (S.cgStyle && !allTags.includes(S.cgStyle)) S.cgStyle = null;

  el.innerHTML = `${stratsNav("compos")}
    <div class="page-head row between"><h1>Compos</h1><div class="row" style="gap:8px">${comps.length > 1 ? `<button class="btn sm" id="cgCmp">${icon("columns")} Comparer</button>` : ""}<a class="btn primary sm" href="#/compo/new">${icon("plus")} Compo</a></div></div>
    <div class="cg-progress"><div class="cg-bar"><i style="width:${Math.round(complete / MAPS.length * 100)}%"></i></div><span><b>${complete}</b> / ${MAPS.length} maps avec une compo complète</span></div>
    <div class="cg-filters">
      <label class="st-search">${icon("search")}<input id="cgq" placeholder="Chercher une map" value="${esc(S.cgQ)}" autocomplete="off"></label>
      <div class="seg sm"><button data-cgf="all" class="${S.cgFilter === "all" ? "on" : ""}">Toutes</button><button data-cgf="with" class="${S.cgFilter === "with" ? "on" : ""}">Avec compo</button><button data-cgf="without" class="${S.cgFilter === "without" ? "on" : ""}">Sans compo</button></div>
      ${allTags.length ? `<div class="cg-stylefilter"><button data-cgs="" class="${!S.cgStyle ? "on" : ""}">Toutes étiquettes</button>${allTags.map((t) => `<button data-cgs="${esc(t)}" class="${S.cgStyle === t ? "on" : ""}" style="--sc:${tagColor(t)}"><i class="rdot" style="--rc:${tagColor(t)}"></i>${esc(t)}</button>`).join("")}</div>` : ""}
    </div>
    <div class="cg-grid" id="cgGrid"></div>`;

  const draw = () => {
    const q = S.cgQ.trim().toLowerCase();
    const hasStyle = (c) => !S.cgStyle || (c.tags || []).includes(S.cgStyle);
    const maps = MAPS.filter((m) => (!q || m.toLowerCase().includes(q)) && (S.cgFilter === "all" || (S.cgFilter === "with" ? byMap[m].length : !byMap[m].length)) && (!S.cgStyle || byMap[m].some(hasStyle)));
    const free = comps.filter((c) => !c.map && (!q || (c.name || "compo").toLowerCase().includes(q)) && S.cgFilter !== "without" && hasStyle(c));
    const styleRow = (c) => compTagsHTML(c);
    $("#cgGrid", el).innerHTML = `<a class="cg-card cg-add" href="#/compo/new"><span class="cg-plus">${icon("plus")}</span><b>Ajouter une compo</b><span class="tiny muted">Avec ou sans map</span></a>
      ${free.map((c) => { const n = filled(c), slots = [0, 1, 2, 3, 4].map((i) => (c.slots || [])[i] || {});
        return `<a class="cg-card" href="#/compo/${c.id}">
          <div class="cg-top nomap" style="--g1:${ROLE_COLOR[agentOf(A, slots[0].agent).role] || "#333"};--g2:${ROLE_COLOR[agentOf(A, slots[2].agent).role] || "#222"}"><span class="cg-nomap">Sans map</span><span class="cg-count ${n === 5 ? "full" : ""}">${n}/5</span></div>
          <div class="cg-body"><div class="row between" style="gap:8px"><b class="cg-name ellipsis">${esc(c.name || "Compo")}</b><span class="tiny muted">${relDay(c.updated_at || Date.now())}</span></div>
            <div class="cg-agents">${slots.map((x) => { const a = agentOf(A, x.agent); return `<span class="cga" style="--rc:${ROLE_COLOR[a.role] || "var(--line2)"}" title="${esc(x.agent || "—")}">${x.agent ? `<img src="${esc(a.icon || "")}" alt="" loading="lazy">` : "<em></em>"}</span>`; }).join("")}</div>${styleRow(c)}</div></a>`; }).join("")}
      ${maps.map((m) => {
        const list = byMap[m], c = list[0], n = c ? filled(c) : 0;
        const slots = c ? [0, 1, 2, 3, 4].map((i) => (c.slots || [])[i] || {}) : [];
        return `<button class="cg-card" data-cgmap="${m}">
          <div class="cg-top" ${mapBgHD(A, m, 720)}>
            <span class="cg-count ${n === 5 ? "full" : ""}">${n}/5</span>
            ${list.length > 1 ? `<span class="cg-more">${list.length} compos</span>` : ""}
          </div>
          <div class="cg-body">
            <div class="row between" style="gap:8px"><b class="cg-name">${m}</b>${c ? `<span class="tiny muted">${relDay(c.updated_at || Date.now())}</span>` : '<span class="tiny dim">Pas de compo</span>'}</div>
            ${c ? `<div class="ellipsis small muted" style="margin-top:4px">${esc(c.name || "Compo")}</div>
              <div class="cg-agents">${slots.map((x) => { const a = agentOf(A, x.agent), mb = x.member ? member(x.member) : null;
                return `<span class="cga" style="--rc:${ROLE_COLOR[a.role] || "var(--line2)"}" title="${esc(x.agent || "—")}${mb ? ` · ${esc(mb.display_name)}` : ""}">${x.agent ? `<img src="${esc(a.icon || "")}" alt="" loading="lazy">` : "<em></em>"}</span>`; }).join("")}</div>${styleRow(c)}` : ""}
          </div></button>`;
      }).join("")}`;
    $$("[data-cgmap]", el).forEach((b) => b.onclick = () => {
      const m = b.dataset.cgmap, list = byMap[m];
      if (!list.length) return (location.hash = `#/compo/new?map=${m}`);
      if (list.length === 1) return (location.hash = `#/compo/${list[0].id}`);
      openModal(`Compos · ${m}`, `<div class="stack">${list.map((c) => `<a class="comp-pick" href="#/compo/${c.id}"><b class="ellipsis">${esc(c.name || c.map)}</b>${compMiniHTML(c, A)}</a>`).join("")}
        <a class="btn block" href="#/compo/new?map=${m}">${icon("plus")} Nouvelle compo sur ${m}</a></div>`, (box, close) => $$("a", box).forEach((a) => a.addEventListener("click", close)));
    });
  };
  draw();
  $("#cgCmp", el)?.addEventListener("click", () => openComparePicker());
  $("#cgq", el).oninput = (e) => { S.cgQ = e.target.value; draw(); };
  $$("[data-cgf]", el).forEach((b) => b.onclick = () => { S.cgFilter = b.dataset.cgf; $$("[data-cgf]", el).forEach((x) => x.classList.toggle("on", x === b)); draw(); });
  $$("[data-cgs]", el).forEach((b) => b.onclick = () => { S.cgStyle = b.dataset.cgs || null; $$("[data-cgs]", el).forEach((x) => x.classList.toggle("on", x === b)); haptic(8); draw(); });
}

// ============================================================
//  PLAYBOOK : pages de texte reliées aux strats, compos et agents
// ============================================================
const PB_COLORS = ["#f4f4f4", "#8fd6b0", "#f07a7a", "#e8c97a", "#7fb2f0", "#a99cf0"];
const PB_TAGS = new Set(["P", "DIV", "BR", "H1", "H2", "H3", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SPAN", "FONT", "UL", "OL", "LI", "BLOCKQUOTE", "HR", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "A"]);
const PB_DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH", "TEMPLATE", "NOSCRIPT", "IMG", "VIDEO", "AUDIO", "FORM", "INPUT", "BUTTON", "TEXTAREA", "SELECT", "LINK", "META"]);

// Nettoyage : seules les balises et attributs utiles au playbook sont gardés (pas de script possible)
function pbSanitize(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) return;
      if (n.nodeType !== 1) { n.remove(); return; }
      const tag = n.tagName;
      if (PB_DROP.has(tag)) { n.remove(); return; }
      // bloc inséré (agent / strat / compo) : on ne garde que son type et sa référence
      if (n.classList?.contains("pb-embed")) {
        const kind = n.getAttribute("data-kind"), ref = n.getAttribute("data-ref") || "";
        if (!/^(agent|strat|compo)$/.test(kind) || !/^[\w\- /.']{1,60}$/.test(ref)) { n.remove(); return; }
        const e = doc.createElement(kind === "agent" ? "span" : "div");
        e.className = "pb-embed"; e.setAttribute("data-kind", kind); e.setAttribute("data-ref", ref); e.setAttribute("contenteditable", "false");
        n.replaceWith(e); return;
      }
      if (!PB_TAGS.has(tag)) { walk(n); n.replaceWith(...n.childNodes); return; }
      const keep = {};
      if (tag === "A") { const h = n.getAttribute("href") || ""; if (/^(https?:\/\/|#\/)/i.test(h)) { keep.href = h; if (/^https?:/i.test(h)) { keep.target = "_blank"; keep.rel = "noopener"; } } }
      const col = (n.style?.color || n.getAttribute("color") || "").trim();
      if ((tag === "SPAN" || tag === "FONT") && col) { const ok2 = PB_COLORS.find((c) => c === col.toLowerCase() || hexToRgb(c) === col.replace(/\s/g, "")); if (ok2) keep.style = `color:${ok2}`; }
      if ((tag === "UL") && n.classList.contains("pb-check")) keep.class = "pb-check";
      if (tag === "LI" && n.getAttribute("data-done") === "1") keep["data-done"] = "1";
      if ((tag === "TD" || tag === "TH") && /^\d$/.test(n.getAttribute("colspan") || "")) keep.colspan = n.getAttribute("colspan");
      [...n.attributes].forEach((a) => n.removeAttribute(a.name));
      Object.entries(keep).forEach(([k, v]) => n.setAttribute(k, v));
      if (tag === "FONT") { const sp = doc.createElement("span"); if (keep.style) sp.setAttribute("style", keep.style); sp.append(...n.childNodes); n.replaceWith(sp); walk(sp); return; }
      walk(n);
    });
  };
  const root = doc.body.firstElementChild; walk(root);
  return root.innerHTML;
}
const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`; };
const pbRefs = (html) => {
  const out = [], seen = new Set();
  html.replace(/data-kind="(strat|compo|agent)" data-ref="([^"]+)"/g, (_, k, r) => { const key = k + r; if (!seen.has(key)) { seen.add(key); out.push({ kind: k, id: r }); } });
  return out;
};
const pbText = (html) => { const d = document.createElement("div"); d.innerHTML = html; d.querySelectorAll(".pb-embed").forEach((e) => e.textContent = ` [${e.dataset.kind}] `); return (d.textContent || "").replace(/\s+/g, " ").trim(); };

// Remplit les blocs insérés avec les données à jour
function pbHydrate(root, ctx) {
  const { A, strats, comps } = ctx;
  root.querySelectorAll(".pb-embed").forEach((e) => {
    const k = e.dataset.kind, r = e.dataset.ref;
    e.setAttribute("contenteditable", "false");
    if (k === "agent") {
      const a = agentOf(A, r);
      e.innerHTML = `${a.icon ? `<img src="${esc(a.icon)}" alt="">` : ""}<span>${esc(a.name || r)}</span>`;
      e.style.setProperty("--rc", ROLE_COLOR[a.role] || "#555");
    } else if (k === "strat") {
      const s = strats.find((x) => x.id === r), mm = s ? mapOf(A, s.map) : {};
      e.innerHTML = s ? `<a class="pb-card" href="#/strat/${s.id}"><span class="pb-thumb">${mm.minimap ? `<img src="${esc(mm.minimap)}" alt="">` : ""}${stratThumb(s)}</span>
        <span class="pb-info"><span class="pb-kind">${icon("map")} Strat</span><b class="ellipsis">${esc(s.title || "Sans titre")}</b>
        <span class="sr-meta"><span class="side-badge ${s.side}">${s.side === "def" ? "DEF" : "ATK"}</span><span>${esc(s.map)}</span><span>${s.nsteps ?? (s.steps || []).length} étapes</span></span></span>${icon("chevron", "rot dim")}</a>`
        : `<span class="pb-missing">Strat supprimée</span>`;
    } else if (k === "compo") {
      const c = comps.find((x) => x.id === r);
      e.innerHTML = c ? `<a class="pb-card comp" href="#/compo/${c.id}"><span class="pb-info"><span class="pb-kind">${icon("layers")} Compo · ${esc(c.map || "sans map")}</span><b class="ellipsis">${esc(c.name || c.map || "Compo")}</b></span>${compMiniHTML(c, A)}</a>`
        : `<span class="pb-missing">Compo supprimée</span>`;
    }
  });
}

async function pagePlaybook(el) {
  const [pages, ctx] = await Promise.all([
    sb.from("ph_playbook").select("id,title,category,content,refs,updated_at,created_by").order("updated_at", { ascending: false }).then(ok),
    loadStratData(),
  ]);
  S.pbCat ??= null; S.pbQ ??= "";
  const cats = [...new Set(["Général", ...pages.map((p) => p.category)])];
  const count = (c) => pages.filter((p) => p.category === c).length;
  el.innerHTML = `${stratsNav("playbook")}
    <div class="page-head row between"><h1>Playbook</h1><a class="btn primary sm" href="#/playbook/new">${icon("plus")} Page</a></div>
    <div class="st-layout">
      <aside class="strat-filter">
        <label class="st-search">${icon("search")}<input id="pbq" placeholder="Chercher dans le playbook" value="${esc(S.pbQ)}" autocomplete="off"></label>
        <div class="st-maps">
          <button class="st-map ${!S.pbCat ? "on" : ""}" data-pbc=""><span class="grow">Toutes les pages</span><i>${pages.length}</i></button>
          ${cats.map((c) => `<button class="st-map ${S.pbCat === c ? "on" : ""}" data-pbc="${esc(c)}">${icon("book")}<span class="grow">${esc(c)}</span>${count(c) ? `<i>${count(c)}</i>` : ""}</button>`).join("")}
        </div>
      </aside>
      <section class="st-list" id="pbList"></section>
    </div>`;
  const draw = () => {
    const q = S.pbQ.trim().toLowerCase();
    const list = pages.filter((p) => (!S.pbCat || p.category === S.pbCat) && (!q || `${p.title} ${pbText(p.content)}`.toLowerCase().includes(q)));
    const groups = S.pbCat ? [[S.pbCat, list]] : cats.map((c) => [c, list.filter((p) => p.category === c)]).filter(([, l]) => l.length);
    $("#pbList", el).innerHTML = groups.length ? groups.map(([c, l]) => `<div class="st-group"><div class="st-ghead">${icon("book")}<b>${esc(c)}</b><span class="tiny muted">${l.length}</span><span class="grow"></span><a class="btn ghost sm" href="#/playbook/new?cat=${encodeURIComponent(c)}">${icon("plus")}</a></div>
      <div class="st-rows">${l.map((p) => {
        const refs = p.refs || [], ns = refs.filter((r) => r.kind === "strat").length, nc = refs.filter((r) => r.kind === "compo").length, txt = pbText(p.content).slice(0, 140);
        return `<a class="srow" href="#/playbook/${p.id}"><span class="pb-ico">${icon("book")}</span>
          <span class="sr-main"><b class="ellipsis">${esc(p.title || "Sans titre")}</b>${txt ? `<span class="pb-snip ellipsis">${esc(txt)}</span>` : ""}
            <span class="sr-meta">${ns ? `<span>${icon("map")} ${ns}</span>` : ""}${nc ? `<span>${icon("layers")} ${nc}</span>` : ""}<span>${relDay(p.updated_at)}</span>${p.created_by && member(p.created_by) ? `<span>${esc(member(p.created_by).display_name)}</span>` : ""}</span></span>
          ${icon("chevron", "rot dim")}</a>`;
      }).join("")}</div></div>`).join("")
      : `<div class="card empty"><b>${q ? "Aucun résultat" : "Playbook vide"}</b><span class="small muted">Plans de jeu, règles d'équipe, setups par map : avec tes strats et compos dedans.</span><a class="btn sm" style="margin-top:12px" href="#/playbook/new">${icon("plus")} Première page</a></div>`;
  };
  draw();
  $("#pbq", el).oninput = (e) => { S.pbQ = e.target.value; draw(); };
  $$("[data-pbc]", el).forEach((b) => b.onclick = () => { S.pbCat = b.dataset.pbc || null; route(); });
  void ctx;
}

async function pagePlaybookEdit(el, id, preCat) {
  const isNew = id === "new";
  const [rows, ctx] = await Promise.all([
    isNew ? Promise.resolve([]) : sb.from("ph_playbook").select("*").eq("id", id).then(ok),
    loadStratData(),
  ]);
  const pg = rows[0];
  if (!isNew && !pg) { el.innerHTML = `<a class="btn ghost sm" href="#/playbook">${icon("back")} Playbook</a><div class="card empty" style="margin-top:12px"><b>Page introuvable</b></div>`; return; }
  const cats = [...new Set(["Général", ...(await sb.from("ph_playbook").select("category").then(ok).catch(() => [])).map((r) => r.category)])];
  const P = { id: pg?.id || null, title: pg?.title || "", category: pg?.category || (preCat ? decodeURIComponent(preCat) : S.pbCat || "Général"), dirty: false, status: pg ? "saved" : "new" };
  if (!cats.includes(P.category)) cats.push(P.category);

  el.innerHTML = `
    <div class="pb-top">
      <a class="btn icon ghost" href="#/playbook" aria-label="Playbook">${icon("back")}</a>
      <span class="grow"></span>
      <span id="pbstatus" class="save-dot"></span>
      ${P.id ? `<button class="btn icon ghost" id="pbmore" title="Plus">${icon("dots")}</button>` : ""}
    </div>
    <input class="pb-title" id="pbt" maxlength="120" value="${esc(P.title)}" placeholder="NOUVELLE PAGE">
    <div class="pb-meta">
      <span class="small muted">Rangée dans</span>
      <select class="input sm" id="pbcat">${cats.map((c) => `<option ${c === P.category ? "selected" : ""}>${esc(c)}</option>`).join("")}<option value="__new">+ Nouvelle catégorie…</option></select>
      <span class="small" id="pbhint"></span>
    </div>
    <div class="pb-toolbar" id="pbbar">
      <div class="pb-tgroup">
        <button data-cmd="undo" title="Annuler">${icon("undo")}</button><button data-cmd="redo" title="Rétablir">${icon("redo")}</button>
      </div>
      <div class="pb-tgroup"><select id="pbblock" title="Style du paragraphe"><option value="p">Texte</option><option value="h1">Titre 1</option><option value="h2">Titre 2</option><option value="h3">Titre 3</option></select></div>
      <div class="pb-tgroup">
        <button data-cmd="bold" title="Gras (Ctrl+B)">${icon("bold")}</button><button data-cmd="italic" title="Italique (Ctrl+I)">${icon("italic")}</button>
        <button data-cmd="underline" title="Souligné (Ctrl+U)">${icon("underline")}</button><button data-cmd="strikeThrough" title="Barré">${icon("strike")}</button>
        <button id="pbcolor" title="Couleur">${icon("palette")}</button>
      </div>
      <div class="pb-tgroup">
        <button data-cmd="insertUnorderedList" title="Liste">${icon("listUl")}</button><button data-cmd="insertOrderedList" title="Liste numérotée">${icon("listOl")}</button>
        <button id="pbcheck" title="Cases à cocher">${icon("checklist")}</button>
      </div>
      <div class="pb-tgroup">
        <button id="pbquote" title="Citation">${icon("quote")}</button><button data-cmd="insertHorizontalRule" title="Séparateur">${icon("hr")}</button>
        <button id="pbtable" title="Tableau">${icon("table")}</button><button id="pblink" title="Lien">${icon("link")}</button>
      </div>
      <div class="pb-tgroup pb-insert"><span>Insérer</span>
        <button id="insAgent">${icon("user")} Agent</button><button id="insStrat">${icon("map")} Strat</button><button id="insComp">${icon("layers")} Compo</button>
      </div>
    </div>
    <div class="pb-doc" id="pbdoc" contenteditable="true" spellcheck="true" data-ph="Écris ici… titres, listes, et insère tes agents, strats et compos avec la barre au-dessus."></div>`;

  const doc = $("#pbdoc", el);
  doc.innerHTML = pbSanitize(pg?.content || "");
  pbHydrate(doc, ctx);
  try { document.execCommand("styleWithCSS", false, true); document.execCommand("defaultParagraphSeparator", false, "p"); } catch (_) {}

  // --- sauvegarde auto ---
  let timer = null;
  const setStatus = () => {
    const s = $("#pbstatus", el); if (!s) return;
    s.className = `save-dot ${P.status}`;
    s.innerHTML = P.status === "saved" ? icon("check") : P.status === "error" ? icon("x") : "";
    $("#pbhint", el).textContent = P.status === "new" ? "Nouvelle page : elle s'enregistre dès que tu écris" : "";
    $("#pbhint", el).className = `small ${P.status === "new" ? "warn-txt" : ""}`;
  };
  const serialize = () => { const c = doc.cloneNode(true); c.querySelectorAll(".pb-embed").forEach((e) => { e.innerHTML = ""; }); return pbSanitize(c.innerHTML); };
  const save = () => { P.dirty = true; P.status = "saving"; setStatus(); clearTimeout(timer); timer = setTimeout(flush, 900); };
  const flush = async () => {
    clearTimeout(timer); timer = null;
    if (!P.dirty) return;
    const content = serialize();
    if (!P.id && !P.title.trim() && !pbText(content)) { P.dirty = false; P.status = "new"; setStatus(); return; }
    const row = { title: P.title.trim() || null, category: P.category, content, refs: pbRefs(content) };
    P.dirty = false;
    try {
      if (P.id) ok(await sb.from("ph_playbook").update(row).eq("id", P.id));
      else {
        const r = ok(await sb.from("ph_playbook").insert(row).select("id").single());
        P.id = r.id;
        if (location.hash.startsWith("#/playbook/new")) { history.replaceState(null, "", `#/playbook/${r.id}`); S.lastHash = `#/playbook/${r.id}`; }
      }
      P.status = P.dirty ? "saving" : "saved";
    } catch (err) { P.dirty = true; P.status = "error"; toast(friendlyError(err), true); }
    setStatus();
  };
  S.editFlush = flush;
  setStatus();

  $("#pbt", el).oninput = (e) => { P.title = e.target.value; save(); };
  $("#pbcat", el).onchange = (e) => {
    if (e.target.value !== "__new") { P.category = e.target.value; return save(); }
    openModal("Nouvelle catégorie", `<input class="input" id="nc" maxlength="40" placeholder="Ex. Défense, Anti-éco, Règles…"><button class="btn primary block" id="ncok" style="margin-top:12px">Créer</button>`, (box, close) => {
      const okc = () => { const v = $("#nc", box).value.trim(); if (!v) return; close(); P.category = v; const sel = $("#pbcat", el); if (![...sel.options].some((o) => o.value === v)) sel.insertBefore(new Option(v, v), sel.lastElementChild); sel.value = v; save(); };
      $("#ncok", box).onclick = okc; $("#nc", box).onkeydown = (ev) => { if (ev.key === "Enter") okc(); }; setTimeout(() => $("#nc", box).focus(), 50);
    });
    e.target.value = P.category;
  };
  doc.addEventListener("input", save);
  doc.addEventListener("paste", (e) => {
    e.preventDefault();
    const html = e.clipboardData.getData("text/html"), text = e.clipboardData.getData("text/plain");
    document.execCommand("insertHTML", false, html ? pbSanitize(html) : esc(text).replace(/\n/g, "<br>"));
  });

  // Garde la sélection quand on clique dans la barre d'outils
  let range = null;
  const keepSel = () => { const s = getSelection(); if (s.rangeCount && doc.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
  document.addEventListener("selectionchange", keepSel);
  const restoreSel = () => { doc.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
  const exec = (cmd, val = null) => { restoreSel(); document.execCommand(cmd, false, val); save(); syncBar(); };
  const insertHTML = (html) => { restoreSel(); document.execCommand("insertHTML", false, html); pbHydrate(doc, ctx); save(); };
  const syncBar = () => {
    $$("[data-cmd]", el).forEach((b) => { try { b.classList.toggle("on", ["bold", "italic", "underline", "strikeThrough"].includes(b.dataset.cmd) && document.queryCommandState(b.dataset.cmd)); } catch (_) {} });
    const v = (document.queryCommandValue("formatBlock") || "p").toLowerCase().replace(/[<>]/g, "");
    $("#pbblock", el).value = ["h1", "h2", "h3"].includes(v) ? v : "p";
  };
  doc.addEventListener("keyup", syncBar); doc.addEventListener("mouseup", syncBar);
  $("#pbbar", el).addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
  $$("[data-cmd]", el).forEach((b) => b.onclick = () => exec(b.dataset.cmd));
  $("#pbblock", el).onchange = (e) => exec("formatBlock", `<${e.target.value}>`);
  $("#pbquote", el).onclick = () => { const v = (document.queryCommandValue("formatBlock") || "").toLowerCase(); exec("formatBlock", v.includes("blockquote") ? "<p>" : "<blockquote>"); };
  $("#pbcolor", el).onclick = () => openModal("Couleur", `<div class="colors big">${PB_COLORS.map((c) => `<button class="col" data-pc="${c}" style="--c:${c}"></button>`).join("")}</div>`, (box, close) => $$("[data-pc]", box).forEach((b) => b.onclick = () => { close(); exec("foreColor", b.dataset.pc); }));
  $("#pbcheck", el).onclick = () => {
    restoreSel();
    document.execCommand("insertUnorderedList");
    const s = getSelection(); let n = s.anchorNode; while (n && n !== doc && n.nodeName !== "UL") n = n.parentNode;
    if (n && n.nodeName === "UL") n.classList.toggle("pb-check");
    save();
  };
  $("#pbtable", el).onclick = () => insertHTML(`<table><tbody>${[0, 1, 2].map((r) => `<tr>${[0, 1, 2].map(() => (r ? "<td><br></td>" : "<th><br></th>")).join("")}</tr>`).join("")}</tbody></table><p><br></p>`);
  $("#pblink", el).onclick = () => openModal("Lien", `<input class="input" id="lk" placeholder="https://… ou #/strats" autocomplete="off"><button class="btn primary block" id="lkok" style="margin-top:12px">Ajouter</button>`, (box, close) => {
    const go = () => { const v = $("#lk", box).value.trim(); if (!/^(https?:\/\/|#\/)/i.test(v)) return toast("Lien en https:// ou #/", true); close(); exec("createLink", v); };
    $("#lkok", box).onclick = go; $("#lk", box).onkeydown = (ev) => { if (ev.key === "Enter") go(); }; setTimeout(() => $("#lk", box).focus(), 50);
  });
  // Cases à cocher : toucher la case coche/décoche
  doc.addEventListener("click", (e) => {
    const li = e.target.closest("ul.pb-check > li");
    if (li && e.clientX - li.getBoundingClientRect().left < 26) { li.dataset.done = li.dataset.done === "1" ? "" : "1"; if (!li.dataset.done) li.removeAttribute("data-done"); save(); e.preventDefault(); }
    const a = e.target.closest("a.pb-card, .pb-doc a[href^='#/']");
    if (a) { e.preventDefault(); flush(); location.hash = a.getAttribute("href"); }
  });

  // --- insertions ---
  $("#insAgent", el).onclick = () => openModal("Insérer un agent", `<div class="agent-pick">${allAgents(ctx.A).map((a) => `<button class="ap" data-ia="${esc(a.name)}" style="--rc:${ROLE_COLOR[a.role] || "transparent"}">${agentIcon(ctx.A, a.name)}<span class="ellipsis">${esc(a.name)}</span></button>`).join("")}</div>`,
    (box, close) => $$("[data-ia]", box).forEach((b) => b.onclick = () => { close(); insertHTML(`<span class="pb-embed" data-kind="agent" data-ref="${esc(b.dataset.ia)}" contenteditable="false"></span>&nbsp;`); }));
  $("#insStrat", el).onclick = () => openModal("Insérer une strat", ctx.strats.length ? `<div class="pp-list">${ctx.strats.map((s) => `<button class="pp" data-is="${s.id}"><span class="side-badge ${s.side}">${s.side === "def" ? "DEF" : "ATK"}</span><span class="grow ellipsis">${esc(s.title || "Sans titre")}</span><span class="tiny muted">${esc(s.map)}</span></button>`).join("")}</div>` : `<div class="muted small">Aucune strat pour l'instant.</div><a class="btn block" href="#/strat/new" style="margin-top:12px">${icon("plus")} Créer une strat</a>`,
    (box, close) => $$("[data-is]", box).forEach((b) => b.onclick = () => { close(); insertHTML(`<div class="pb-embed" data-kind="strat" data-ref="${b.dataset.is}" contenteditable="false"></div><p><br></p>`); }));
  $("#insComp", el).onclick = () => openModal("Insérer une compo", ctx.comps.length ? `<div class="pp-list">${ctx.comps.map((c) => `<button class="pp" data-ic="${c.id}"><span class="grow ellipsis">${esc(c.name || c.map || "Compo")}</span><span class="tiny muted">${esc(c.map || "sans map")}</span></button>`).join("")}</div>` : `<div class="muted small">Aucune compo pour l'instant.</div><a class="btn block" href="#/compo/new" style="margin-top:12px">${icon("plus")} Créer une compo</a>`,
    (box, close) => $$("[data-ic]", box).forEach((b) => b.onclick = () => { close(); insertHTML(`<div class="pb-embed" data-kind="compo" data-ref="${b.dataset.ic}" contenteditable="false"></div><p><br></p>`); }));

  $("#pbmore", el)?.addEventListener("click", () => openModal(P.title || "Page", `<div class="pp-list"><button class="pp danger" id="pbdel">${icon("trash")}<span class="grow">Supprimer la page</span></button></div>`, (box, close) => {
    $("#pbdel", box).onclick = () => { close(); confirmModal("Supprimer cette page ?", P.title || "", "Supprimer", async () => {
      clearTimeout(timer); P.dirty = false; S.editFlush = null;
      ok(await sb.from("ph_playbook").delete().eq("id", P.id)); toast("Page supprimée"); location.hash = "#/playbook";
    }); };
  }));
  if (isNew) setTimeout(() => $("#pbt", el)?.focus(), 80);
}

// Ajoute une strat ou une compo au playbook (nouvelle page ou page existante)
async function addToPlaybook(kind, refId, label) {
  const pages = await sb.from("ph_playbook").select("id,title,category,content").order("updated_at", { ascending: false }).then(ok).catch(() => []);
  const block = `<div class="pb-embed" data-kind="${kind}" data-ref="${refId}" contenteditable="false"></div><p><br></p>`;
  openModal("Ajouter au playbook", `<div class="pp-list">
      <button class="pp" data-pbadd="__new">${icon("plus")}<span class="grow">Nouvelle page « ${esc(label)} »</span></button>
      ${pages.map((p) => `<button class="pp" data-pbadd="${p.id}">${icon("book")}<span class="grow ellipsis">${esc(p.title || "Sans titre")}</span><span class="tiny muted">${esc(p.category)}</span></button>`).join("")}</div>`, (box, close) => {
    $$("[data-pbadd]", box).forEach((b) => b.onclick = () => act(async () => {
      close();
      if (b.dataset.pbadd === "__new") {
        const content = pbSanitize(block);
        const r = ok(await sb.from("ph_playbook").insert({ title: label.slice(0, 120), category: S.pbCat || "Général", content, refs: pbRefs(content) }).select("id").single());
        location.hash = `#/playbook/${r.id}`;
      } else {
        const p = pages.find((x) => x.id === b.dataset.pbadd), content = pbSanitize(`${p.content || ""}${block}`);
        ok(await sb.from("ph_playbook").update({ content, refs: pbRefs(content) }).eq("id", p.id));
        location.hash = `#/playbook/${p.id}`;
      }
    }, "Ajouté au playbook"));
  });
}



// ============================================================
//  ANALYSE DE COMPO : style déduit des kits des agents
// ============================================================
// Traits par agent, de 0 à 3 (avis de jeu, à ajuster ici si besoin)
// entry : entrée / créer l'espace · flash : aveugler · smoke : nombre de smokes · wall : murs
// deny : bloquer une zone (molly, slow…) · info : repérer · hold : tenir un site · post : post-plant à distance
// retake : reprendre un site · lurk : surveiller un flanc
// Étiquettes choisies par l'équipe (pas de calcul automatique)
const TAG_COLORS = ["#f08a6c", "#7fb2f0", "#8fd6b0", "#a99cf0", "#e8c97a", "#7fd3e8", "#f5a3c7", "#c9ccd1"];
const TAG_SUGGEST = ["Agressive", "Défensive", "Rush", "Contrôle de map", "Retake", "Lurk", "Anti-éco", "Pistol"];
const tagColor = (t) => { let h = 0; for (const ch of t.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return TAG_COLORS[h % TAG_COLORS.length]; };
const tagChip = (t, extra = "") => `<span class="style-chip" style="--sc:${tagColor(t)}" ${extra}>${esc(t)}</span>`;
const compTagsHTML = (c) => (c.tags || []).length ? `<div class="cg-styles">${c.tags.map((t) => tagChip(t)).join("")}</div>` : "";
// Choisir les étiquettes d'une compo : celles déjà utilisées par l'équipe + en créer une
function openTagPicker(current, allTags, onDone) {
  const sel = new Set(current);
  // étiquettes déjà utilisées par l'équipe d'abord, puis les suggestions (toujours proposées)
  const pool = [...new Set([...current, ...allTags, ...TAG_SUGGEST.filter((t) => !allTags.some((x) => x.toLowerCase() === t.toLowerCase()))])];
  openModal("Étiquettes", `<div class="tag-pick" id="tp"></div>
    <div class="row" style="gap:8px;margin-top:12px"><input class="input" id="tnew" maxlength="24" placeholder="Nouvelle étiquette" style="flex:1" autocomplete="off"><button class="btn" id="tadd">${icon("plus")}</button></div>
    <button class="btn primary block" id="tok" style="margin-top:14px">Valider</button>`, (box, close) => {
    const draw = () => {
      $("#tp", box).innerHTML = pool.map((t) => `<button class="tp ${sel.has(t) ? "on" : ""}" data-tg="${esc(t)}" style="--sc:${tagColor(t)}">${sel.has(t) ? icon("check") : ""}${esc(t)}</button>`).join("") || '<span class="small muted">Crée ta première étiquette ci-dessous.</span>';
      $$("[data-tg]", box).forEach((b) => b.onclick = () => { const t = b.dataset.tg; if (sel.has(t)) sel.delete(t); else { if (sel.size >= 8) return toast("8 étiquettes au maximum", true); sel.add(t); } haptic(8); draw(); });
    };
    const add = () => { const v = $("#tnew", box).value.trim().replace(/\s+/g, " "); if (!v) return; if (!pool.some((t) => t.toLowerCase() === v.toLowerCase())) pool.push(v); const t = pool.find((x) => x.toLowerCase() === v.toLowerCase()); if (sel.size < 8) sel.add(t); $("#tnew", box).value = ""; draw(); };
    $("#tadd", box).onclick = add; $("#tnew", box).onkeydown = (e) => { if (e.key === "Enter") add(); };
    $("#tok", box).onclick = () => { close(); onDone([...sel]); };
    draw();
  });
}

// ============================================================
//  COMPARATIF DE COMPOS
// ============================================================
function openComparePicker(pre = []) {
  loadCompData().then(({ comps, A }) => {
    if (comps.length < 2) return toast("Il faut au moins 2 compos pour comparer", true);
    const sel = new Set(pre);
    const groups = [[null, comps.filter((c) => !c.map)], ...MAPS.map((m) => [m, comps.filter((c) => c.map === m)])].filter(([, l]) => l.length);
    openModal("Comparer des compos", `<div class="tiny muted" style="margin-bottom:8px">Choisis de 2 à 4 compos.</div>
      ${groups.map(([m, l]) => `<div class="pn-label">${m || "Sans map"}</div>
        <div class="pp-list">${l.map((c) => `<button class="pp cmp-pick ${sel.has(c.id) ? "on" : ""}" data-cp="${c.id}"><span class="cmp-box">${icon("check")}</span>
          <span class="grow ellipsis">${esc(c.name || c.map || "Compo")}</span><span class="cmp-ags">${(c.slots || []).filter((x) => x.agent).map((x) => agentIcon(A, x.agent, "xs")).join("")}</span></button>`).join("")}</div>`).join("")}
      <button class="btn primary block" id="cpgo" style="margin-top:14px" disabled>Comparer</button>`, (box, close) => {
      const sync = () => { const b = $("#cpgo", box); b.disabled = sel.size < 2; b.textContent = sel.size >= 2 ? `Comparer ${sel.size} compos` : "Comparer"; };
      $$("[data-cp]", box).forEach((b) => b.onclick = () => {
        const id = b.dataset.cp;
        if (sel.has(id)) sel.delete(id); else { if (sel.size >= 4) return toast("4 compos au maximum", true); sel.add(id); }
        b.classList.toggle("on", sel.has(id)); haptic(8); sync();
      });
      $("#cpgo", box).onclick = () => { close(); location.hash = `#/compos/compare?ids=${[...sel].join(",")}`; };
      sync();
    });
  });
}

// Chiffres d'une compo : rôles, expérience des joueurs sur leurs agents
function compFacts(c, stats) {
  const slots = [0, 1, 2, 3, 4].map((i) => (c.slots || [])[i] || {});
  const roles = Object.fromEntries(ROLE_KEYS.map((r) => [r, 0]));
  let n = 0, w = 0, known = 0;
  const per = slots.map((x) => {
    const p = x.member && x.agent ? agentPool(stats, x.member, c.map).find((o) => o.agent === x.agent) : null;
    if (p) { n += p.nm || p.n; w += p.nm ? p.wm : p.w; known++; }
    return p;
  });
  return { slots, roles, per, games: n, wr: n ? Math.round(w / n * 100) : null, known };
}

async function pageCompare(el, ids) {
  const { comps, stats, A } = await loadCompData();
  const list = ids.map((id) => comps.find((c) => c.id === id)).filter(Boolean).slice(0, 4);
  if (list.length < 2) { el.innerHTML = `${stratsNav("compos")}<div class="card empty"><b>Choisis au moins 2 compos</b><button class="btn sm" id="pick" style="margin-top:12px">${icon("columns")} Choisir</button></div>`; $("#pick", el).onclick = () => openComparePicker(ids); return; }
  const facts = list.map((c) => compFacts(c, stats));
  facts.forEach((f) => f.slots.forEach((x) => { const r = agentOf(A, x.agent).role; if (r) f.roles[r]++; }));
  const agentSets = list.map((c) => new Set((c.slots || []).map((x) => x.agent).filter(Boolean)));
  const common = [...agentSets[0]].filter((a) => agentSets.every((s) => s.has(a)));

  el.innerHTML = `${stratsNav("compos")}
    <div class="page-head row between"><div class="row" style="gap:6px"><a class="btn icon ghost" href="#/compos" aria-label="Compos" style="margin-left:-8px">${icon("back")}</a><h1>Comparatif</h1></div>
      <div class="row cmp-actions" style="gap:8px"><button class="btn sm" id="cmpEdit">${icon("columns")} Changer</button><button class="btn sm" id="cmpCap" title="Vue à capturer, avec les portraits">${icon("fit")} Capture</button><button class="btn primary sm" id="cmpImg">${icon("download")} Image</button></div></div>
    ${common.length ? `<div class="cmp-common"><span class="tiny muted">En commun</span>${common.map((a) => `<span class="cmp-chip">${agentIcon(A, a, "xs")}${esc(a)}</span>`).join("")}</div>` : ""}
    <div class="cmp-grid" style="--n:${list.length}">${list.map((c, i) => {
      const f = facts[i];
      return `<div class="cmp-col">
        <a class="cmp-head" href="#/compo/${c.id}" ${c.map ? mapBgHD(A, c.map, 600) : ""}><b class="ellipsis">${esc(c.name || c.map || "Compo")}</b><span>${esc(c.map || "Sans map")}</span></a>
        ${(c.tags || []).length ? `<div class="style-tags">${c.tags.map((t) => tagChip(t)).join("")}</div>` : ""}
        <div class="cmp-roles">${ROLE_KEYS.map((r) => `<span style="--rc:${ROLE_COLOR[r]}" class="${f.roles[r] ? "" : "zero"}" title="${ROLE_FR[r]}">${roleIcon(A, r, "tint")}${f.roles[r]}</span>`).join("")}</div>
        <div class="cmp-slots">${f.slots.map((x, j) => {
          const a = agentOf(A, x.agent), m = x.member ? member(x.member) : null, p = f.per[j], uniq = x.agent && !common.includes(x.agent);
          return `<div class="cmp-slot ${x.agent ? "" : "empty"} ${uniq ? "uniq" : ""}" style="--rc:${ROLE_COLOR[a.role] || "var(--line2)"}">
            ${x.agent ? `<img src="${esc(a.icon || "")}" alt="" loading="lazy">` : "<em></em>"}
            <span class="cmp-txt"><b class="ellipsis">${esc(x.agent || "—")}</b><span class="ellipsis">${m ? esc(m.display_name) : "—"}</span></span>
            <span class="cmp-stat">${p ? `${p.nm || p.n}p<br>${p.nm ? p.wrm : p.wr}%` : ""}</span></div>`;
        }).join("")}</div>
        <div class="cmp-foot"><span class="tiny muted">Expérience sur ces agents</span><b>${f.games ? `${f.games} partie${f.games > 1 ? "s" : ""} · ${f.wr}%` : "—"}</b></div>
      </div>`;
    }).join("")}</div>`;
  $("#cmpEdit", el).onclick = () => openComparePicker(list.map((c) => c.id));
  // Vue « capture » : plein écran sans menus, pour une capture d'écran avec les portraits
  $("#cmpCap", el).onclick = () => {
    document.body.classList.add("capture"); haptic(10);
    toast("Fais ta capture d'écran · touche l'écran pour sortir");
    const out = () => { document.body.classList.remove("capture"); document.removeEventListener("click", out, true); };
    setTimeout(() => document.addEventListener("click", out, true), 400);
  };
  $("#cmpImg", el).onclick = () => act(async () => { await exportCompareImage(list, facts, A, common); });
}

// Image du comparatif (à envoyer sur Discord) : noms, rôles, joueurs et chiffres
// Charge une de nos icônes en image (pour la dessiner dans le canvas)
const iconImg = (name, color) => new Promise((res) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" color="${color}">${I[name] || ""}</svg>`;
  const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
});
async function exportCompareImage(list, facts, A, common) {
  const W = 1400, rowH = 250, head = 150, H = head + list.length * rowH + 50, dpr = 2;
  const cv = document.createElement("canvas"); cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const font = (w, s) => `${w} ${s}px "Inter Tight", Inter, system-ui, sans-serif`;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const css = (v) => v.startsWith("var(") ? getComputedStyle(document.documentElement).getPropertyValue(v.slice(4, -1)).trim() || "#ccc" : v;
  // pictogrammes (nos propres icônes) préchargés une fois
  const G = {};
  await Promise.all([
    ...ROLE_KEYS.map(async (r) => { G[`r:${r}`] = await iconImg(ROLE_GLYPH[r], ROLE_COLOR[r]); }),
  ]);
  const ic = (k, x, y, sz) => { if (G[k]) g.drawImage(G[k], x, y, sz, sz); };
  g.fillStyle = "#08090b"; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * .85, 0, 0, W * .85, 0, 700); glow.addColorStop(0, "rgba(255,255,255,.07)"); glow.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  try { const logo = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = "assets/logo.png"; }); g.drawImage(logo, 60, 46, 150, 150 * logo.height / logo.width); } catch (_) {}
  g.fillStyle = "#f4f4f4"; g.font = font(800, 40); g.fillText("Comparatif de compos", 240, 84);
  g.fillStyle = "#8a8f96"; g.font = font(500, 20);
  g.fillText(`${list.length} compos · ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}${common.length ? `  ·  En commun : ${common.join(", ")}` : ""}`, 240, 118);
  list.forEach((c, i) => {
    const f = facts[i], y = head + i * rowH;
    rr(40, y, W - 80, rowH - 20, 22); g.fillStyle = "#121418"; g.fill(); g.strokeStyle = "rgba(255,255,255,.10)"; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = "#f4f4f4"; g.font = font(800, 30); g.fillText((c.name || c.map || "Compo").slice(0, 22), 72, y + 54);
    g.fillStyle = "#8a8f96"; g.font = font(700, 15); g.fillText((c.map || "Sans map").toUpperCase(), 72, y + 80);
    let ly = y + 112;
    // étiquettes de l'équipe en pastilles
    if ((c.tags || []).length) {
      let tx = 72, ty = ly - 18;
      c.tags.slice(0, 6).forEach((t) => {
        g.font = font(700, 14); const w = g.measureText(t).width + 22;
        if (tx + w > 350) { tx = 72; ty += 30; }
        const col = tagColor(t);
        rr(tx, ty, w, 24, 12); g.fillStyle = col + "26"; g.fill(); g.strokeStyle = col + "80"; g.lineWidth = 1; g.stroke();
        g.fillStyle = col; g.fillText(t, tx + 11, ty + 17); tx += w + 6;
      });
      ly = ty + 56;
    }
    let rx = 72; ROLE_KEYS.forEach((r) => { g.globalAlpha = f.roles[r] ? 1 : .35; ic(`r:${r}`, rx, ly - 17, 18); g.globalAlpha = 1; g.fillStyle = f.roles[r] ? "#e8e8e8" : "#555"; g.font = font(700, 17); g.fillText(String(f.roles[r]), rx + 22, ly); rx += 50; });
    if (f.games) { g.fillStyle = "#8a8f96"; g.font = font(600, 15); g.fillText(`Expérience : ${f.games} partie${f.games > 1 ? "s" : ""} · ${f.wr}%`, 72 + 200, ly); }
    const x0 = 380, cw = (W - 80 - x0 - 24) / 5;
    f.slots.forEach((x, j) => {
      const a = agentOf(A, x.agent), m = x.member ? member(x.member) : null, p = f.per[j], cx = x0 + j * cw, col = ROLE_COLOR[a.role] || "#3a3a3a";
      const top = y + 22, h = rowH - 64;
      rr(cx + 6, top, cw - 12, h, 16);
      g.fillStyle = x.agent ? "#191c21" : "#101215"; g.fill();
      if (x.agent) { g.save(); g.clip(); g.fillStyle = col; g.fillRect(cx + 6, top, cw - 12, 6); const gr = g.createLinearGradient(0, top, 0, top + h); gr.addColorStop(0, col + "22"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(cx + 6, top, cw - 12, h); g.restore(); }
      g.strokeStyle = x.agent && !common.includes(x.agent) ? col : "rgba(255,255,255,.08)"; g.lineWidth = x.agent && !common.includes(x.agent) ? 2 : 1.5; g.stroke();
      // contenu centré verticalement selon ce qu'il y a à afficher
      const lines = (x.agent ? 3 : 1) + (m ? 1 : 0) + (p ? 1 : 0);
      let ty = top + h / 2 - (lines * 28) / 2 + 22;
      if (a.role) { ic(`r:${a.role}`, cx + cw / 2 - 17, ty - 22, 34); ty += 40; }
      g.textAlign = "center";
      g.fillStyle = x.agent ? "#f4f4f4" : "#555"; g.font = font(800, 25); g.fillText((x.agent || "Vide").slice(0, 12), cx + cw / 2, ty); ty += 26;
      if (a.role) { g.fillStyle = col; g.font = font(800, 13); g.fillText(ROLE_FR[a.role].toUpperCase(), cx + cw / 2, ty); ty += 30; }
      if (m) { g.fillStyle = "#c9ccd1"; g.font = font(600, 18); g.fillText(m.display_name.slice(0, 14), cx + cw / 2, ty); ty += 24; }
      if (p) { g.fillStyle = "#8a8f96"; g.font = font(500, 15); g.fillText(`${p.nm || p.n} partie${(p.nm || p.n) > 1 ? "s" : ""} · ${p.nm ? p.wrm : p.wr}%`, cx + cw / 2, ty); }
      g.textAlign = "left";
    });
  });
  g.fillStyle = "#555a61"; g.font = font(500, 15); g.fillText("PRIZM Hub", 60, H - 22);
  const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
  const name = `comparatif-compos-${dayKey(new Date())}.png`;
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ files: [file], title: "Comparatif de compos" }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Compo liée à un événement
async function eventCompHTML(e) {
  if (!COMPETITIVE_TYPES.includes(e.type)) return "";
  const [comps, A] = await Promise.all([
    (e.map ? sb.from("ph_comps").select("id,map,name,slots").or(`map.eq.${e.map},map.is.null${e.comp_id ? `,id.eq.${e.comp_id}` : ""}`) : sb.from("ph_comps").select("id,map,name,slots"))
      .order("updated_at", { ascending: false }).then(ok).catch(() => []),
    gameAssets(),
  ]);
  const linked = comps.find((c) => c.id === e.comp_id);
  const options = comps.filter((c) => !e.map || !c.map || c.map === e.map);
  if (!linked && !options.length) return "";
  return `<div class="card"><div class="card-title"><h2>Compo</h2>
      ${linked ? `<a class="btn sm ghost" href="#/compo/${linked.id}">${icon("edit")}</a>` : ""}</div>
    ${linked ? compMiniHTML(linked, A) : ""}
    <select class="input" id="evcomp" style="margin-top:${linked ? 12 : 0}px">
      <option value="">${linked ? "Retirer la compo" : "Choisir une compo…"}</option>
      ${options.map((c) => `<option value="${c.id}" ${c.id === e.comp_id ? "selected" : ""}>${esc(c.name || c.map || "Compo")}${e.map && c.map ? "" : ` · ${esc(c.map || "sans map")}`}</option>`).join("")}
    </select></div>`;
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
const routineRow = (it, done, editable = false) => `<div class="check ${done ? "done" : ""}" data-item="${it.id}">
    <button class="box" aria-label="Cocher ${esc(it.label)}">${icon("check")}</button>
    <div class="grow"><div class="lbl" style="font-weight:600">${esc(it.label)}</div>${it.detail ? `<div class="tiny muted">${esc(it.detail)}</div>` : ""}</div>
    ${editable ? `<button class="btn icon ghost sm" data-edit="${it.id}" aria-label="Modifier">${icon("edit")}</button>` : ""}</div>`;
function bindRoutine(el) {
  const toggle = (row, b) => {
    const id = row.dataset.item, done = row.classList.contains("done");
    row.classList.toggle("done");
    haptic();
    const allDone = !done && $$("[data-item]", el).every((x) => x.classList.contains("done"));
    if (allDone) celebrate(b);
    act(async () => {
      if (done) ok(await sb.from("ph_routine_logs").delete().eq("item_id", id).eq("day", todayKey()));
      else ok(await sb.from("ph_routine_logs").insert({ item_id: id, member_id: S.me.id, day: todayKey() }));
      setTimeout(route, allDone ? 900 : 0);
    }, allDone ? "Routine terminée 🔥" : undefined);
  };
  // PC : la case. Téléphone : toute la ligne.
  $$("[data-item]", el).forEach((row) => row.addEventListener("click", (e) => {
    if (e.target.closest("[data-edit]")) return;
    if (e.target.closest(".box") || isPhone()) toggle(row, $(".box", row));
  }));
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
        ${r.items.length ? r.items.map((it) => routineRow(it, r.doneToday.has(it.id), true)).join("")
          : `
             <div class="row wrap">${ROUTINE_PRESETS.map(([l, d], i) => `<button class="btn sm" data-preset="${i}">${icon("plus")} ${esc(l)}</button>`).join("")}</div>`}
        <div class="divider"></div>
        <div class="row"><input class="input grow" id="newLabel" maxlength="60" placeholder="Nouvel exercice"><button class="btn" id="add">${icon("plus")}</button></div>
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

  bindRoutine(el);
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
      <label class="field">Détail<input class="input" id="d" maxlength="100" value="${esc(it.detail || "")}" ></label>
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
    <label class="field">Ton retour<textarea class="input" id="txt" maxlength="1000" ></textarea></label>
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
    <div class="row between wrap"><span></span>
      <button class="btn primary" id="fb">${icon("plus")} Donner un retour</button></div>
    <div class="grid halves">
      <div class="card"><div class="card-title"><h2>Sur moi</h2><span class="row tiny"><span class="badge ok">${pos} positif${pos > 1 ? "s" : ""}</span><span class="badge warn">${aboutMe.length - pos} à bosser</span></span></div>${block(aboutMe, "Pas encore de retour sur toi.")}</div>
      <div class="card"><h2>Sur l'équipe</h2>${block(aboutTeam, "Pas encore de retour sur l'équipe.")}</div>
    </div>
    ${written.length ? `<div class="card"><h2>Envoyés</h2>${written.map((f) => fbHTML(f, true, true)).join("")}</div>` : ""}
  </div>`;
  $("#fb", el).onclick = () => openFeedbackForm();
  bindFbDelete(el);
}

// ============================================================
//  ÉQUIPE
// ============================================================
async function pageEquipe(el) {
  await loadMembers();
  const A = await gameAssets();
  const [team, secrets, notif, remStatus, log] = await Promise.all([
    sb.from("ph_team").select("*").maybeSingle().then(ok),
    sb.rpc("ph_secret_status").then(ok).catch(() => []),
    sb.rpc("ph_notif_status").then(ok).catch(() => []),
    S.me.is_admin ? sb.from("ph_status").select("*").then(ok).catch(() => []) : [],
    S.me.is_admin ? sb.from("ph_notif_log").select("*").order("created_at", { ascending: false }).limit(12).then(ok).catch(() => []) : [],
  ]);
  const sec = Object.fromEntries((secrets || []).map((s) => [s.name, s.is_set]));
  const ns = new Map((notif || []).map((n) => [n.member_id, n]));
  const stat = Object.fromEntries((remStatus || []).map((s) => [s.key, s]));
  const me = S.me;
  const riot = me.riot_name ? `${me.riot_name}#${me.riot_tag || ""}` : "";
  const calHttps = `${SUPABASE_URL}/functions/v1/calendar?t=${me.cal_token}`;
  const calWebcal = calHttps.replace(/^https:/, "webcal:");
  const rem = stat.reminders;
  const remOk = rem && Date.now() - new Date(rem.updated_at) < 20 * 60e3 && rem.value?.ok !== false;
  const covered = S.members.filter((m) => ns.get(m.id)?.devices > 0).length;

  el.innerHTML = `
    <div class="page-head"><h1>Équipe</h1></div>
    ${secTabs("equipe", [["roster", "Roster"], ["moi", "Mon profil"], ["app", "Appli"], ...(me.is_admin ? [["admin", "Admin"]] : [])])}
    <div class="grid two team-grid">
      <div class="stack">
        <div class="card" ${secAttr("equipe", "roster")}><div class="card-title"><h2>Roster</h2><span class="tiny muted">${icon("bell", "xs")} ${covered}/${S.members.length} reçoivent les rappels</span></div>
          ${["titulaire", "remplacant", "staff"].map((s) => {
            const ms = S.members.filter((m) => m.status === s);
            return ms.length ? `<div class="section-label">${STATUS[s]}s · ${ms.length}</div>${ms.map((m) => {
              const n = ns.get(m.id);
              const bell = n?.devices ? `<span class="notif-ok" title="${n.devices} appareil(s)${n.last_ok ? ` · dernier rappel reçu ${relTime(n.last_ok)}` : ""}">${icon("bell")}</span>`
                : `<span class="notif-off" title="Rappels pas activés">${icon("bellOff")}</span>`;
              return `<div class="mrow clickable" data-player="${m.id}">${avatar(m)}
              <div class="grow"><div class="name">${esc(m.display_name)} ${m.is_admin ? '<span class="badge prism" style="margin-left:4px">Admin</span>' : ""}</div>
              <div class="tiny muted role-line">${m.ingame_role ? `<span class="role-pill" style="--rc:${ROLE_COLOR[m.ingame_role] || "#888"}">${roleIcon(A, m.ingame_role)}${esc(ROLE_FR[m.ingame_role] || m.ingame_role)}</span>` : ""}${m.riot_name ? esc(`${m.riot_name}#${m.riot_tag}`) : m.ingame_role ? "" : "—"}</div></div>
              ${bell}
              ${me.is_admin && m.id !== me.id ? `<button class="btn sm ghost" data-manage="${m.id}">Gérer</button>` : ""}</div>`;
            }).join("")}` : "";
          }).join("")}
        </div>
        <div class="card" ${secAttr("equipe", "roster")}><h2>Inviter</h2>
          <div class="row wrap"><span class="kbd mono">${esc(team?.join_code || "")}</span>
            <button class="btn sm" id="copy">${icon("copy")} Copier l'invitation</button>
            ${me.is_admin ? `<button class="btn sm ghost" id="newcode">Nouveau code</button>` : ""}</div>
        </div>
        ${me.is_admin ? `
        <div class="card" ${secAttr("equipe", "admin")}><div class="card-title"><h2>Rappels automatiques</h2>${rem ? `<span class="badge ${remOk ? "ok" : "bad"}">${remOk ? "Actifs" : "En panne"}</span>` : ""}</div>
          <div class="small muted">Dernier passage : ${rem ? relTime(rem.updated_at) : "jamais"}${rem?.value?.error ? ` — ${esc(rem.value.error)}` : ""}</div>
          ${log?.length ? `<div class="log">${log.map((l) => `<div class="log-row"><i class="dot ${l.ok ? "present" : "absent"}"></i>
            <span class="grow ellipsis">${esc(member(l.member_id)?.display_name || (l.channel === "discord" ? "Discord" : "—"))} · ${esc({ new: "nouvel événement", "24h": "veille", relance: "relance", "1h": "1 h avant", test: "test", "test-all": "test équipe" }[l.kind] || l.kind)}</span>
            <span class="tiny dim">${relTime(l.created_at)}</span></div>`).join("")}</div>` : '<div class="tiny dim" style="margin-top:8px">—</div>'}
          <button class="btn block" id="testAll" style="margin-top:14px">${icon("bell")} Tester les notifs de toute l'équipe</button>
        </div>
        <div class="card" ${secAttr("equipe", "admin")}><h2>Réglages admin</h2>
          <div class="stack">
            <label class="field">Clé API HenrikDev ${sec.henrik_api_key ? '<span class="badge ok">Enregistrée</span>' : '<span class="badge warn">Manquante</span>'}
              <div class="row"><input class="input grow" id="hk" type="password" autocomplete="off" placeholder="${sec.henrik_api_key ? "•••••• (remplacer)" : "HDEV-xxxxxxxx-…"}"><button class="btn" id="hkSave">OK</button></div></label>
            <label class="field">Webhook Discord ${sec.discord_webhook ? '<span class="badge ok">Enregistré</span>' : '<span class="badge">Optionnel</span>'}
              <div class="row"><input class="input grow" id="wh" type="password" autocomplete="off" placeholder="https://discord.com/api/webhooks/…"><button class="btn" id="whSave">OK</button></div></label>
            
          </div></div>` : ""}
      </div>

      <div class="stack">
        <div class="card" id="pushCard" ${secAttr("equipe", "app")}><h2>Rappels sur cet appareil</h2><div id="pushBody" class="muted small">…</div></div>
        <div class="card" ${secAttr("equipe", "app")}><h2>Calendrier</h2>
          
          <div class="row wrap">
            <a class="btn sm" href="${esc(calWebcal)}">${icon("cal")} iPhone / Mac</a>
            <a class="btn sm" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(calWebcal)}" target="_blank" rel="noopener">${icon("cal")} Google Agenda</a>
            <button class="btn sm ghost" data-copy-text="${esc(calHttps)}">${icon("copy")} Copier le lien</button>
          </div>
        </div>
        <div class="card" ${secAttr("equipe", "moi")}><h2>Mon profil</h2>
          <div class="form-grid">
            <label class="field full">Pseudo<input class="input" id="pn" maxlength="30" value="${esc(me.display_name)}"></label>
            <label class="field full">Riot ID<input class="input" id="riot" maxlength="40" placeholder="Pseudo#TAG" value="${esc(riot)}" autocapitalize="off" autocorrect="off"></label>
            <label class="field">Région<select class="input" id="reg">${Object.entries(REGIONS).map(([k, v]) => `<option value="${k}" ${k === me.region ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            <div class="field full">Rôle<input type="hidden" id="role" value="${esc(me.ingame_role || "")}">
              <div class="role-pick">${ROLES.map((r) => `<button type="button" class="rp ${r === me.ingame_role ? "on" : ""}" data-rp="${r}" style="--rc:${ROLE_COLOR[r]}">${roleIcon(A, r)}<span>${ROLE_FR[r] || r}</span></button>`).join("")}</div></div>
            <label class="field full">Statut<select class="input" id="stat">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === me.status ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          </div>
          <button class="btn primary block" id="saveP" style="margin-top:14px">Enregistrer</button>
        </div>
        <div class="card" id="installCard" ${secAttr("equipe", "app")}><h2>Installer l'appli</h2><div id="installBody"></div></div>
        <button class="btn ghost" id="logout" ${secAttr("equipe", "moi")}>${icon("logout")} Se déconnecter</button>
      </div>
    </div>`;

  bindSecs(el);
  bindCopy(el);
  bindPlayerLinks(el);
  $$("[data-rp]", el).forEach((b) => b.onclick = () => { const v = $("#role", el).value === b.dataset.rp ? "" : b.dataset.rp; $("#role", el).value = v; $$("[data-rp]", el).forEach((x) => x.classList.toggle("on", x.dataset.rp === v)); haptic(8); });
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
    const txt = `Rejoins PRIZM-HUB : ${location.origin}${location.pathname}\nConnecte-toi avec Discord puis entre le code ${team.join_code}`;
    if (navigator.share && /Mobi/i.test(navigator.userAgent)) await navigator.share({ text: txt }).catch(() => {});
    else await navigator.clipboard.writeText(txt);
  }, "Invitation copiée");
  $("#newcode", el)?.addEventListener("click", () => confirmModal("Changer le code ?", "L'ancien code ne marchera plus pour les nouveaux membres.", "Changer", async () => {
    ok(await sb.rpc("ph_new_join_code")); route();
  }));
  $("#testAll", el)?.addEventListener("click", () => confirmModal("Tester les notifs ?", "Toute l'équipe reçoit une notification, sur tous ses appareils.", "Envoyer", async () => {
    const { data, error } = await sb.functions.invoke("hub-api", { body: { action: "test-push-all" } });
    if (error) throw new Error("Échec de l'envoi, réessaie");
    if (data.cooldown) throw new Error("Test déjà envoyé, attends une minute");
    if (!data.ok) throw new Error("Aucun appareil n'a pu être joint");
    const miss = (data.missing || []).map((id) => member(id)?.display_name).filter(Boolean);
    toast(`Envoyé à ${data.reached}/${data.total} membres${miss.length ? ` · non joints : ${miss.join(", ")}` : ""}`);
    route();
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
    clearLocalCache();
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
const IOS_STEPS = `Sur iPhone : Safari → Partager → « Sur l'écran d'accueil », puis ouvre l'appli depuis l'icône.`;
async function pushNoticeHTML() {
  const st = await pushState();
  if (st === "on" || st === "unsupported") return "";
  if (st === "ios-install") return pushDismissed() ? "" : `<div class="notice">${icon("bell")}<div class="grow"><b>Rappels</b><p>${IOS_STEPS}</p></div><button class="btn icon ghost sm" data-dismiss-push aria-label="Masquer">${icon("x")}</button></div>`;
  if (st === "denied") return "";
  if (pushDismissed()) return "";
  return `<div class="notice row">${icon("bell")}<b class="grow">Activer les rappels</b>
    <button class="btn primary sm" data-enable-push>Activer</button><button class="btn icon ghost sm" data-dismiss-push aria-label="Masquer">${icon("x")}</button></div>`;
}
function pushDismissed() { try { return localStorage.getItem("ph_push_notice") === "off"; } catch (_) { return false; } }
function bindPushNotice(el) {
  $("[data-dismiss-push]", el)?.addEventListener("click", (e) => { try { localStorage.setItem("ph_push_notice", "off"); } catch (_) {} e.currentTarget.closest(".notice").remove(); });
  $("[data-enable-push]", el)?.addEventListener("click", () => act(async () => { await enablePush(); route(); }, "Rappels activés ✅"));
}
async function renderPushCard(box) {
  const st = await pushState();
  const msg = {
    on: `<div class="row" style="margin-bottom:12px"><span class="badge ok">Activés sur cet appareil</span></div>
      <div class="row wrap"><button class="btn sm" id="test">Envoyer un test</button><button class="btn sm ghost" id="off">Désactiver ici</button></div>`,
    off: `<button class="btn primary" id="on">${icon("bell")} Activer sur cet appareil</button>`,
    denied: `<p style="margin:0">Bloquées dans les réglages du navigateur.</p>`,
    "ios-install": `<p style="margin:0;line-height:1.5">${IOS_STEPS}</p>`,
    unsupported: `<p style="margin:0">Non disponibles sur ce navigateur.</p>`,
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
    box.innerHTML = `<button class="btn" id="inst">${icon("download")} Installer</button>`;
    $("#inst", box).onclick = async () => { S.installPrompt.prompt(); await S.installPrompt.userChoice; S.installPrompt = null; renderInstallCard(box); };
    return;
  }
  box.innerHTML = isIOS()
    ? `<p style="margin:0" class="small muted">Safari → Partager → « Sur l'écran d'accueil ».</p>`
    : `<p style="margin:0" class="small muted">Menu du navigateur → « Installer l'application ».</p>`;
}

boot();

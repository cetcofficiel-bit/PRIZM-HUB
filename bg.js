// Fond animé « métal liquide » (WebGL), noir et blanc.
// • Précision haute (highp) : évite le rendu « en blocs » sur iPhone / Android
// • Bruit allégé (moins d'octaves pour la déformation) : ~35 % de calcul en moins
// • Fluidité : animation à la fréquence de l'écran, résolution qui s'adapte toute seule à la puissance du téléphone
// • Pause quand l'onglet est caché ou qu'une fenêtre est ouverte
// • Téléphone : arrêté une fois connecté (fond uni, pour la batterie et la lisibilité)
(() => {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "default", preserveDrawingBuffer: false });
  if (!gl) { canvas.classList.add("fallback"); return; }

  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const precision = hp && hp.precision > 0 ? "highp" : "mediump";

  const vs = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
  const fs = `precision ${precision} float;
uniform vec2 r;
uniform float t;
// bruit de valeur (hash sans sin(), stable même en précision moyenne)
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 1.95 + vec2(1.7, 9.2); a *= 0.42; }
  return v;
}
float fbm2(vec2 p){ return 0.5 * noise(p) + 0.21 * noise(p * 1.95 + vec2(1.7, 9.2)); }
float H(vec2 p){
  vec2 q = vec2(fbm2(p + vec2(0.0, t * 0.045)), fbm2(p + vec2(5.2, 1.3) - t * 0.035)) * 1.4;
  return fbm(p + 1.6 * q);
}
void main(){
  float s = min(r.x, r.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * r) / s;
  vec2 p = uv * 1.2 + vec2(0.0, t * 0.008);
  float h = H(p);
  float e = 0.02;
  vec2 g = vec2(H(p + vec2(e, 0.0)) - h, H(p + vec2(0.0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * 1.1, 1.0));
  vec3 rf = reflect(vec3(0.0, 0.0, -1.0), n);
  float env = 0.5 + 0.5 * sin(rf.y * 5.0 + rf.x * 1.8 + t * 0.1);
  env = smoothstep(0.55, 0.98, env) + 0.35 * smoothstep(0.7, 1.0, 0.5 + 0.5 * sin(rf.x * 4.0 - rf.y * 2.0 - t * 0.07));
  float spec = pow(max(0.0, dot(rf, normalize(vec3(-0.4, 0.6, 0.7)))), 24.0);
  float fres = pow(1.0 - n.z, 1.5);
  float c = 0.02 + env * 0.28 + spec * 0.66 + fres * 0.25;
  float vig = smoothstep(1.35, 0.15, length(uv * vec2(0.75, 1.0)));
  c *= mix(0.25, 1.0, vig);
  // léger grain pour casser les bandes de dégradé
  c += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
  gl_FragColor = vec4(vec3(c), 1.0);
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.classList.add("fallback"); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, "r"), uT = gl.getUniformLocation(prog, "t");

  // Résolution adaptative : on part haut, on baisse si le téléphone peine, on remonte s'il a de la marge
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const MAX = Math.min(0.9, dpr * 0.5), MIN = 0.3;
  let scale = Math.min(MAX, 0.6);
  function resize() {
    const w = Math.max(1, Math.round(innerWidth * scale)), h = Math.max(1, Math.round(innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = reduce ? 0.8 : 3.2;
  const t0 = performance.now() - 12000;
  let raf = 0, last = 0, frames = 0, acc = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.querySelector(".modal-bg")) { last = now; return; }
    const dt = last ? now - last : 16;
    last = now;
    // ajustement de la résolution toutes les ~45 images
    acc += dt; frames++;
    if (frames >= 45) {
      const avg = acc / frames;
      if (avg > 24 && scale > MIN) scale = Math.max(MIN, scale * 0.85);
      else if (avg < 17.5 && scale < MAX) scale = Math.min(MAX, scale * 1.08);
      frames = 0; acc = 0;
    }
    resize();
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.uniform1f(uT, ((now - t0) / 1000) * SPEED);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const phone = matchMedia("(max-width: 899px), (max-height: 500px)");
  let on = false;
  const sync = () => {
    const want = !document.hidden && !(phone.matches && document.body.classList.contains("in-app"));
    if (want === on) return;
    on = want;
    cancelAnimationFrame(raf);
    if (on) { last = 0; raf = requestAnimationFrame(frame); }
  };
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", sync);
  phone.addEventListener("change", sync);
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  sync();
})();

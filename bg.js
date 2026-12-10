// Fond animé « métal liquide » (WebGL), noir et blanc.
// Rendu en basse résolution, ralenti, en pause quand l'onglet est caché.
(() => {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) { canvas.classList.add("fallback"); return; }

  const vs = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
  const fs = `
precision mediump float;
uniform vec2 r;
uniform float t;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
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
float H(vec2 p){
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.045)), fbm(p + vec2(5.2, 1.3) - t * 0.035));
  return fbm(p + 1.6 * q);
}
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * r) / min(r.x, r.y);
  vec2 p = uv * 1.2 + vec2(0.0, t * 0.008);
  float e = 0.02;
  float h = H(p);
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

  // Économie : résolution et images/seconde plus basses dans l'appli (le fond y est assombri),
  // pause quand une fenêtre est ouverte ou que l'onglet est caché.
  const inApp = () => document.body.classList.contains("in-app");
  function resize() {
    const SCALE = inApp() ? 0.38 : 0.5;
    const w = Math.max(1, Math.round(innerWidth * SCALE)), h = Math.max(1, Math.round(innerHeight * SCALE));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }
  // Vitesse du mouvement (plus lente si l'appareil demande moins d'animations)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = reduce ? 0.8 : 3.2;
  const t0 = performance.now() - 12000;
  let last = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / (inApp() ? 20 : 30)) return;
    if (document.querySelector(".modal-bg")) return;
    last = now;
    resize();
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.uniform1f(uT, ((now - t0) / 1000) * SPEED);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();

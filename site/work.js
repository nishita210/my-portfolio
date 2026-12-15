/* Projects page: the water that ripples, and the surfer cursor.
   Only runs inside #work. The circle cursor and the film are untouched. */
(() => {
  "use strict";
  const work = document.getElementById("work");
  const sky = work && work.querySelector(".w-sky");
  if (!work || !sky) return;

  const $ = (s) => work.querySelector(s);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;
  const bg = $(".w-bg"), cv = $("#water");
  const surf = document.getElementById("surf"), svg = document.getElementById("sSvg");

  /* ---------- the picture, laid out like background-size: cover ---------- */
  const IMG = [2400, 2504];
  let VW = 0, VH = 0, OX = 0, OY = 0, R = { ox: 0, oy: 0, w: 0, h: 0 };
  function layout() {
    const r = sky.getBoundingClientRect();
    VW = r.width; VH = r.height; OX = r.left; OY = r.top;
    const s = Math.max(VW / IMG[0], VH / IMG[1]), w = IMG[0] * s, h = IMG[1] * s;
    R = { ox: (VW - w) / 2, oy: (VH - h) / 2, w, h };
    bg.style.backgroundSize = w + "px " + h + "px";
    bg.style.backgroundPosition = R.ox + "px " + R.oy + "px";
  }
  layout();

  /* ---------- the water: a small height field (the wave equation), drawn by WebGL as a refraction of the picture ---------- */
  const CELL = 5.5, DAMP = .982, REF = 46, SHADE = 1.2;
  let gl = null, U = {}, artTex, hTex, artReady = false, gw = 0, gh = 0, C = null, P = null, activeUntil = 0, acc = 0;
  const VS = "#version 300 es\nin vec2 p;out vec2 v;\nvoid main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FS = "#version 300 es\nprecision highp float;\nin vec2 v;out vec4 o;\n" +
    "uniform sampler2D uArt,uH;uniform vec2 uView,uTx;uniform vec4 uRect;uniform float uRef,uShade;\n" +
    "void main(){\n" +
    " vec2 dx=vec2(uTx.x,0.),dy=vec2(0.,uTx.y);\n" +
    " float hl=texture(uH,v-dx).r,hr=texture(uH,v+dx).r,hd=texture(uH,v-dy).r,hu=texture(uH,v+dy).r;\n" +
    " vec2 g=vec2(hr-hl,hu-hd);\n" +
    " vec2 uv=(v*uView+g*uRef-uRect.xy)/uRect.zw;\n" +
    " vec3 c=texture(uArt,uv).rgb;\n" +
    " c+=dot(g,vec2(-.7,-.7))*uShade;\n" +
    " o=vec4(c,1.);\n}";

  function glInit() {
    gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    if (!gl) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["uArt", "uH", "uView", "uTx", "uRect", "uRef", "uShade"].forEach((n) => (U[n] = gl.getUniformLocation(pr, n)));
    gl.uniform1i(U.uArt, 0); gl.uniform1i(U.uH, 1);
    artTex = gl.createTexture(); hTex = gl.createTexture();
    gw = gh = 0; artReady = false;
    return true;
  }
  function loadArt() {
    const im = new Image();
    im.onload = () => {
      try {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, artTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        artReady = true; draw(); cv.classList.add("on");
      } catch (err) { console.warn("Water ripple off:", err.message); }
    };
    im.src = "landing/water.webp";
  }
  function resize() {
    layout();
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr); gl.viewport(0, 0, cv.width, cv.height);
    const nw = Math.max(16, Math.round(VW / CELL)), nh = Math.max(16, Math.round(VH / CELL));
    if (nw !== gw || nh !== gh) {
      gw = nw; gh = nh; C = new Float32Array(gw * gh); P = new Float32Array(gw * gh);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, gw, gh, 0, gl.RED, gl.FLOAT, C);
    }
    draw();
  }
  function draw() {
    if (!gl || !artReady || !C) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, artTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RED, gl.FLOAT, C);
    gl.uniform2f(U.uView, VW, VH); gl.uniform2f(U.uTx, 1 / gw, 1 / gh); gl.uniform4f(U.uRect, R.ox, R.oy, R.w, R.h);
    gl.uniform1f(U.uRef, REF); gl.uniform1f(U.uShade, SHADE);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function step() {
    const w = gw, h = gh;
    for (let y = 1; y < h - 1; y++) { let i = y * w + 1; for (let x = 1; x < w - 1; x++, i++) P[i] = ((C[i - 1] + C[i + 1] + C[i - w] + C[i + w]) * .5 - P[i]) * DAMP; }
    const t = P; P = C; C = t;
  }
  /* push the water down in a soft round dent at (x,y), in px from the corner of the water */
  function drop(x, y, amp, r) {
    if (!C) return;
    const cx = x / VW * gw - .5, cy = y / VH * gh - .5;
    const x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(gw - 2, Math.ceil(cx + r)), y0 = Math.max(1, Math.floor(cy - r)), y1 = Math.min(gh - 2, Math.ceil(cy + r));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i - cx, j - cy);
      if (d < r) C[j * gw + i] = clamp(C[j * gw + i] - amp * .5 * (1 + Math.cos(Math.PI * d / r)), -3, 3);
    }
    activeUntil = performance.now() + 3800;
  }
  /* a wake along the path from (x0,y0) to (x1,y1): faster means stronger */
  function wake(x0, y0, x1, y1, sp) {
    const amp = clamp(sp / 1000, .1, 1) * .55, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (CELL * .8)));
    for (let i = 1; i <= n; i++) { const t = i / n; drop(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, amp, 2); }
  }

  /* The water is set up the first time the page is near, not at load. */
  let started = false;
  function start() {
    if (started || reduce) return;
    started = true;
    try {
      if (glInit()) {
        loadArt(); resize();
        cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cv.classList.remove("on"); });
        cv.addEventListener("webglcontextrestored", () => { glInit(); loadArt(); resize(); });
      }
    } catch (err) { gl = null; console.warn("Water ripple off:", err.message); }
  }
  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); layout(); rt = setTimeout(resize, 60); });

  /* ---------- the surfer cursor ---------- */
  const K = .46, HX = 100 * K, HY = 178 * K;     /* the point the pointer holds: the middle of her board */
  svg.style.setProperty("--hx", HX + "px"); svg.style.setProperty("--hy", HY + "px");
  svg.setAttribute("width", 172 * K); svg.setAttribute("height", 194 * K);
  const g = (id) => document.getElementById(id);
  const S = { fl: g("sFlip"), aL: g("sArmL"), aR: g("sArmR"), pony: g("sPony"), marks: g("sMarks"), spL: g("sSplL"), spR: g("sSplR") };
  const PV = { aL: [-39.6, -136.5], aR: [-10.2, -135], pony: [-32.1, -165], spL: [-95.4, -73.2], spR: [48, -40.2] };
  const rot = (el, deg, p) => el.setAttribute("transform", "rotate(" + deg.toFixed(2) + " " + p[0] + " " + p[1] + ")");
  let tx = 0, ty = 0, sx = 0, sy = 0, have = false, inside = false, face = 1, lean = 2, spd = 0, mv = 0, last = performance.now();

  function puppet(t, dt) {
    const sp = clamp(spd / 700, 0, 1), k0 = .3 + .7 * mv;
    lean += ((2 + sp * 5) - lean) * Math.min(1, dt * 5);
    const bob = Math.sin(t * 3.4) * 1.6 * (.45 + .55 * mv);
    rot(S.aL, 7 * k0 * Math.sin(t * 3.1) + sp * 5, PV.aL);
    rot(S.aR, -7 * k0 * Math.sin(t * 3.1 + .6) - sp * 4, PV.aR);
    rot(S.pony, clamp(3 + sp * 7 + Math.sin(t * 6.3) * 3.5 * k0, -9, 9), PV.pony);
    S.marks.setAttribute("opacity", (.35 + .65 * Math.max(0, Math.sin(t * 5.2))).toFixed(2));
    S.spL.setAttribute("opacity", (mv * (.55 + .45 * Math.sin(t * 4.4 + 1))).toFixed(2));
    S.spR.setAttribute("opacity", (mv * (.55 + .45 * Math.sin(t * 4.4 + 2.7))).toFixed(2));
    S.fl.setAttribute("transform", "translate(0 " + bob.toFixed(2) + ") scale(" + face + " 1) rotate(" + lean.toFixed(2) + ")");
  }
  function place() { surf.style.transform = "translate3d(" + (sx - HX).toFixed(1) + "px," + (sy - HY).toFixed(1) + "px,0)"; }

  /* The surfer is out only while the pointer is over this page. Scrolling
     can move the page under a pointer that is not moving, so this is checked
     on scroll as well. */
  function syncInside() {
    if (!have) return;
    const r = work.getBoundingClientRect();
    const now = ty >= r.top && ty <= r.bottom && tx >= r.left && tx <= r.right;
    if (now === inside) return;
    inside = now;
    root.classList.toggle("in-work", now);
    surf.classList.toggle("live", now);
    if (now) { sx = tx; sy = ty; place(); }
  }

  let raf = 0, near = false;
  function frame(now) {
    raf = 0;
    if (!near) return;
    const dt = Math.min(.05, (now - last) / 1000) || .016; last = now;
    const r = sky.getBoundingClientRect(); OX = r.left; OY = r.top;
    if (have && inside) {
      const px = sx, py = sy, k = Math.min(1, dt * 16);
      sx += (tx - sx) * k; sy += (ty - sy) * k;
      const vx = (sx - px) / dt, vy = (sy - py) / dt, sp = Math.hypot(vx, vy);
      spd += (sp - spd) * Math.min(1, dt * 10);
      if (Math.abs(vx) > 40) face = vx > 0 ? 1 : -1;
      mv += ((sp > 25 ? 1 : 0) - mv) * Math.min(1, dt * 4);
      if (sp > 40) wake(px - OX, py - OY, sx - OX, sy - OY, sp);
      puppet(now / 1000, dt); place();
    }
    if (gl && C) {
      if (now < activeUntil) {
        acc += dt; let n = 0; while (acc >= 1 / 60 && n < 3) { step(); acc -= 1 / 60; n++; }
        if (n === 3) acc = 0;
        draw();
      } else if (activeUntil) { activeUntil = 0; C.fill(0); P.fill(0); draw(); }
    }
    raf = requestAnimationFrame(frame);
  }
  function loop() { if (!raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  new IntersectionObserver((es) => {
    near = es[es.length - 1].isIntersecting;
    if (near) { start(); loop(); }
  }, { rootMargin: "500px 0px 500px 0px" }).observe(work);

  /* ---------- pointers ---------- */
  let lt = null;                                   /* touch: ripples under the finger, no surfer */
  const rel = (x, y) => { const r = sky.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || !fine) {
      if (!work.contains(e.target)) { lt = null; return; }
      if (!reduce && gl && lt) {
        const d = Math.hypot(e.clientX - lt[0], e.clientY - lt[1]);
        const a = rel(lt[0], lt[1]), b = rel(e.clientX, e.clientY);
        wake(a[0], a[1], b[0], b[1], Math.min(900, d * 40));
      }
      lt = [e.clientX, e.clientY]; return;
    }
    tx = e.clientX; ty = e.clientY;
    if (!have) { have = true; sx = tx; sy = ty; }
    syncInside();
    if (inside && reduce) { sx = tx; sy = ty; place(); }
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    lt = [e.clientX, e.clientY];
    if (!reduce && gl && work.contains(e.target)) { const a = rel(e.clientX, e.clientY); drop(a[0], a[1], 2.6, 5); }
  }, { passive: true });
  addEventListener("pointerup", () => { lt = null; }, { passive: true });
  addEventListener("pointercancel", () => { lt = null; }, { passive: true });
  /* The tabs come in once the water has covered the whole screen, and go
     again if you scroll back up into the film. */
  if (!reduce) work.classList.add("arm");
  function reveal() {
    if (reduce) { work.classList.add("go"); return; }
    work.classList.toggle("go", work.getBoundingClientRect().top <= innerHeight * 0.03);
  }
  reveal();
  addEventListener("resize", reveal, { passive: true });
  let sq = false;
  addEventListener("scroll", () => { if (sq) return; sq = true; requestAnimationFrame(() => { sq = false; syncInside(); reveal(); }); }, { passive: true });
  root.addEventListener("pointerleave", () => surf.classList.remove("live"));
  root.addEventListener("pointerenter", () => { if (inside) surf.classList.add("live"); });
  addEventListener("pointerover", (e) => { surf.classList.toggle("big", !!(e.target.closest && e.target.closest("a"))); }, { passive: true });

  /* test hook, harmless in production */
  window.__water = { drop, wake, get on() { return !!(gl && artReady); }, get inside() { return inside; } };
})();

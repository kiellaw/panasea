/* ============ GAME: TANGKAP HATI ============ */
(function () {
  "use strict";

  const TARGET = 25; // jumlah hati yang harus ditangkap

  const scr = document.getElementById("game");
  const cv = document.getElementById("g-canvas");
  const ctx = cv.getContext("2d");
  const $ = function (id) { return document.getElementById(id); };

  const elIntro = $("g-intro");
  const elStart = $("g-start");
  const elHud = $("g-hud");
  const elFill = $("g-fill");
  const elCount = $("g-count");
  const elHint = $("g-hint");
  const elAgain = $("g-again");
  const lines = ["g-l0", "g-l2", "g-act"].map($);

  let W = 0, H = 0, dpr = 1;
  let raf = null, last = 0, T = 0, token = 0;
  let phase = "intro"; // intro | play | win
  let hearts = [], sparks = [], rings = [], floats = [], dust = [], fin = [];
  let caught = 0, spawnT = 0, combo = 0, lastCatch = -9;
  let finT0 = 0, finCX = 0, finCY = 0;

  /* ---------- sprite (digambar sekali, dipakai berulang) ---------- */
  const spr = {};

  function mkHeart(c1, c2, glow) {
    const s = 96;
    const c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    const cx = s / 2, cy = s / 2 + 2, u = 58;
    g.shadowColor = glow;
    g.shadowBlur = 16;
    g.beginPath();
    g.moveTo(cx, cy + u * 0.36);
    g.bezierCurveTo(cx - u * 0.62, cy - u * 0.02, cx - u * 0.36, cy - u * 0.52, cx, cy - u * 0.2);
    g.bezierCurveTo(cx + u * 0.36, cy - u * 0.52, cx + u * 0.62, cy - u * 0.02, cx, cy + u * 0.36);
    g.closePath();
    const gr = g.createLinearGradient(cx - u * 0.4, cy - u * 0.4, cx + u * 0.3, cy + u * 0.4);
    gr.addColorStop(0, c1);
    gr.addColorStop(1, c2);
    g.fillStyle = gr;
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.beginPath();
    g.ellipse(cx - u * 0.2, cy - u * 0.14, u * 0.09, u * 0.05, -0.7, 0, Math.PI * 2);
    g.fill();
    return c;
  }

  function mkGlow(rgb) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.2, "rgba(" + rgb + ",0.9)");
    gr.addColorStop(0.55, "rgba(" + rgb + ",0.25)");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  function initSprites() {
    if (spr.red) return;
    spr.red = mkHeart("#ff8fa0", "#e0113d", "rgba(255,40,80,0.9)");
    spr.pink = mkHeart("#ffd0dc", "#ff5d8f", "rgba(255,120,170,0.9)");
    spr.gold = mkHeart("#fff3b8", "#f0a91c", "rgba(255,200,70,0.95)");
    spr.gRed = mkGlow("255,60,90");
    spr.gPink = mkGlow("255,130,180");
    spr.gGold = mkGlow("255,205,90");
    spr.gBlue = mkGlow("143,176,220");
  }

  const GLOW = { red: "gRed", pink: "gPink", gold: "gGold" };
  const RGB = { red: "255,100,120", pink: "255,150,190", gold: "255,215,110" };

  /* ---------- ukuran ---------- */
  function resize() {
    const p = cv.parentElement;
    dpr = window.devicePixelRatio || 1;
    W = p.clientWidth;
    H = p.clientHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", function () {
    if (scr.classList.contains("active")) resize();
  });

  /* ---------- objek ---------- */
  function initDust() {
    dust = [];
    for (let i = 0; i < 38; i++) {
      dust.push({
        x: Math.random() * W,
        y: Math.random() * H,
        v: 6 + Math.random() * 14,
        sz: 5 + Math.random() * 9,
        ph: Math.random() * 6.28,
        a: 0.25 + Math.random() * 0.4
      });
    }
  }

  function spawn() {
    const gold = phase === "play" && caught >= 3 && Math.random() < 0.11;
    const kind = gold ? "gold" : Math.random() < 0.4 ? "pink" : "red";
    const sz = (gold ? 96 : 84) + Math.random() * 26;
    const m = sz * 0.3;
    const bx = m + Math.random() * (W - 2 * m);
    hearts.push({
      bx: bx,
      x: bx,
      y: -sz * 0.6,
      vy: (H * 0.15 + Math.random() * H * 0.1) * (1 + caught * 0.014) * (gold ? 1.25 : 1),
      sz: sz,
      sw: 8 + Math.random() * 16,
      sp: 1 + Math.random() * 1.4,
      ph: Math.random() * 6.28,
      rot: (Math.random() - 0.5) * 0.5,
      rv: (Math.random() - 0.5) * 0.8,
      kind: kind,
      cT: -1,
      rise: false
    });
  }

  function riser() {
    const sz = 36 + Math.random() * 30;
    const bx = Math.random() * W;
    hearts.push({
      bx: bx, x: bx, y: H + sz,
      vy: -(50 + Math.random() * 80),
      sz: sz, sw: 10 + Math.random() * 14, sp: 0.8 + Math.random(),
      ph: Math.random() * 6.28, rot: 0, rv: (Math.random() - 0.5) * 0.4,
      kind: Math.random() < 0.5 ? "pink" : "red", cT: -1, rise: true
    });
  }

  function burst(x, y, kind, n) {
    n = n || 16;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 150;
      const life = 0.7 + Math.random() * 0.4;
      sparks.push({
        x: x, y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: life, max: life,
        g: GLOW[kind],
        sz: 10 + Math.random() * 14
      });
    }
    rings.push({ x: x, y: y, r: 10, life: 0.45, max: 0.45, c: RGB[kind] });
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    elCount.textContent = caught + "/" + TARGET;
    elFill.style.width = (caught / TARGET) * 100 + "%";
  }

  function popHud() {
    elHud.classList.remove("pop");
    void elHud.offsetWidth;
    elHud.classList.add("pop");
  }

  /* ---------- input ---------- */
  cv.addEventListener("pointerdown", function (e) {
    if (phase !== "play") return;
    const r = cv.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const py = (e.clientY - r.top) * (H / r.height);

    let best = null, bd = 1e9;
    for (let i = 0; i < hearts.length; i++) {
      const h = hearts[i];
      if (h.cT >= 0 || h.rise) continue;
      const d = Math.hypot(px - h.x, py - h.y);
      const rad = h.sz * 0.34 + 14;
      if (d < rad && d < bd) { best = h; bd = d; }
    }

    if (!best) {
      combo = 0;
      rings.push({ x: px, y: py, r: 6, life: 0.4, max: 0.4, c: "255,255,255" });
      return;
    }
    tangkap(best);
  });

  function tangkap(h) {
    h.cT = 0;
    const gold = h.kind === "gold";
    const gain = gold ? 3 : 1;
    combo = T - lastCatch < 1.5 ? combo + 1 : 1;
    lastCatch = T;
    caught = Math.min(TARGET, caught + gain);

    burst(h.x, h.y, h.kind, gold ? 24 : 16);
    floats.push({ x: h.x, y: h.y - 22, t: "+" + gain, life: 0.9, max: 0.9, c: gold ? "255,217,120" : "255,208,216", s: 20 });
    if (combo >= 3) {
      floats.push({ x: h.x, y: h.y - 52, t: "combo x" + combo, life: 1.1, max: 1.1, c: "255,140,160", s: 14 });
    }

    elHint.classList.add("off");
    updateHud();
    popHud();
    if (navigator.vibrate) navigator.vibrate(12);
    if (caught >= TARGET) menang();
  }

  /* ---------- fase menang: hati terbentuk + pesan ---------- */
  function buatHatiAkhir() {
    const N = 300;
    finCX = W / 2;
    finCY = H * 0.32;
    const s = (W * 0.58) / 32;
    fin = [];
    for (let i = 0; i < N; i++) {
      const t = Math.random() * Math.PI * 2;
      let x = 16 * Math.pow(Math.sin(t), 3);
      let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      if (i % 5 > 1) {
        const k = Math.sqrt(Math.random());
        x *= k;
        y = (y + 2) * k - 2;
      }
      fin.push({
        x: Math.random() * W,
        y: H + 20 + Math.random() * 80,
        tx: finCX + x * s,
        ty: finCY - y * s,
        ph: Math.random() * 6.28,
        laju: 1.2 + Math.random() * 2.6,
        sz: 9 + Math.random() * 13,
        delay: Math.random() * 1.4,
        g: Math.random() < 0.25 ? "gPink" : "gRed"
      });
    }
  }

  function menang() {
    phase = "win";
    const my = ++token;
    hearts.forEach(function (h) {
      if (h.cT < 0 && !h.rise) burst(h.x, h.y, h.kind, 8);
    });
    hearts = [];
    elHud.classList.add("off");
    elHint.classList.add("off");
    buatHatiAkhir();
    finT0 = T;
    spawnT = 1.5;

    // [ms, indeks baris]
    [[2600, 0], [4600, 1], [7200, 2]].forEach(function (s) {
      setTimeout(function () {
        if (my === token) lines[s[1]].classList.add("on");
      }, s[0]);
    });
  }

  /* ---------- loop ---------- */
  function update(dt) {
    // spawn
    spawnT -= dt;
    if (spawnT <= 0) {
      if (phase === "intro") {
        spawn();
        spawnT = 1.1;
      } else if (phase === "play") {
        spawn();
        spawnT = Math.max(0.4, 0.95 - caught * 0.024) * (0.8 + Math.random() * 0.5);
      } else {
        riser();
        spawnT = 0.45;
      }
    }

    // hati
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      if (h.cT >= 0) {
        h.cT += dt;
        if (h.cT > 0.28) hearts.splice(i, 1);
        continue;
      }
      h.y += h.vy * dt;
      h.x = h.bx + Math.sin(T * h.sp + h.ph) * h.sw;
      h.rot += h.rv * dt * 0.5;
      if (h.y > H + h.sz || h.y < -h.sz * 1.5) hearts.splice(i, 1);
    }

    // percikan
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.vx *= 1 - 2.2 * dt;
      s.vy = s.vy * (1 - 2.2 * dt) + 160 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) { rings.splice(i, 1); continue; }
      r.r += 120 * dt;
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      if (f.life <= 0) { floats.splice(i, 1); continue; }
      f.y -= 38 * dt;
    }

    // debu
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      d.y -= d.v * dt;
      if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
    }

    // hati akhir
    if (phase === "win") {
      const e = T - finT0;
      const k = 1 - Math.pow(0.03, dt);
      const sc = e > 3.2 ? 1 + 0.035 * Math.sin((e - 3.2) * 4.2) : 1;
      for (let i = 0; i < fin.length; i++) {
        const p = fin[i];
        if (e < p.delay) continue;
        const tx = finCX + (p.tx - finCX) * sc;
        const ty = finCY + (p.ty - finCY) * sc;
        p.x += (tx - p.x) * k + Math.sin(e * 3 + p.ph) * 0.12;
        p.y += (ty - p.y) * k + Math.cos(e * 3 + p.ph) * 0.12;
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    // debu bintang
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      ctx.globalAlpha = d.a * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(T * 1.6 + d.ph)));
      ctx.drawImage(spr.gBlue, d.x - d.sz / 2, d.y - d.sz / 2, d.sz, d.sz);
    }

    // hati yang membentuk bentuk hati
    if (phase === "win") {
      const e = T - finT0;
      for (let i = 0; i < fin.length; i++) {
        const p = fin[i];
        if (e < p.delay) continue;
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(e * p.laju + p.ph));
        ctx.globalAlpha = Math.min(1, (e - p.delay) * 1.5) * tw;
        ctx.drawImage(spr[p.g], p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
      }
    }

    // halo di belakang hati
    for (let i = 0; i < hearts.length; i++) {
      const h = hearts[i];
      if (h.cT >= 0) continue;
      const a = alphaHati(h) * (phase === "intro" ? 0.5 : 1);
      ctx.globalAlpha = 0.4 * a;
      const gs = h.sz * 1.5;
      ctx.drawImage(spr[GLOW[h.kind]], h.x - gs / 2, h.y - gs / 2, gs, gs);
    }

    // percikan
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.drawImage(spr[s.g], s.x - s.sz / 2, s.y - s.sz / 2, s.sz, s.sz);
    }

    // cincin
    ctx.lineWidth = 2;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      ctx.strokeStyle = "rgba(" + r.c + "," + Math.max(0, (r.life / r.max) * 0.8) + ")";
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // badan hati
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < hearts.length; i++) {
      const h = hearts[i];
      let a, scale = 1;
      if (h.cT >= 0) {
        const q = h.cT / 0.28;
        a = 1 - q;
        scale = 1 + q * 0.7;
      } else {
        a = alphaHati(h) * (phase === "intro" ? 0.5 : 1);
      }
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.scale(scale, scale);
      ctx.drawImage(spr[h.kind], -h.sz / 2, -h.sz / 2, h.sz, h.sz);
      ctx.restore();
    }

    // teks melayang (+1, combo)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < floats.length; i++) {
      const f = floats[i];
      const q = f.life / f.max;
      ctx.globalAlpha = Math.min(1, q * 1.6);
      ctx.fillStyle = "rgb(" + f.c + ")";
      ctx.font = "700 " + f.s + "px -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(f.t, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function alphaHati(h) {
    if (h.rise) return 0.5 * Math.max(0, Math.min(1, h.y / 120));
    if (h.y > H - 70) return Math.max(0, Math.min(1, (H - h.y + 10) / 80));
    return 1;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    T += dt;
    update(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- buka / tutup / mulai ---------- */
  function buka() {
    initSprites();
    resize();
    token++;
    phase = "intro";
    hearts = []; sparks = []; rings = []; floats = []; fin = [];
    caught = 0; combo = 0; spawnT = 0.3;
    initDust();
    updateHud();
    elIntro.classList.remove("off");
    elHud.classList.add("off");
    elHint.classList.add("off");
    lines.forEach(function (l) { l.classList.remove("on"); });
    last = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function tutup() {
    token++;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function mulai() {
    phase = "play";
    hearts = []; sparks = []; rings = []; floats = [];
    caught = 0; combo = 0; spawnT = 0.2;
    updateHud();
    elIntro.classList.add("off");
    elHud.classList.remove("off");
    elHint.classList.remove("off");
  }

  elStart.addEventListener("click", mulai);

  elAgain.addEventListener("click", function () {
    buka();
    mulai();
  });

  // sambung ke navigasi yang udah ada
  const _goToSebelumnya = goTo;
  goTo = function (id) {
    _goToSebelumnya(id);
    tutup();
    if (id === "game") buka();
  };
})();
/* ============ NAVIGASI ============ */
document.querySelectorAll("#app-grid .app").forEach(function (b) {
  b.addEventListener("click", function () {
    goTo(b.dataset.app);
  });
});

document.querySelectorAll("[data-back]").forEach(function (b) {
  b.addEventListener("click", function () {
    goTo("home");
  });
});

const _goToAsli = goTo;
goTo = function (id) {
  _goToAsli(id);
  stopKunang();
  if (id === "love") startKunang();
  if (id === "foto") bukaFoto();
  stopDM();
  if (id === "instagram") mulaiDM();
};

/* ============ FOTO: POLAROID ============ */
// Ganti src dengan foto lu (taruh di folder "foto/"). Kalau gak ketemu, tampil kotak kosong.
const FOTO = [
  { src: "letda.jpeg", cap: "peak & bimasakti" },
  { src: "jenggot.jpeg", cap: "''filter ini bagus''" },
  { src: "haha.jpeg", cap: "EHKOLUCU" },
  { src: "natal.jpeg", cap: "INIJUGALUCU" },
  { src: "candid.jpeg", cap: "my model candid gwa" },
  { src: "amal.jpeg", cap: "siapa maw dibaca amalnya?" },
];

const stage = document.getElementById("foto-stage");
const fotoCount = document.getElementById("foto-count");
const fotoDots = document.getElementById("foto-dots");
let fi = 0;
let cur = null;
let curRot = 0;
let busy = false;

FOTO.forEach(function () {
  fotoDots.appendChild(document.createElement("span"));
});

function buatPolaroid(i, dir) {
  const d = FOTO[i];
  const el = document.createElement("div");
  el.className = "polaroid masuk";
  curRot = Math.round((Math.random() * 8 - 4) * 10) / 10;
  el.style.transform = "rotate(" + curRot + "deg)";
  el.style.setProperty("--dir", dir);
  el.innerHTML =
    '<div class="pic"><i class="ti ti-photo"></i><img alt=""></div><p class="cap"></p>';
  el.querySelector(".cap").textContent = d.cap;
  const img = el.querySelector("img");
  img.addEventListener("error", function () { img.remove(); });
  img.src = d.src;
  el.addEventListener("animationend", function () {
    el.classList.remove("masuk");
    busy = false;
  }, { once: true });
  return el;
}

function updateFotoUI() {
  fotoCount.textContent = fi + 1 + "/" + FOTO.length;
  fotoDots.querySelectorAll("span").forEach(function (s, i) {
    s.classList.toggle("on", i === fi);
  });
}

function gantiFoto(dir) {
  if (busy) return;
  busy = true;
  const lama = cur;
  fi = (fi + dir + FOTO.length) % FOTO.length;
  if (lama) {
    lama.style.setProperty("--dir", dir);
    lama.classList.add("keluar");
    setTimeout(function () { lama.remove(); }, 480);
  }
  cur = buatPolaroid(fi, dir);
  stage.appendChild(cur);
  updateFotoUI();
}

function bukaFoto() {
  stage.innerHTML = "";
  fi = 0;
  busy = true;
  cur = buatPolaroid(0, 1);
  stage.appendChild(cur);
  updateFotoUI();
}

let startX = null;
let dx = 0;

stage.addEventListener("pointerdown", function (e) {
  if (busy || !cur) return;
  startX = e.clientX;
  dx = 0;
  cur.style.transition = "none";
  stage.setPointerCapture(e.pointerId);
});

stage.addEventListener("pointermove", function (e) {
  if (startX === null) return;
  dx = e.clientX - startX;
  cur.style.transform = "translateX(" + dx + "px) rotate(" + (curRot + dx / 14) + "deg)";
});

function lepasGeser() {
  if (startX === null) return;
  startX = null;
  if (Math.abs(dx) > 60) {
    gantiFoto(dx < 0 ? 1 : -1);
  } else if (cur) {
    cur.style.transition = "transform 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.3)";
    cur.style.transform = "rotate(" + curRot + "deg)";
  }
}

stage.addEventListener("pointerup", lepasGeser);
stage.addEventListener("pointercancel", lepasGeser);

document.addEventListener("keydown", function (e) {
  if (!document.getElementById("foto").classList.contains("active")) return;
  if (e.key === "ArrowRight") gantiFoto(1);
  if (e.key === "ArrowLeft") gantiFoto(-1);
});

/* ============ KALENDER: KUNANG-KUNANG ============ */
const KAL_TEKS = "LOVE";
const kv = document.getElementById("kal-canvas");
const kctx = kv.getContext("2d");
const kcap = document.getElementById("kal-cap");
let kRaf = null;
let kP = [];
let kW = 0, kH = 0, kT0 = 0;
let kSprite = null;

function buatSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,230,230,1)");
  grad.addColorStop(0.18, "rgba(255,70,90,0.95)");
  grad.addColorStop(0.5, "rgba(230,20,50,0.28)");
  grad.addColorStop(1, "rgba(200,0,30,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function acak(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

function titikTeks(n) {
  const oc = document.createElement("canvas");
  oc.width = kW;
  oc.height = kH;
  const g = oc.getContext("2d");
  let size = 100;
  g.font = "900 " + size + "px Arial Black, Arial, sans-serif";
  size = size * (kW * 0.82) / g.measureText(KAL_TEKS).width;
  g.font = "900 " + size + "px Arial Black, Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(KAL_TEKS, kW / 2, kH / 2);
  const data = g.getImageData(0, 0, kW, kH).data;
  const pts = [];
  for (let y = 0; y < kH; y += 3) {
    for (let x = 0; x < kW; x += 3) {
      if (data[(y * kW + x) * 4 + 3] > 128) pts.push({ x: x, y: y });
    }
  }
  acak(pts);
  const out = [];
  for (let i = 0; i < n; i++) out.push(pts[i % pts.length]);
  return out;
}

function titikHati(n) {
  const s = (kW * 0.78) / 34;
  const cx = kW / 2;
  const cy = kH / 2 - 4 * s;
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = Math.random() * Math.PI * 2;
    let x = 16 * Math.pow(Math.sin(t), 3);
    let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    if (i % 5 > 1) {
      const k = Math.sqrt(Math.random());
      x *= k;
      y = (y + 2) * k - 2;
    }
    out.push({ x: cx + x * s, y: cy - y * s });
  }
  return out;
}

function startKunang() {
  const r = kv.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  kW = Math.round(kv.parentElement.clientWidth);
  kH = Math.round(kv.parentElement.clientHeight);
  kv.width = kW * dpr;
  kv.height = kH * dpr;
  kctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!kSprite) kSprite = buatSprite();
  kcap.classList.remove("on");

  const N = 380;
  const tTeks = titikTeks(N);
  const tHati = titikHati(N);
  kP = [];
  for (let i = 0; i < N; i++) {
    kP.push({
      x: Math.random() * kW,
      y: Math.random() * kH,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      ukuran: 0.5 + Math.random() * 0.7,
      fase: Math.random() * 6.28,
      laju: 1.2 + Math.random() * 2.6,
      tunda: Math.random() * 1.3,
      teks: tTeks[i],
      hati: tHati[i]
    });
  }
  kT0 = performance.now();
  kRaf = requestAnimationFrame(loopKunang);
}

function stopKunang() {
  if (kRaf) cancelAnimationFrame(kRaf);
  kRaf = null;
}

function loopKunang(now) {
  const e = (now - kT0) / 1000;
  // fase: 0-3s berkeliaran, 3-7.5s huruf LOVE, setelah itu hati
  const fase = e < 3 ? 0 : e < 7.5 ? 1 : 2;
  const mulai = fase === 1 ? 3 : 7.5;
  const denyut = fase === 2 && e > 9.5 ? 1 + 0.035 * Math.sin((e - 9.5) * 4.2) : 1;
  if (fase === 2 && e > 9) kcap.classList.add("on");

  kctx.globalCompositeOperation = "source-over";
  kctx.fillStyle = "rgba(0,0,0,0.35)";
  kctx.fillRect(0, 0, kW, kH);
  kctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < kP.length; i++) {
    const p = kP[i];
    if (fase === 0 || e - mulai < p.tunda) {
      p.vx += (Math.random() - 0.5) * 0.12;
      p.vy += (Math.random() - 0.5) * 0.12;
      p.vx = Math.max(-1.1, Math.min(1.1, p.vx));
      p.vy = Math.max(-1.1, Math.min(1.1, p.vy));
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > kW) p.vx *= -1;
      if (p.y < 0 || p.y > kH) p.vy *= -1;
    } else {
      const tg = fase === 1 ? p.teks : p.hati;
      const tx = fase === 2 ? kW / 2 + (tg.x - kW / 2) * denyut : tg.x;
      const ty = fase === 2 ? kH / 2 + (tg.y - kH / 2) * denyut : tg.y;
      p.x += (tx - p.x) * 0.055 + Math.sin(e * 3 + p.fase) * 0.15;
      p.y += (ty - p.y) * 0.055 + Math.cos(e * 3 + p.fase) * 0.15;
    }
    const kedip = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(e * p.laju + p.fase));
    const sz = 22 * p.ukuran;
    kctx.globalAlpha = kedip;
    kctx.drawImage(kSprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
  }
  kctx.globalAlpha = 1;
  kRaf = requestAnimationFrame(loopKunang);
}

kv.addEventListener("click", function () {
  stopKunang();
  startKunang();
});


/* ============ INSTAGRAM DM ============ */
// w: "me" = lu, "her" = dia. reply = pesan yang di-reply (replyTo: siapa yang nulis pesan itu)
const DM = [
  { w: "me", t: "ikut", ket: "Kamu membalas story-nya", sub: "Story konser btw" },
  { w: "her", t: "gaskan ki ikut surfingg" },
  { w: "me", t: "pegangin tas gua" },
  { w: "her", t: "ada konser tuh the adams" },
  { w: "her", t: "WKWKKWKW", reply: "pegangin tas gua", replyTo: "me" },
  { w: "me", t: "dimanaa jie", reply: "ada konser tuh the adams", replyTo: "her" },
  { w: "her", t: "dimana mana hatiku senang" },
  { w: "her", t: "di gor pajaran" }
];

const dmList = document.getElementById("dm-list");
let dmToken = 0;

function stopDM() {
  dmToken++;
}

function tunggu(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

function elDM(cls, teks) {
  const e = document.createElement("div");
  e.className = cls;
  if (teks) e.textContent = teks;
  return e;
}

function buatBaris(m) {
  const row = elDM("dm-row " + m.w);
  if (m.w === "her") {
    const av = elDM("dm-mini");
    av.innerHTML = '<i class="ti ti-user"></i><img src="amal.jpeg" alt="">';
    row.appendChild(av);
  }
  const col = elDM("dm-col");
  if (m.ket) {
    col.appendChild(elDM("dm-ket", m.ket));
    col.appendChild(elDM("dm-quote story", m.sub));
  }
  if (m.reply) {
    const label = m.w === m.replyTo
      ? (m.w === "me" ? "Kamu membalas diri sendiri" : "Membalas dirinya sendiri")
      : (m.w === "me" ? "Kamu membalas" : "Membalas kamu");
    col.appendChild(elDM("dm-ket", label));
    col.appendChild(elDM("dm-quote " + m.replyTo, m.reply));
  }
  col.appendChild(elDM("dm-bubble", m.t));
  row.appendChild(col);
  return row;
}

function ketik() {
  const row = elDM("dm-row her typing");
  const av = elDM("dm-mini");
  av.innerHTML = '<i class="ti ti-user"></i><img src="amal.jpeg" alt="">';
  row.appendChild(av);
  const b = elDM("dm-bubble");
  b.innerHTML = "<i></i><i></i><i></i>";
  const col = elDM("dm-col");
  col.appendChild(b);
  row.appendChild(col);
  return row;
}

function scrollBawah() {
  dmList.scrollTo({ top: dmList.scrollHeight, behavior: "smooth" });
}

async function mulaiDM() {
  const token = ++dmToken;
  dmList.innerHTML = "";
  await tunggu(900);
  for (let i = 0; i < DM.length; i++) {
    if (token !== dmToken) return;
    const m = DM[i];
    if (m.w === "her") {
      const t = ketik();
      dmList.appendChild(t);
      scrollBawah();
      await tunggu(1000);
      if (token !== dmToken) return;
      t.remove();
    } else {
      await tunggu(650);
      if (token !== dmToken) return;
    }
    dmList.appendChild(buatBaris(m));
    scrollBawah();
    await tunggu(450);
  }
}

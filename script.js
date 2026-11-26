const KODE = "230409";

const lockInfo = document.getElementById("lock-info");
const passcode = document.getElementById("passcode");
const dotsBox = document.getElementById("dots");
const dots = document.querySelectorAll("#dots span");
const errorText = document.getElementById("error");
const keypad = document.getElementById("keypad");
const dateEl = document.getElementById("lock-date");
const timeEl = document.getElementById("lock-time");

let input = "";
let locked = false;

const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const bulan = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function updateClock() {
  const now = new Date();
  const jam = String(now.getHours()).padStart(2, "0");
  const menit = String(now.getMinutes()).padStart(2, "0");
  timeEl.textContent = jam + ":" + menit;
  dateEl.textContent = hari[now.getDay()] + ", " + now.getDate() + " " + bulan[now.getMonth()];
}

updateClock();
setInterval(updateClock, 1000);

lockInfo.addEventListener("click", function () {
  siapkanMusik();
  lockInfo.classList.add("hidden");
  passcode.classList.remove("hidden");
});

function updateDots() {
  dots.forEach(function (dot, i) {
    dot.classList.toggle("filled", i < input.length);
  });
}

keypad.addEventListener("click", function (e) {
  const btn = e.target.closest("button");
  if (!btn || locked) return;

  const key = btn.dataset.key;
  errorText.textContent = "";

  if (key === "del") {
    input = input.slice(0, -1);
  } else if (input.length < KODE.length) {
    input += key;
  }

  updateDots();

  if (input.length === KODE.length) {
    locked = true;
    setTimeout(cekKode, 250);
  }
});

function cekKode() {
  if (input === KODE) {
    goTo("home");
    mulaiMusik();
    return;
  }

  errorText.textContent = "Kodenya salah, coba lagi";
  dotsBox.classList.add("shake");

  setTimeout(function () {
    dotsBox.classList.remove("shake");
    input = "";
    updateDots();
    locked = false;
  }, 450);
}

function goTo(id) {
  const target = document.getElementById(id);

  if (!target) {
    errorText.textContent = "Kodenya bener! Layar tujuan belum dibuat";
    return;
  }

  document.querySelectorAll(".screen").forEach(function (s) {
    s.classList.remove("active");
  });
  target.classList.add("active");
}
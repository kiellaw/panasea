const musik = document.getElementById("musik");
const widget = document.getElementById("music-widget");
const playBtn = document.getElementById("play-btn");
const playIcon = playBtn.querySelector("i");
const barFill = document.getElementById("bar-fill");
const homeTime = document.getElementById("home-time");

function updateHomeTime() {
  const now = new Date();
  const jam = String(now.getHours()).padStart(2, "0");
  const menit = String(now.getMinutes()).padStart(2, "0");
  homeTime.textContent = jam + ":" + menit;
}

updateHomeTime();
setInterval(updateHomeTime, 1000);

function siapkanMusik() {
  musik.muted = true;
  musik.play().then(function () {
    musik.pause();
    musik.currentTime = 0;
    musik.muted = false;
  }).catch(function () {
    musik.muted = false;
  });
}

function mulaiMusik() {
  musik.play().catch(function () {});
}

musik.addEventListener("play", function () {
  widget.classList.remove("paused");
  playIcon.className = "ti ti-player-pause";
});

musik.addEventListener("pause", function () {
  widget.classList.add("paused");
  playIcon.className = "ti ti-player-play";
});

musik.addEventListener("timeupdate", function () {
  if (!isFinite(musik.duration)) return;
  barFill.style.width = (musik.currentTime / musik.duration) * 100 + "%";
});

playBtn.addEventListener("click", function () {
  if (musik.paused) {
    musik.play().catch(function () {});
  } else {
    musik.pause();
  }
});
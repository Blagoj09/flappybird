(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = 480,
    H = 640;
  canvas.width = W;
  canvas.height = H;

  const skinList = document.getElementById("skinList");
  const startBtn = document.getElementById("startBtn");
  const startBtnBottom = document.getElementById("startBtnBottom");
  const overlayStart = document.getElementById("overlayStart");
  const retryBtn = document.getElementById("retryBtn");
  const retryBtnBottom = document.getElementById("retryBtnBottom");
  const retryBtn2 = document.getElementById("retryBtn2");
  const homeBtn = document.getElementById("homeBtn");
  const homeBtn2 = document.getElementById("homeBtn2");
  const pauseBtn = document.getElementById("pauseBtn");
  const pauseBtnRight = document.getElementById("pauseBtnRight");
  const muteBtn = document.getElementById("muteBtn");
  const muteBtnRight = document.getElementById("muteBtnRight");
  const menuOverlay = document.getElementById("menuOverlay");
  const gameOverEl = document.getElementById("gameOver");
  const finalScoreEl = document.getElementById("finalScore");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");

  let running = false,
    paused = false,
    mute = false;
  let frames = 0,
    score = 0,
    best = parseInt(localStorage.getItem("fm_best") || 0, 10);
  bestEl.textContent = `Best: ${best}`;

  const skins = [
    { name: "Classic", color: "#FFD166" },
    { name: "Neon", color: "#06b6d4" },
    { name: "Pink", color: "#f472b6" },
    { name: "Green", color: "#34d399" },
    { name: "Steel", color: "#94a3b8" },
  ];
  let skinIndex = parseInt(localStorage.getItem("fm_skin") || 0, 10) || 0;

  const gap = 150,
    pipeW = 80,
    pipeSpeed = 2.2;
  let pipes = [];
  const bird = { x: 120, y: H / 2 - 20, vy: 0, w: 34, h: 24, rot: 0 };
  const gravity = 0.45,
    flapPower = -8.6,
    terminal = 12;

  let audioCtx = null;
  function initAudio() {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      audioCtx = null;
    }
  }
  function beep(freq, time = 0.06) {
    if (!audioCtx || mute) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.value = 0.08;
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + time);
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }
  function reset() {
    frames = 0;
    score = 0;
    pipes = [];
    bird.y = H / 2 - 20;
    bird.vy = 0;
    bird.rot = 0;
    best = parseInt(localStorage.getItem("fm_best") || 0, 10) || 0;
    scoreEl.textContent = score;
    bestEl.textContent = `Best: ${best}`;
  }
  function spawnPipe() {
    const topH = rand(60, H - gap - 120);
    pipes.push({ x: W, top: topH, bottom: topH + gap });
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0f172a");
    g.addColorStop(1, "#071029");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#041025";
    ctx.fillRect(0, H - 60, W, 60);

    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.02 + i * 0.01;
      ctx.beginPath();
      ctx.ellipse(
        50 + i * 80,
        80 + (frames % 300) / 3,
        120,
        40,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = r || 6;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawPipes() {
    ctx.fillStyle = "#0ea5b1";
    pipes.forEach((pipe) => {
      roundRect(ctx, pipe.x, 0, pipeW, pipe.top, 8);
      ctx.fill();
      roundRect(ctx, pipe.x, pipe.bottom, pipeW, H - pipe.bottom - 60, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.06)";
      ctx.fillRect(pipe.x, pipe.top - 12, pipeW, 12);
      ctx.fillRect(pipe.x, pipe.bottom, pipeW, 12);
      ctx.fillStyle = "#0ea5b1";
    });
  }

  function drawBird() {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(bird.rot);
    ctx.fillStyle = skins[skinIndex].color;
    roundRect(ctx, -bird.w / 2, -bird.h / 2, bird.w, bird.h, 6);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(bird.w * 0.12, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(bird.w * 0.18, -2, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(0,0,0,0.06)";
    const wing = Math.sin(frames / 4) * 6;
    ctx.beginPath();
    ctx.ellipse(-2, 4 + wing, 12, 6, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function update() {
    if (!running || paused) return;
    frames++;

    bird.vy += gravity;
    if (bird.vy > terminal) bird.vy = terminal;
    bird.y += bird.vy;
    bird.rot = Math.max(-0.6, Math.min(1.2, bird.vy / 10));
    if (frames % 110 === 0) spawnPipe();

    for (let i = pipes.length - 1; i >= 0; i--) {
      pipes[i].x -= pipeSpeed;
      if (!pipes[i].scored && pipes[i].x + pipeW < bird.x) {
        pipes[i].scored = true;
        score++;
        scoreEl.textContent = score;
        beep(880, 0.06);
        if (score > best) {
          best = score;
          localStorage.setItem("fm_best", best);
          bestEl.textContent = `Best: ${best}`;
        }
      }
      if (pipes[i].x + pipeW < -50) pipes.splice(i, 1);
    }

    if (bird.y + bird.h / 2 > H - 60) {
      endGame();
      return;
    }
    if (bird.y - bird.h / 2 < 0) {
      bird.y = bird.h / 2;
      bird.vy = 0;
    }

    for (const p of pipes) {
      if (bird.x + bird.w / 2 > p.x && bird.x - bird.w / 2 < p.x + pipeW) {
        if (bird.y - bird.h / 2 < p.top || bird.y + bird.h / 2 > p.bottom) {
          endGame();
          return;
        }
      }
    }
  }

  function render() {
    drawBackground();
    drawPipes();
    drawBird();
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  function flap() {
    if (!running) startGame();
    if (paused) return;
    bird.vy = flapPower;
    beep(1200, 0.04);
  }

  function startGame() {
    reset();
    running = true;
    paused = false;
    menuOverlay.classList.add("hidden");
    gameOverEl.classList.add("hidden");
    initAudio();
  }

  function endGame() {
    running = false;
    gameOverEl.classList.remove("hidden");
    finalScoreEl.textContent = `Score: ${score}`;
    beep(90, 0.18);
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      flap();
    }
    if (e.key === "p") {
      paused = !paused;
      updatePauseText();
    }
  });
  canvas.addEventListener("mousedown", () => flap());
  canvas.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      flap();
    },
    { passive: false }
  );

  const allStart = [startBtn, startBtnBottom, overlayStart];
  allStart.forEach((b) => {
    if (b) b.addEventListener("click", startGame);
  });

  const allRetry = [retryBtn, retryBtnBottom, retryBtn2];
  allRetry.forEach((b) => {
    if (b) b.addEventListener("click", startGame);
  });

  const allHome = [homeBtn, homeBtn2];
  allHome.forEach((b) => {
    if (b)
      b.addEventListener("click", () => {
        menuOverlay.classList.remove("hidden");
        gameOverEl.classList.add("hidden");
        running = false;
      });
  });

  [pauseBtn, pauseBtnRight].forEach((b) => {
    if (b)
      b.addEventListener("click", () => {
        paused = !paused;
        updatePauseText();
      });
  });
  [muteBtn, muteBtnRight].forEach((b) => {
    if (b)
      b.addEventListener("click", () => {
        mute = !mute;
        updateMuteText();
      });
  });

  function updatePauseText() {
    const text = paused ? "Resume" : "Pause";
    if (pauseBtn) pauseBtn.textContent = text;
    if (pauseBtnRight) pauseBtnRight.textContent = text;
  }
  function updateMuteText() {
    const text = mute ? "Unmute" : "Mute";
    if (muteBtn) muteBtn.textContent = text;
    if (muteBtnRight) muteBtnRight.textContent = text;
  }

  function renderSkins() {
    skinList.innerHTML = "";
    skins.forEach((s, i) => {
      const el = document.createElement("div");
      el.className = "skinItem";
      el.title = s.name;
      if (i === skinIndex) el.classList.add("selected");
      el.innerHTML = `<svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg"><rect rx="8" width="36" height="36" fill="${s.color}"/></svg>`;
      el.addEventListener("click", () => {
        skinIndex = i;
        localStorage.setItem("fm_skin", skinIndex);
        document
          .querySelectorAll(".skinItem")
          .forEach((n) => n.classList.remove("selected"));
        el.classList.add("selected");
      });
      skinList.appendChild(el);
    });
  }

  renderSkins();

  menuOverlay.classList.remove("hidden");
  loop();
})();

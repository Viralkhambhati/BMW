const FRAME_COUNT = 200;
const MIN_READY_FRAMES = 120;
const PRELOAD_CONCURRENCY = 10;
const BACKGROUND_CONCURRENCY = 6;
const SMOOTHING = 0.16;

const canvas = document.getElementById("sequence-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const hero = document.getElementById("hero");
const loadingOverlay = document.getElementById("loading-overlay");
const loadingRing = document.getElementById("loading-ring");
const loadingPercent = document.getElementById("loading-percent");

const frameImages = new Array(FRAME_COUNT);
const frameLoaded = new Array(FRAME_COUNT).fill(false);

let currentFrame = -1;
let smoothProgress = 0;
let targetProgress = 0;
let resizeRaf = 0;

function framePath(index) {
  const n = String(index + 1).padStart(3, "0");
  return `sequence/ezgif-frame-${n}.png`;
}

function updateLoadingUI(loadedCount) {
  const progress = Math.min(100, Math.round((loadedCount / MIN_READY_FRAMES) * 100));
  const progressDeg = `${Math.round((progress / 100) * 360)}deg`;
  loadingPercent.textContent = `${progress}%`;
  loadingRing.style.setProperty("--progress", progressDeg);
}

function loadFrame(index, onPrimaryLoaded) {
  return new Promise((resolve) => {
    if (frameLoaded[index]) {
      resolve(true);
      return;
    }

    const image = new Image();
    image.decoding = "async";
    image.loading = "eager";

    const done = (ok) => {
      if (ok) {
        frameImages[index] = image;
        frameLoaded[index] = true;
      }
      if (index < MIN_READY_FRAMES) {
        onPrimaryLoaded();
      }
      resolve(ok);
    };

    image.onload = () => done(true);
    image.onerror = () => done(false);
    image.src = framePath(index);
  });
}

async function preloadRange(start, end, concurrency, onPrimaryLoaded) {
  let cursor = start;
  const workers = Array.from({ length: concurrency }, async () => {
    while (cursor < end) {
      const index = cursor;
      cursor += 1;
      await loadFrame(index, onPrimaryLoaded);
    }
  });
  await Promise.all(workers);
}

function setCanvasSize() {
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const width = Math.floor(window.innerWidth * dpr);
  const height = Math.floor(window.innerHeight * dpr);

  if (canvas.width === width && canvas.height === height) {
    return;
  }

  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawImageToCanvas(image) {
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  if (!iw || !ih) return;

  const scale = Math.max(cw / iw, ch / ih);
  const drawW = iw * scale;
  const drawH = ih * scale;
  const x = (cw - drawW) / 2;
  const y = (ch - drawH) / 2;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(image, x, y, drawW, drawH);
}

function drawNearestFrame(index) {
  if (frameLoaded[index]) {
    drawImageToCanvas(frameImages[index]);
    currentFrame = index;
    return;
  }

  for (let offset = 1; offset < FRAME_COUNT; offset += 1) {
    const prev = index - offset;
    const next = index + offset;

    if (prev >= 0 && frameLoaded[prev]) {
      drawImageToCanvas(frameImages[prev]);
      currentFrame = prev;
      return;
    }
    if (next < FRAME_COUNT && frameLoaded[next]) {
      drawImageToCanvas(frameImages[next]);
      currentFrame = next;
      return;
    }
  }
}

function getScrollProgress() {
  const rect = hero.getBoundingClientRect();
  const scrollLength = hero.offsetHeight - window.innerHeight;
  const scrolled = -rect.top;
  return Math.min(1, Math.max(0, scrolled / Math.max(1, scrollLength)));
}

function onScroll() {
  targetProgress = getScrollProgress();
}

function animate() {
  smoothProgress += (targetProgress - smoothProgress) * SMOOTHING;

  const nextFrame = Math.min(
    FRAME_COUNT - 1,
    Math.floor(smoothProgress * (FRAME_COUNT - 1))
  );

  if (nextFrame !== currentFrame) {
    drawNearestFrame(nextFrame);
  }

  requestAnimationFrame(animate);
}

function hideLoader() {
  loadingOverlay.classList.add("is-hidden");
  document.body.classList.remove("is-loading");
}

function initExperience() {
  setCanvasSize();
  onScroll();
  drawNearestFrame(0);
  animate();
  hideLoader();
}

function bindEvents() {
  window.addEventListener(
    "resize",
    () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        setCanvasSize();
        drawNearestFrame(currentFrame < 0 ? 0 : currentFrame);
      });
    },
    { passive: true }
  );

  window.addEventListener("scroll", onScroll, { passive: true });
}

async function startLoadingPipeline() {
  let primaryLoaded = 0;
  updateLoadingUI(0);

  await preloadRange(0, MIN_READY_FRAMES, PRELOAD_CONCURRENCY, () => {
    primaryLoaded += 1;
    updateLoadingUI(primaryLoaded);
  });

  initExperience();

  preloadRange(
    MIN_READY_FRAMES,
    FRAME_COUNT,
    BACKGROUND_CONCURRENCY,
    () => {}
  );
}

bindEvents();
startLoadingPipeline();

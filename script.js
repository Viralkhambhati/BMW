const FRAME_COUNT = 200;
const canvas = document.getElementById("sequence-canvas");
const ctx = canvas.getContext("2d");
const hero = document.getElementById("hero");

const frameImages = Array.from({ length: FRAME_COUNT }, (_, idx) => {
  const n = String(idx + 1).padStart(3, "0");
  const img = new Image();
  img.src = `sequence/ezgif-frame-${n}.png`;
  return img;
});

let currentFrame = 0;
let smoothProgress = 0;

function setCanvasSize() {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawFrame(currentFrame);
}

function drawFrame(frameIndex) {
  const image = frameImages[frameIndex];
  if (!image || !image.complete) return;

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

function getScrollProgress() {
  const rect = hero.getBoundingClientRect();
  const scrollLength = hero.offsetHeight - window.innerHeight;
  const scrolled = -rect.top;
  return Math.min(1, Math.max(0, scrolled / Math.max(1, scrollLength)));
}

function animate() {
  const target = getScrollProgress();
  smoothProgress += (target - smoothProgress) * 0.12;

  const nextFrame = Math.min(
    FRAME_COUNT - 1,
    Math.floor(smoothProgress * (FRAME_COUNT - 1))
  );

  if (nextFrame !== currentFrame) {
    currentFrame = nextFrame;
    drawFrame(currentFrame);
  }

  requestAnimationFrame(animate);
}

frameImages[0].addEventListener("load", () => {
  setCanvasSize();
  drawFrame(0);
});

window.addEventListener("resize", setCanvasSize);
window.addEventListener("load", () => {
  setCanvasSize();
  animate();
});

import { ASSETS } from '../data/words';

export interface SpriteBundle {
  background: HTMLImageElement | null;
  santa: HTMLCanvasElement | null;
  gift: HTMLCanvasElement | null;
  candle: HTMLCanvasElement | null;
  tree: HTMLCanvasElement | null;
  cake: HTMLCanvasElement | null;
}

// Removes flat pure-white exterior background using edge-connected BFS flood-fill.
// Preserves interior white details (Santa's beard, candle wax, cake frosting) completely!
function cutoutWhiteBackground(img: HTMLImageElement): HTMLCanvasElement {
  const maxSize = 440;
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const isBgCandidate = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return r >= 230 && g >= 230 && b >= 230 && max - min <= 26;
  };

  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgCandidate(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Gentle 1px edge anti-aliasing feather against remaining light pixels next to transparent bg
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const nearBg =
        visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
      if (nearBg && r > 205 && g > 205 && b > 205) {
        const lum = (r + g + b) / 3;
        data[p + 3] = Math.round(Math.max(0, Math.min(255, (245 - lum) * 6.5)));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Crop tightly to visible pixels so centering on canvas matches physics hitbox cleanly
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return canvas;
  const pad = 4;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return cropped;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

let cachedPromise: Promise<SpriteBundle> | null = null;

export function loadSprites(): Promise<SpriteBundle> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    const [bg, santaImg, giftImg, candleImg, treeImg, cakeImg] = await Promise.all([
      loadImage(ASSETS.background),
      loadImage(ASSETS.santa),
      loadImage(ASSETS.gift),
      loadImage(ASSETS.candle),
      loadImage(ASSETS.tree),
      loadImage(ASSETS.cake),
    ]);

    return {
      background: bg,
      santa: santaImg ? cutoutWhiteBackground(santaImg) : null,
      gift: giftImg ? cutoutWhiteBackground(giftImg) : null,
      candle: candleImg ? cutoutWhiteBackground(candleImg) : null,
      tree: treeImg ? cutoutWhiteBackground(treeImg) : null,
      cake: cakeImg ? cutoutWhiteBackground(cakeImg) : null,
    };
  })();
  return cachedPromise;
}

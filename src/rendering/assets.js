const LEVEL1_LAYERS = [
  { path: "assets/backgrounds/mossy-workshop/dark_forest/sky_7.png", depth: 0.05 },
  { path: "assets/backgrounds/mossy-workshop/dark_forest/the third forest_6.png", depth: 0.12 },
  { path: "assets/backgrounds/mossy-workshop/dark_forest/fireflies_5.png", depth: 0.2 },
  { path: "assets/backgrounds/mossy-workshop/dark_forest/the second forest_4.png", depth: 0.28 },
  { path: "assets/backgrounds/mossy-workshop/dark_forest/the ruins_3.png", depth: 0.36 },
  { path: "assets/backgrounds/mossy-workshop/dark_forest/the first forest_2.png", depth: 0.48 },
  { path: "assets/backgrounds/mossy-workshop/dark_forest/dark grasst_1.png", depth: 0.62 }
];

const LEVEL2_BG_PATH = "assets/backgrounds/soot-foundry/Steampunk BG/1.jpeg";

function loadImageSafe(relativePath) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve({ ok: true, img, path: relativePath });
    img.onerror = () => resolve({ ok: false, img: null, path: relativePath });
    img.src = encodeURI(relativePath);
  });
}

export function drawCoverImage(ctx, img, x, y, width, height, options = {}) {
  if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
    return false;
  }

  const { smoothing = true, offsetX = 0, offsetY = 0 } = options;
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const drawX = x + (width - drawW) * 0.5 + offsetX;
  const drawY = y + (height - drawH) * 0.5 + offsetY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.imageSmoothingEnabled = smoothing;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
  return true;
}

export class AssetLoader {
  constructor() {
    this.assets = {
      backgrounds: {
        level1: [], // [{ img, depth, path }]
        level2: null // HTMLImageElement | null
      },
      props: {},
      tilesets: {},
      particles: {}
    };
    this.loaded = false;
    this.failedPaths = [];
  }

  preloadAll() {
    const l1Promises = LEVEL1_LAYERS.map((layer) =>
      loadImageSafe(layer.path).then((res) => ({ ...res, depth: layer.depth }))
    );
    const l2Promise = loadImageSafe(LEVEL2_BG_PATH);

    return Promise.all([Promise.all(l1Promises), l2Promise]).then(([l1Results, l2Result]) => {
      this.assets.backgrounds.level1 = l1Results
        .filter((r) => {
          if (!r.ok) this.failedPaths.push(r.path);
          return r.ok;
        })
        .map((r) => ({ img: r.img, depth: r.depth, path: r.path }));

      if (l2Result.ok) {
        this.assets.backgrounds.level2 = l2Result.img;
      } else {
        this.failedPaths.push(l2Result.path);
        this.assets.backgrounds.level2 = null;
      }

      this.loaded = true;
      return this.assets;
    });
  }
}

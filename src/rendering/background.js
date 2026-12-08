import { CONFIG } from "../config.js";
import { drawCoverImage } from "./assets.js";

export class BackgroundRenderer {
  constructor(assetLoader) {
    this.assetLoader = assetLoader;
    this.time = 0;
    this._vignetteGrad = null;
    this._skyGrads = { l1: null, l2: null };

    // Pre-allocated ambient motes (zero per-frame allocation)
    this.motes = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 173) % CONFIG.WIDTH,
      y: 80 + ((i * 97) % (CONFIG.HEIGHT - 130)),
      r: 1.5 + (i % 3) * 0.9,
      speedY: 8 + (i % 5) * 4,
      drift: 0.6 + (i % 4) * 0.3,
      phase: i * 0.7
    }));

    this.gears = [
      { x: 165, y: 175, radius: 68, teeth: 12, speed: 0.14 },
      { x: 255, y: 245, radius: 42, teeth: 9, speed: -0.22 },
      { x: 1110, y: 185, radius: 74, teeth: 14, speed: -0.12 },
      { x: 1020, y: 265, radius: 46, teeth: 10, speed: 0.2 }
    ];
  }

  update(dt) {
    this.time += dt;
    for (const m of this.motes) {
      m.y -= m.speedY * dt;
      m.x += Math.sin(this.time * m.drift + m.phase) * 10 * dt;
      if (m.y < 76) {
        m.y = CONFIG.HEIGHT - 44;
      }
      if (m.x < 0) m.x += CONFIG.WIDTH;
      if (m.x > CONFIG.WIDTH) m.x -= CONFIG.WIDTH;
    }
  }

  draw(ctx, game, alpha) {
    const { WIDTH, HEIGHT } = CONFIG;
    const isLevel2 = game.level.id === 2;
    const beamAngle = game.balance ? game.balance.getInterpolatedState(alpha).angle : 0;
    const parallaxBase = -beamAngle * 28;

    let drewImage = false;
    const bgs = this.assetLoader.assets.backgrounds;

    if (!isLevel2 && bgs.level1.length > 0) {
      // Level 1: nearest-neighbour 320x180 pixel-art parallax layers
      for (const layer of bgs.level1) {
        const ok = drawCoverImage(ctx, layer.img, 0, 0, WIDTH, HEIGHT, {
          smoothing: false,
          offsetX: parallaxBase * layer.depth
        });
        if (ok) drewImage = true;
      }
    } else if (isLevel2 && bgs.level2) {
      // Level 2: painted Steampunk BG with smooth cover scaling
      drewImage = drawCoverImage(ctx, bgs.level2, 0, 0, WIDTH, HEIGHT, {
        smoothing: true,
        offsetX: parallaxBase * 0.25
      });
    }

    if (!drewImage) {
      this._drawProceduralFallback(ctx, isLevel2);
    }

    // Subtle animated background gears (low-contrast atmospheric machinery)
    this._drawBackgroundGears(ctx, isLevel2);

    // Calibrated dark contrast overlay for foreground readability
    ctx.fillStyle = isLevel2 ? "rgba(14, 12, 10, 0.52)" : "rgba(12, 15, 20, 0.48)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Radial vignette centered around gameplay area (cached)
    if (!this._vignetteGrad) {
      const grad = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.46, 180, WIDTH * 0.5, HEIGHT * 0.5, 760);
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(1, "rgba(7, 7, 9, 0.72)");
      this._vignetteGrad = grad;
    }
    ctx.fillStyle = this._vignetteGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Drifting fireflies (Level 1) or soot embers (Level 2)
    ctx.save();
    for (const m of this.motes) {
      const pulse = 0.45 + 0.45 * Math.sin(this.time * 2.5 + m.phase);
      ctx.fillStyle = isLevel2
        ? `rgba(217, 155, 82, ${pulse * 0.55})`
        : `rgba(140, 224, 165, ${pulse * 0.5})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawProceduralFallback(ctx, isLevel2) {
    const { WIDTH, HEIGHT } = CONFIG;
    const key = isLevel2 ? "l2" : "l1";
    if (!this._skyGrads[key]) {
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      if (isLevel2) {
        sky.addColorStop(0, "#1A120E");
        sky.addColorStop(1, "#0D0D0F");
      } else {
        sky.addColorStop(0, "#132226");
        sky.addColorStop(1, "#0D0D0F");
      }
      this._skyGrads[key] = sky;
    }
    ctx.fillStyle = this._skyGrads[key];
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Gothic industrial arches
    ctx.strokeStyle = isLevel2 ? "rgba(140, 82, 32, 0.28)" : "rgba(38, 70, 83, 0.35)";
    ctx.lineWidth = 6;
    for (let ax = 160; ax <= 1120; ax += 320) {
      ctx.beginPath();
      ctx.arc(ax, 360, 140, Math.PI, 0);
      ctx.lineTo(ax + 140, HEIGHT);
      ctx.moveTo(ax - 140, 360);
      ctx.lineTo(ax - 140, HEIGHT);
      ctx.stroke();
    }
  }

  _drawBackgroundGears(ctx, isLevel2) {
    ctx.save();
    ctx.strokeStyle = isLevel2 ? "rgba(200, 150, 62, 0.14)" : "rgba(92, 158, 173, 0.12)";
    ctx.fillStyle = isLevel2 ? "rgba(140, 82, 32, 0.08)" : "rgba(38, 70, 83, 0.08)";
    ctx.lineWidth = 2;

    for (const g of this.gears) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(this.time * g.speed);
      ctx.beginPath();
      for (let i = 0; i < g.teeth; i++) {
        const a0 = (i / g.teeth) * Math.PI * 2;
        const a1 = ((i + 0.45) / g.teeth) * Math.PI * 2;
        const rIn = g.radius - 8;
        const rOut = g.radius;
        if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        else ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        ctx.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
        ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
        ctx.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

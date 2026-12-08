export class GameFeelEffects {
  constructor() {
    this.trauma = 0;
    this.shakeTime = 0;
    this.hitStopTimer = 0;
    this.flashAlpha = 0;
    this.flashColor = "#D9534F";

    // Pre-allocated particle pool (zero per-frame allocations)
    this.pool = Array.from({ length: 120 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vRot: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: "#D99B52",
      gravity: 180,
      shape: "square"
    }));
  }

  reset() {
    this.trauma = 0;
    this.hitStopTimer = 0;
    this.flashAlpha = 0;
    for (const p of this.pool) {
      p.active = false;
    }
  }

  triggerFlash(color = "#D9534F", alpha = 0.25) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  addTrauma(amount) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  triggerHitStop(duration) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  spawnBurst(x, y, color, count = 12, speed = 170, shape = "diamond") {
    let spawned = 0;
    for (const p of this.pool) {
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 45;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.size = 2.5 + Math.random() * 3.5;
      p.color = color;
      p.gravity = 260;
      p.shape = shape;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  updateRealTime(realDt) {
    this.shakeTime += realDt;
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 1.45 * realDt);
    }
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - realDt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - 1.8 * realDt);
    }
  }

  updateParticles(dt) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
    }
  }

  getShakeOffset() {
    if (this.trauma <= 0) return { x: 0, y: 0 };
    const shake = this.trauma * this.trauma;
    const t = this.shakeTime * 28;
    return {
      x: 10 * shake * (0.6 * Math.sin(t * 1.1) + 0.4 * Math.sin(t * 2.3)),
      y: 7 * shake * (0.6 * Math.sin(t * 1.7) + 0.4 * Math.sin(t * 2.9))
    };
  }

  drawParticles(ctx) {
    ctx.save();
    for (const p of this.pool) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === "diamond") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
        ctx.restore();
      } else {
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
    }
    ctx.restore();
  }

  drawFlash(ctx, width, height) {
    if (this.flashAlpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = this.flashAlpha;
    ctx.fillStyle = this.flashColor;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

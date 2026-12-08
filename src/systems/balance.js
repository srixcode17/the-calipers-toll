import { CONFIG } from "../config.js";

export class BalanceSystem {
  constructor() {
    this.centerX = CONFIG.BEAM.CENTER_X;
    this.centerY = CONFIG.BEAM.CENTER_Y;
    this.halfLength = CONFIG.BEAM.HALF_LENGTH;
    this.safeRadius = CONFIG.BEAM.SAFE_ZONE_RADIUS;

    this.angle = 0;
    this.prevAngle = 0;
    this.angularVelocity = 0;

    this.crystalPos = 0;
    this.prevCrystalPos = 0;
    this.crystalVel = 0;

    this.stability = 100;
    this.shattered = false;
    this.inDanger = false;
    this.damageFlashTimer = 0;
    this.endStopHit = false;

    this.dragging = false;
    this.gravityScale = 240;
    this.canBreak = false;
    this.drainRate = 12;
  }

  configure(levelConfig) {
    this.angle = 0;
    this.prevAngle = 0;
    this.angularVelocity = 0;
    this.crystalPos = levelConfig.initialCrystalOffset ?? 0;
    this.prevCrystalPos = this.crystalPos;
    this.crystalVel = 0;
    this.stability = 100;
    this.shattered = false;
    this.inDanger = false;
    this.damageFlashTimer = 0;
    this.endStopHit = false;
    this.dragging = false;

    this.gravityScale = levelConfig.beamGravity ?? 240;
    this.canBreak = Boolean(levelConfig.crystalCanBreak);
    this.drainRate = levelConfig.crystalDrainRate ?? 14;
  }

  storePrevious() {
    this.prevAngle = this.angle;
    this.prevCrystalPos = this.crystalPos;
  }

  applyDisturbance(impulse) {
    this.angularVelocity += impulse;
    this.damageFlashTimer = 0.25;
  }

  getHandlePositions() {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const r = this.halfLength;
    return {
      left: {
        x: this.centerX - r * cos,
        y: this.centerY - r * sin,
        radius: 18
      },
      right: {
        x: this.centerX + r * cos,
        y: this.centerY + r * sin,
        radius: 18
      }
    };
  }

  update(dt, input, { canDrag = true } = {}) {
    if (this.shattered) return;
    this.endStopHit = false;

    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    }

    // Mouse drag on beam handles or beam bar
    const handles = this.getHandlePositions();
    if (canDrag && input.mouse.justPressed) {
      const dLeft = Math.hypot(input.mouse.x - handles.left.x, input.mouse.y - handles.left.y);
      const dRight = Math.hypot(input.mouse.x - handles.right.x, input.mouse.y - handles.right.y);
      const nearBeamBand =
        Math.abs(input.mouse.x - this.centerX) <= this.halfLength + 24 &&
        Math.abs(input.mouse.y - this.centerY) <= 44;

      if (dLeft <= handles.left.radius + 10 || dRight <= handles.right.radius + 10 || nearBeamBand) {
        this.dragging = true;
      }
    }

    if (this.dragging && input.mouse.down) {
      const dx = input.mouse.x - this.centerX;
      const dy = input.mouse.y - this.centerY;
      let targetAngle = 0;
      if (Math.abs(dx) > 20) {
        targetAngle = Math.atan2(dy, Math.abs(dx)) * Math.sign(dx);
      }
      targetAngle = Math.max(-CONFIG.BEAM.MAX_ANGLE, Math.min(CONFIG.BEAM.MAX_ANGLE, targetAngle));
      // Smoothly drive angular velocity toward target drag angle
      const angleError = targetAngle - this.angle;
      this.angularVelocity = angleError * 10;
    } else {
      // Keyboard beam tilt only when not actively dragging
      const tiltInput = input.getAxis
        ? input.getAxis("beam_left", "beam_right")
        : (input.isHeld("beam_right") ? 1 : 0) - (input.isHeld("beam_left") ? 1 : 0);

      if (tiltInput !== 0) {
        this.angularVelocity += tiltInput * CONFIG.BEAM.TILT_ACCEL * dt;
      }
    }

    if (input.mouse.justReleased || !input.mouse.down) {
      this.dragging = false;
    }

    // Gentle restoring spring, crystal weight torque, and angular damping
    this.angularVelocity += this.crystalPos * CONFIG.BEAM.CRYSTAL_TORQUE_FACTOR * dt;
    this.angularVelocity -= this.angle * CONFIG.BEAM.RESTORE_SPRING * dt;
    this.angularVelocity *= Math.exp(-CONFIG.BEAM.ANGLE_DAMPING * dt);

    this.angle += this.angularVelocity * dt;
    if (this.angle > CONFIG.BEAM.MAX_ANGLE) {
      this.angle = CONFIG.BEAM.MAX_ANGLE;
      this.angularVelocity = Math.min(0, this.angularVelocity);
    } else if (this.angle < -CONFIG.BEAM.MAX_ANGLE) {
      this.angle = -CONFIG.BEAM.MAX_ANGLE;
      this.angularVelocity = Math.max(0, this.angularVelocity);
    }

    // Crystal gravity-based motion along inclined beam
    const accel = this.gravityScale * Math.sin(this.angle);
    this.crystalVel += accel * dt;
    this.crystalVel *= Math.exp(-CONFIG.BEAM.CRYSTAL_DAMPING * dt);
    this.crystalPos += this.crystalVel * dt;

    // End-stop bounce + impact instability
    const limit = CONFIG.BEAM.CRYSTAL_LIMIT;
    if (this.crystalPos > limit) {
      this.crystalPos = limit;
      this.crystalVel = -Math.abs(this.crystalVel) * CONFIG.BEAM.CRYSTAL_BOUNCE_RESTITUTION;
      this.endStopHit = true;
      if (this.canBreak) {
        this.stability = Math.max(0, this.stability - CONFIG.BEAM.END_STOP_STABILITY_PENALTY);
        this.damageFlashTimer = 0.2;
      }
    } else if (this.crystalPos < -limit) {
      this.crystalPos = -limit;
      this.crystalVel = Math.abs(this.crystalVel) * CONFIG.BEAM.CRYSTAL_BOUNCE_RESTITUTION;
      this.endStopHit = true;
      if (this.canBreak) {
        this.stability = Math.max(0, this.stability - CONFIG.BEAM.END_STOP_STABILITY_PENALTY);
        this.damageFlashTimer = 0.2;
      }
    }

    // Evaluate safe-zone & angle stability
    const distOut = Math.max(0, Math.abs(this.crystalPos) - this.safeRadius);
    const angleExcess = Math.max(0, Math.abs(this.angle) - CONFIG.BEAM.SAFE_ANGLE);
    this.inDanger = distOut > 0 || angleExcess > 0.04;

    if (this.inDanger) {
      const severity = distOut / 85 + angleExcess * 3.5;
      this.stability = Math.max(
        this.canBreak ? 0 : CONFIG.BEAM.SAFE_MIN_STABILITY_DEMO,
        this.stability - this.drainRate * Math.max(0.35, severity) * dt
      );
    } else {
      this.stability = Math.min(100, this.stability + CONFIG.BEAM.CRYSTAL_RECOVERY_RATE * dt);
    }

    if (this.canBreak && this.stability <= 0) {
      this.stability = 0;
      this.shattered = true;
    }
  }

  getInterpolatedState(alpha) {
    return {
      angle: this.prevAngle + (this.angle - this.prevAngle) * alpha,
      crystalPos: this.prevCrystalPos + (this.crystalPos - this.prevCrystalPos) * alpha
    };
  }
}

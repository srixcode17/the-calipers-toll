import { CONFIG } from "../config.js";

export class RhythmSystem {
  constructor() {
    this.active = false;
    this.phase = 0; // 0..1 per cycle
    this.prevPhase = 0;
    this.cycleCount = 0;
    this.cycleDuration = CONFIG.RHYTHM.CYCLE_DURATION; // seconds per cycle

    this.hazardArmed = false;
    this.strikeFired = false;
    this.stabilized = false;
    this.strikeDirection = 1;

    this.malletPulse = 0; // 0..1 visual strike animation
    this.feedback = null; // { ok, text, timer }
  }

  configure(active) {
    this.active = Boolean(active);
    this.phase = 0;
    this.prevPhase = 0;
    this.cycleCount = 0;
    this.hazardArmed = this.active; // Arm first hazard on cycle 0 when active
    this.strikeFired = false;
    this.stabilized = false;
    this.strikeDirection = 1;
    this.malletPulse = 0;
    this.feedback = null;
  }

  storePrevious() {
    this.prevPhase = this.phase;
  }

  isInSafeWindow() {
    if (!this.active || !this.hazardArmed) return false;
    const dist = Math.abs(this.phase - CONFIG.RHYTHM.STRIKE_PHASE);
    return dist <= CONFIG.RHYTHM.WINDOW_HALF_WIDTH;
  }

  update(dt, input, balanceSystem) {
    if (this.feedback) {
      this.feedback.timer -= dt;
      if (this.feedback.timer <= 0) {
        this.feedback = null;
      }
    }

    if (this.malletPulse > 0) {
      this.malletPulse = Math.max(0, this.malletPulse - dt * 3.2);
    }

    const prev = this.phase;
    this.phase += dt / this.cycleDuration;

    if (this.phase >= 1) {
      this.phase -= 1;
      this.cycleCount += 1;
      this.strikeFired = false;
      this.stabilized = false;
      // Arm off-beat dampener every Nth cycle so player has breathing room to measure & sort
      this.hazardArmed = this.active && this.cycleCount % CONFIG.RHYTHM.ARM_INTERVAL_CYCLES === 0;
      this.strikeDirection = this.cycleCount % 4 === 0 ? 1 : -1;
    }

    if (!this.active) return { mistimed: false, hit: false, stabilized: false };

    let result = { mistimed: false, hit: false, stabilized: false };

    // Handle Space stabilizer input
    if (input.wasJustPressed("stabilize")) {
      if (this.hazardArmed && !this.stabilized && this.isInSafeWindow()) {
        this.stabilized = true;
        this.feedback = { ok: true, text: "STABILIZED!", timer: CONFIG.RHYTHM.FEEDBACK_DURATION };
        result.stabilized = true;
      } else {
        // Mistimed Space press penalty
        const dir = this.phase < 0.5 ? -1 : 1;
        balanceSystem.applyDisturbance(dir * CONFIG.RHYTHM.MISTIME_IMPULSE);
        this.feedback = { ok: false, text: "MISTIMED!", timer: CONFIG.RHYTHM.FEEDBACK_DURATION };
        result.mistimed = true;
      }
    }

    // Off-beat strike event at phase >= 0.5
    if (this.hazardArmed && !this.strikeFired && prev < CONFIG.RHYTHM.STRIKE_PHASE && this.phase >= CONFIG.RHYTHM.STRIKE_PHASE) {
      this.strikeFired = true;
      this.malletPulse = 1.0;

      if (!this.stabilized) {
        balanceSystem.applyDisturbance(this.strikeDirection * CONFIG.RHYTHM.DISTURBANCE_IMPULSE);
        this.feedback = { ok: false, text: "DAMPENER HIT!", timer: CONFIG.RHYTHM.FEEDBACK_DURATION };
        result.hit = true;
      }
    }

    return result;
  }

  getInterpolatedPhase(alpha) {
    let diff = this.phase - this.prevPhase;
    if (diff < -0.5) diff += 1;
    return (this.prevPhase + diff * alpha) % 1;
  }
}

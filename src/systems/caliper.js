import { CONFIG } from "../config.js";

export class CaliperSystem {
  constructor() {
    this.centerX = CONFIG.CALIPER.CENTER_X;
    this.y = CONFIG.CALIPER.Y;
    this.minGap = CONFIG.CALIPER.MIN_GAP;
    this.maxGap = CONFIG.CALIPER.MAX_GAP;
    this.jawGap = CONFIG.CALIPER.INITIAL_GAP;
    this.prevJawGap = this.jawGap;
    this.jawVel = 0;
    this.dragging = false;
    this.dragSide = 1; // +1 right jaw, -1 left jaw
  }

  reset(initialGap = CONFIG.CALIPER.INITIAL_GAP) {
    this.jawGap = initialGap;
    this.prevJawGap = initialGap;
    this.jawVel = 0;
    this.dragging = false;
  }

  storePrevious() {
    this.prevJawGap = this.jawGap;
  }

  _clampGap(value) {
    return Math.max(this.minGap, Math.min(this.maxGap, value));
  }

  getJawHandles() {
    const half = this.jawGap / 2;
    const handleY = this.y + 42;
    return {
      left: { x: this.centerX - half - 8, y: handleY, radius: 18 },
      right: { x: this.centerX + half + 8, y: handleY, radius: 18 }
    };
  }

  update(dt, input, { canDrag = true } = {}) {
    // Mouse drag on left or right jaw handle
    const handles = this.getJawHandles();
    if (canDrag && input.mouse.justPressed) {
      const distLeft = Math.hypot(input.mouse.x - handles.left.x, input.mouse.y - handles.left.y);
      const distRight = Math.hypot(input.mouse.x - handles.right.x, input.mouse.y - handles.right.y);
      if (distRight <= handles.right.radius + 8) {
        this.dragging = true;
        this.dragSide = 1;
      } else if (distLeft <= handles.left.radius + 8) {
        this.dragging = true;
        this.dragSide = -1;
      }
    }

    if (this.dragging && input.mouse.down) {
      const rawHalf = (input.mouse.x - this.centerX) * this.dragSide;
      this.jawGap = this._clampGap(rawHalf * 2);
      this.jawVel = 0;
    } else {
      // Keyboard adjustment only when not actively dragging to prevent input conflict
      const dir = input.getAxis
        ? input.getAxis("caliper_down", "caliper_up")
        : (input.isHeld("caliper_up") ? 1 : 0) - (input.isHeld("caliper_down") ? 1 : 0);

      const fine = input.modifiers?.shift ? CONFIG.CALIPER.FINE_TUNE_SCALE : 1;
      const targetVel = dir * CONFIG.CALIPER.KEYBOARD_SPEED * fine;
      const blend = 1 - Math.exp(-CONFIG.CALIPER.JAW_ACCEL * dt);
      this.jawVel += (targetVel - this.jawVel) * blend;
      if (Math.abs(this.jawVel) < 0.1 && dir === 0) {
        this.jawVel = 0;
      }

      if (this.jawVel !== 0) {
        this.jawGap = this._clampGap(this.jawGap + this.jawVel * dt);
      }

      if (input.wheelDelta) {
        const wheelDir = -Math.sign(input.wheelDelta);
        this.jawGap = this._clampGap(this.jawGap + wheelDir * CONFIG.CALIPER.WHEEL_STEP * fine);
      }
    }

    if (input.mouse.justReleased || !input.mouse.down) {
      this.dragging = false;
    }
  }

  evaluatePart(part) {
    const measured = Math.round(this.jawGap * 10) / 10;
    if (!part) {
      return {
        measured,
        target: null,
        tolerance: null,
        delta: null,
        signedDelta: null,
        proximity: 0,
        accuracy: 0,
        inTolerance: false,
        isExact: false
      };
    }

    const rawSigned = this.jawGap - part.targetWidth;
    const delta = Math.abs(rawSigned);
    const inTolerance = delta <= part.tolerance;
    const isExact = delta <= 1.0;
    const maxScale = Math.max(part.tolerance * 3, 24);
    const accuracy = Math.max(0, Math.round((1 - delta / maxScale) * 100));
    const proximity = Math.max(0, Math.min(1, 1 - delta / Math.max(1, part.tolerance * 2)));

    return {
      measured,
      target: part.targetWidth,
      tolerance: part.tolerance,
      delta: Math.round(delta * 10) / 10,
      signedDelta: Math.round(rawSigned * 10) / 10,
      proximity,
      accuracy,
      inTolerance,
      isExact
    };
  }

  getInterpolatedGap(alpha) {
    return this.prevJawGap + (this.jawGap - this.prevJawGap) * alpha;
  }
}

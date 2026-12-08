import { CONFIG } from "../config.js";

export class CaliperSystem {
  constructor() {
    this.centerX = CONFIG.CALIPER.CENTER_X;
    this.y = CONFIG.CALIPER.Y;
    this.minGap = CONFIG.CALIPER.MIN_GAP;
    this.maxGap = CONFIG.CALIPER.MAX_GAP;
    this.jawGap = CONFIG.CALIPER.INITIAL_GAP;
    this.prevJawGap = this.jawGap;
    this.dragging = false;
    this.dragSide = 1; // +1 right jaw, -1 left jaw
  }

  reset(initialGap = CONFIG.CALIPER.INITIAL_GAP) {
    this.jawGap = initialGap;
    this.prevJawGap = initialGap;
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
    } else {
      // Keyboard adjustment only when not actively dragging to prevent input conflict
      const dir = input.getAxis
        ? input.getAxis("caliper_down", "caliper_up")
        : (input.isHeld("caliper_up") ? 1 : 0) - (input.isHeld("caliper_down") ? 1 : 0);

      if (dir !== 0) {
        this.jawGap = this._clampGap(this.jawGap + dir * CONFIG.CALIPER.KEYBOARD_SPEED * dt);
      }
    }

    if (input.mouse.justReleased || !input.mouse.down) {
      this.dragging = false;
    }
  }

  evaluatePart(part) {
    if (!part) {
      return {
        measured: Math.round(this.jawGap),
        target: null,
        tolerance: null,
        delta: null,
        accuracy: 0,
        inTolerance: false
      };
    }

    const delta = Math.abs(this.jawGap - part.targetWidth);
    const inTolerance = delta <= part.tolerance;
    const maxScale = Math.max(part.tolerance * 3, 24);
    const accuracy = Math.max(0, Math.round((1 - delta / maxScale) * 100));

    return {
      measured: Math.round(this.jawGap),
      target: part.targetWidth,
      tolerance: part.tolerance,
      delta: Math.round(delta * 10) / 10,
      accuracy,
      inTolerance
    };
  }

  getInterpolatedGap(alpha) {
    return this.prevJawGap + (this.jawGap - this.prevJawGap) * alpha;
  }
}

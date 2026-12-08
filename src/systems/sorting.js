import { CONFIG } from "../config.js";

export class SortingSystem {
  constructor() {
    this.chutes = [];
    this.sortedCount = 0;
    this.faultCount = 0;
    this.lastFeedback = null; // { ok, message, timer, chuteId }
  }

  configure(categories) {
    this.sortedCount = 0;
    this.faultCount = 0;
    this.lastFeedback = null;

    const count = categories.length;
    const totalWidth = count === 2 ? CONFIG.CHUTES.SPAN_2 : CONFIG.CHUTES.SPAN_3;
    const startX = CONFIG.WIDTH / 2 - totalWidth / 2;
    const step = count > 1 ? totalWidth / (count - 1) : 0;

    this.chutes = categories.map((cat, idx) => ({
      id: cat.id,
      label: cat.label,
      rangeText: cat.rangeText,
      color: cat.color,
      hotkey: String(idx + 1),
      x: count === 1 ? CONFIG.WIDTH / 2 : startX + idx * step,
      y: CONFIG.CHUTES.Y,
      width: CONFIG.CHUTES.WIDTH,
      height: CONFIG.CHUTES.HEIGHT,
      flashTimer: 0,
      flashOk: true
    }));
  }

  update(dt) {
    if (this.lastFeedback) {
      this.lastFeedback.timer -= dt;
      if (this.lastFeedback.timer <= 0) {
        this.lastFeedback = null;
      }
    }
    for (const chute of this.chutes) {
      if (chute.flashTimer > 0) {
        chute.flashTimer = Math.max(0, chute.flashTimer - dt);
      }
    }
  }

  getChuteAt(mx, my) {
    for (const chute of this.chutes) {
      const left = chute.x - chute.width / 2;
      const right = chute.x + chute.width / 2;
      const top = chute.y - chute.height / 2;
      const bottom = chute.y + chute.height / 2;
      if (mx >= left && mx <= right && my >= top && my <= bottom) {
        return chute;
      }
    }
    return null;
  }

  getChuteByIndex(index) {
    return this.chutes[index] || null;
  }

  attemptSort(part, evaluation, chute) {
    if (!part || part.state !== "inspecting" || !chute) {
      return null;
    }

    const measurementOk = evaluation.inTolerance;
    const categoryOk = part.category === chute.id;
    const success = measurementOk && categoryOk;

    let reason = "";
    if (success) {
      this.sortedCount += 1;
      reason = `Sorted ${part.categoryLabel} (${evaluation.measured}px)`;
    } else {
      this.faultCount += 1;
      if (!measurementOk && !categoryOk) {
        reason = `Wrong measurement & chute! (${evaluation.measured}px vs ${part.targetWidth}±${part.tolerance}px)`;
      } else if (!measurementOk) {
        reason = `Out of tolerance! (${evaluation.measured}px vs ${part.targetWidth}±${part.tolerance}px)`;
      } else {
        reason = `Wrong chute! Expected ${part.categoryLabel}`;
      }
    }

    chute.flashTimer = CONFIG.CHUTES.FLASH_DURATION;
    chute.flashOk = success;
    this.lastFeedback = {
      ok: success,
      measurementOk,
      categoryOk,
      message: reason,
      timer: CONFIG.CHUTES.FEEDBACK_DURATION,
      chuteId: chute.id
    };

    part.sendToChute(chute.x, chute.y, success ? "correct" : "wrong");

    return {
      success,
      measurementOk,
      categoryOk,
      reason,
      chute
    };
  }
}

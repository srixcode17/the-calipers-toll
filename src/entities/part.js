export class Part {
  constructor({ id, targetWidth, tolerance, category, categoryLabel, color, x, y, targetX, targetY }) {
    this.id = id;
    this.targetWidth = targetWidth;
    this.tolerance = tolerance;
    this.category = category;
    this.categoryLabel = categoryLabel;
    this.color = color;

    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;

    this.targetX = targetX;
    this.targetY = targetY;

    this.height = 46;
    this.state = "entering"; // entering | inspecting | sorting | done
    this.sortOutcome = null; // "correct" | "wrong"
    this.moveSpeed = 520;
  }

  storePrevious() {
    this.prevX = this.x;
    this.prevY = this.y;
  }

  sendToChute(chuteX, chuteY, outcome) {
    this.targetX = chuteX;
    this.targetY = chuteY;
    this.state = "sorting";
    this.sortOutcome = outcome;
    this.moveSpeed = 880;
  }

  update(dt) {
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);

    // Smooth ease-out deceleration as part arrives on inspection stage
    const effectiveSpeed =
      this.state === "entering" ? Math.max(140, Math.min(this.moveSpeed, dist * 5.2)) : this.moveSpeed;

    if (dist <= effectiveSpeed * dt || dist <= 0.75) {
      this.x = this.targetX;
      this.y = this.targetY;
      if (this.state === "entering") {
        this.state = "inspecting";
      } else if (this.state === "sorting") {
        this.state = "done";
      }
      return;
    }

    const nx = dx / dist;
    const ny = dy / dist;
    this.x += nx * effectiveSpeed * dt;
    this.y += ny * effectiveSpeed * dt;
  }

  getInterpolatedPos(alpha) {
    return {
      x: this.prevX + (this.x - this.prevX) * alpha,
      y: this.prevY + (this.y - this.prevY) * alpha
    };
  }
}

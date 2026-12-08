export class Collector {
  constructor(x = 76, y = 602) {
    this.x = x;
    this.y = y;
    this.time = 0;
    this.blinkTimer = 2.5;
    this.isBlinking = false;
    this.mood = "idle"; // idle | pleased | alarmed | startled | proud
    this.moodTimer = 0;
    this.bounce = 0;
  }

  react(mood = "idle", duration = 1.6) {
    this.mood = mood;
    this.moodTimer = duration;
    this.bounce = 1.0;
  }

  update(dt) {
    this.time += dt;

    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0) {
        this.mood = "idle";
      }
    }

    if (this.bounce > 0) {
      this.bounce = Math.max(0, this.bounce - dt * 3.5);
    }

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (this.isBlinking) {
        this.isBlinking = false;
        this.blinkTimer = 2.2 + Math.random() * 2.8;
      } else {
        this.isBlinking = true;
        this.blinkTimer = 0.12;
      }
    }
  }

  draw(ctx) {
    const bob = Math.sin(this.time * 2.2) * 2.5 - Math.sin(this.bounce * Math.PI) * 7;
    const moodTilt =
      this.mood === "alarmed" || this.mood === "startled"
        ? -0.06
        : this.mood === "proud" || this.mood === "pleased"
          ? 0.04
          : 0;
    const sway = Math.sin(this.time * 1.4) * 0.03 + moodTilt;

    ctx.save();
    ctx.translate(this.x, this.y + bob);
    ctx.rotate(sway);

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 52 - bob * 0.6, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hunched cloak / torso
    ctx.fillStyle = "#1E2A30";
    ctx.strokeStyle = "#0D0D0F";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, 48);
    ctx.quadraticCurveTo(-34, 6, -14, -18);
    ctx.quadraticCurveTo(10, -24, 24, 4);
    ctx.quadraticCurveTo(34, 30, 28, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Worn copper belt
    ctx.fillStyle = "#8C5220";
    ctx.fillRect(-26, 20, 52, 8);
    ctx.strokeRect(-26, 20, 52, 8);

    // Brass calipers hanging from belt
    ctx.save();
    ctx.translate(-16, 27);
    ctx.rotate(Math.sin(this.time * 2.6) * 0.08);
    ctx.strokeStyle = "#C8963E";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5, 16);
    ctx.moveTo(0, 0);
    ctx.lineTo(5, 16);
    ctx.stroke();
    ctx.fillStyle = "#D99B52";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Exaggerated clawed hands
    const handLift = this.mood === "alarmed" || this.mood === "startled" ? -10 : 0;
    ctx.fillStyle = "#3A3E46";
    ctx.strokeStyle = "#0D0D0F";
    ctx.lineWidth = 2.2;
    // Left hand
    ctx.beginPath();
    ctx.ellipse(-24, 14 + handLift, 8, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Right hand (gesturing toward signboard)
    ctx.beginPath();
    ctx.ellipse(28, 10 + handLift + Math.sin(this.time * 3) * 2, 9, 6, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Worn hood with feline ear peaks
    ctx.fillStyle = "#264653";
    ctx.strokeStyle = "#0D0D0F";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -10);
    ctx.lineTo(-22, -44); // left ear peak
    ctx.lineTo(-6, -34);
    ctx.lineTo(14, -46); // right ear peak
    ctx.lineTo(24, -14);
    ctx.quadraticCurveTo(26, 2, 8, 4);
    ctx.quadraticCurveTo(-16, 4, -24, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hood shadow face interior
    ctx.fillStyle = "#0D0D0F";
    ctx.beginPath();
    ctx.ellipse(2, -16, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Oversized glowing eyes
    const eyeGlow =
      this.mood === "alarmed" || this.mood === "startled"
        ? "#FF6B4A"
        : this.mood === "pleased" || this.mood === "proud"
          ? "#7CE88C"
          : "#F4C95D";

    if (this.isBlinking) {
      ctx.strokeStyle = eyeGlow;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, -16);
      ctx.lineTo(-1, -16);
      ctx.moveTo(5, -16);
      ctx.lineTo(14, -16);
      ctx.stroke();
    } else {
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.ellipse(-5, -17, 5.5, 6.5, -0.1, 0, Math.PI * 2);
      ctx.ellipse(10, -17, 5.5, 6.5, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Feline slit pupils
      ctx.fillStyle = "#0D0D0F";
      const pupilW = this.mood === "alarmed" ? 1.5 : 2.2;
      ctx.beginPath();
      ctx.ellipse(-4.5, -17, pupilW, 4.8, 0, 0, Math.PI * 2);
      ctx.ellipse(10.5, -17, pupilW, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

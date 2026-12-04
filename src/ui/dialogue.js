const DIALOGUE_POOLS = {
  game_start: [
    "A measurement is only correct until someone measures it again.",
    "The Inspector owns seventeen calipers. Eighteen, if this one survives.",
    "Brass remembers every millimeter. Even the embarrassing ones."
  ],
  level_intro: [
    "New gears, same stubborn widths. Measure twice, sort once.",
    "The workshop hums when the jaws agree with the steel.",
    "Keep your eyes on the vernier ticks, not on my belt."
  ],
  correct_sort: [
    "Precise! Almost suspiciously precise.",
    "Into the chute it goes. Even the Inspector might nod at that one.",
    "Clean span, clean sort. The brass approves.",
    "Ah, a snug fit. That part will trouble no one today."
  ],
  incorrect_sort: [
    "Close is a lovely word for horseshoes, less so for brass.",
    "That chute made a terrible clatter. Perhaps measure with both eyes open?",
    "A bold guess! Incorrect, of course, but wonderfully bold.",
    "The gears winced. So did I."
  ],
  crystal_danger: [
    "The crystal likes the middle. The middle does not always like the crystal.",
    "Careful! That crystal is far too fond of the edge.",
    "Tilt back! Shattered crystal dust takes weeks to sweep out of fur."
  ],
  dampener_approaching: [
    "Some say the rhythm is predictable. Those people have never met the mallet.",
    "Listen to the pendulum—Space on the green beat, or brace the beam!",
    "The mallet winds up! Do not blink when the window turns green."
  ],
  stabilized: [
    "Ha! Caught the mallet mid-breath!",
    "Right on the off-beat. The beam barely trembled.",
    "Cleanly dampened. The amphitheater owes you a quiet moment."
  ],
  level_complete: [
    "Quota met, integrity intact, and my whiskers are still un-singed!",
    "Splendid work. The next bench is sootier, louder, and far less polite.",
    "Every part in its place. Even the ones that tried to argue."
  ],
  game_over: [
    "Well. That certainly produced a memorable sound.",
    "The Inspector will ask what happened. I shall blame the humidity.",
    "Press R, and we will pretend this calibration was merely a rehearsal."
  ]
};

export class DialogueSystem {
  constructor() {
    this.currentLine = DIALOGUE_POOLS.game_start[0];
    this.lastEvent = "game_start";
    this.cooldowns = new Map();
    this.displayTimer = 0;
  }

  reset() {
    this.cooldowns.clear();
    this.displayTimer = 0;
    this.trigger("game_start", true);
  }

  trigger(eventKey, force = false) {
    const pool = DIALOGUE_POOLS[eventKey];
    if (!pool || pool.length === 0) return;

    const cd = this.cooldowns.get(eventKey) || 0;
    if (!force && cd > 0) return;

    let candidate = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && candidate === this.currentLine) {
      const idx = (pool.indexOf(candidate) + 1) % pool.length;
      candidate = pool[idx];
    }

    this.currentLine = candidate;
    this.lastEvent = eventKey;
    this.displayTimer = 4.5;

    // Prevent noisy triggers from spamming every frame
    const cooldownSeconds =
      eventKey === "crystal_danger" || eventKey === "dampener_approaching" ? 4.5 : 1.2;
    this.cooldowns.set(eventKey, cooldownSeconds);
  }

  update(dt) {
    for (const [key, val] of this.cooldowns.entries()) {
      if (val > 0) {
        this.cooldowns.set(key, Math.max(0, val - dt));
      }
    }
    if (this.displayTimer > 0) {
      this.displayTimer = Math.max(0, this.displayTimer - dt);
    }
  }

  draw(ctx, x = 132, y = 532, width = 266, height = 128) {
    // Wooden signboard backing
    ctx.save();
    ctx.fillStyle = "#3B2414";
    ctx.strokeStyle = "#0D0D0F";
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x, y, width, height);

    // Brass corner rivets & inner trim
    ctx.strokeStyle = "#8C5220";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 5, y + 5, width - 10, height - 10);

    ctx.fillStyle = "#C8963E";
    for (const [rx, ry] of [
      [x + 10, y + 10],
      [x + width - 10, y + 10],
      [x + 10, y + height - 10],
      [x + width - 10, y + height - 10]
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Speaker header
    ctx.textAlign = "left";
    ctx.fillStyle = "#D99B52";
    ctx.font = "bold 11px Courier New, monospace";
    ctx.fillText("THE CALIPER COLLECTOR", x + 14, y + 22);

    // Wrapped dialogue text
    ctx.fillStyle = "#EFE2C8";
    ctx.font = "12px Courier New, monospace";
    const lines = this._wrapText(ctx, `"${this.currentLine}"`, width - 28);
    let ly = y + 42;
    for (const line of lines.slice(0, 4)) {
      ctx.fillText(line, x + 14, ly);
      ly += 18;
    }
    ctx.restore();
  }

  _wrapText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }
}

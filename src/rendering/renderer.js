import { CONFIG, GAME_STATES } from "../config.js";

export class GreyboxRenderer {
  constructor(ctx, { background = null, effects = null, audio = null } = {}) {
    this.ctx = ctx;
    this.background = background;
    this.effects = effects;
    this.audio = audio;
  }

  render(game, alpha) {
    const ctx = this.ctx;
    const { WIDTH, HEIGHT, PALETTE } = CONFIG;

    ctx.fillStyle = PALETTE.PITCH_BLACK;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const shake = this.effects ? this.effects.getShakeOffset() : { x: 0, y: 0 };

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Layered downloaded + procedural atmospheric background
    if (this.background) {
      this.background.draw(ctx, game, alpha);
    }

    this._drawTopHud(ctx, game, alpha);
    this._drawInspectionBay(ctx, game, alpha);
    this._drawCaliper(ctx, game, alpha);
    this._drawSortingChutes(ctx, game);
    this._drawBalanceBeam(ctx, game, alpha);
    this._drawReadoutPanel(ctx, game);

    game.collector.draw(ctx);
    game.dialogue.draw(ctx);

    if (this.effects) {
      this.effects.drawParticles(ctx);
    }

    ctx.restore();

    this._drawBottomControlsBar(ctx, game);

    if (game.state !== GAME_STATES.PLAYING) {
      this._drawOverlay(ctx, game);
    }
  }

  _drawBrassPlate(ctx, x, y, w, h, borderColor = CONFIG.PALETTE.TARNISHED_BRASS, bgColor = "rgba(20, 21, 26, 0.92)") {
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#0D0D0F";
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = CONFIG.PALETTE.WARM_COPPER;
    for (const [rx, ry] of [
      [x + 6, y + 6],
      [x + w - 6, y + 6],
      [x + 6, y + h - 6],
      [x + w - 6, y + h - 6]
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTopHud(ctx, game, alpha) {
    const { PALETTE } = CONFIG;
    ctx.fillStyle = "rgba(18, 19, 24, 0.94)";
    ctx.fillRect(0, 0, CONFIG.WIDTH, 80);
    ctx.strokeStyle = PALETTE.WARM_COPPER;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 80);
    ctx.lineTo(CONFIG.WIDTH, 80);
    ctx.stroke();

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "bold 14px Courier New, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`WORKSHOP INTEGRITY: ${Math.max(0, Math.round(game.integrity))}%`, 24, 28);

    const barX = 24;
    const barY = 38;
    const barW = 246;
    const barH = 22;
    ctx.fillStyle = "#0B0C0F";
    ctx.fillRect(barX, barY, barW, barH);
    const ratio = Math.max(0, Math.min(1, game.integrity / CONFIG.INTEGRITY.MAX));
    ctx.fillStyle = ratio > 0.5 ? PALETTE.SUCCESS_GREEN : ratio > 0.25 ? PALETTE.SMOGGY_AMBER : PALETTE.DANGER_RED;
    ctx.fillRect(barX + 2, barY + 2, (barW - 4) * ratio, barH - 4);
    ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.TARNISHED_BRASS;
    ctx.font = "bold 18px Courier New, monospace";
    ctx.fillText(game.level.name.toUpperCase(), 640, 29);

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "bold 16px Courier New, monospace";
    ctx.fillText(
      `SORTED: ${game.sorting.sortedCount} / ${game.level.quota}   |   FAULTS: ${game.sorting.faultCount}`,
      640,
      56
    );

    this._drawRhythmHud(ctx, game, alpha);
  }

  _drawRhythmHud(ctx, game, alpha) {
    const { PALETTE, RHYTHM } = CONFIG;
    const boxX = CONFIG.WIDTH - 322;
    const boxY = 8;
    const boxW = 298;
    const boxH = 64;

    const rhythm = game.rhythm;
    const phase = rhythm.getInterpolatedPhase(alpha);
    const inSafe = rhythm.isInSafeWindow();

    const border = !rhythm.active
      ? "#444A56"
      : inSafe
        ? PALETTE.SUCCESS_GREEN
        : rhythm.hazardArmed
          ? PALETTE.SMOGGY_AMBER
          : PALETTE.WARM_COPPER;

    this._drawBrassPlate(ctx, boxX, boxY, boxW, boxH, border, "rgba(14, 16, 21, 0.95)");

    ctx.textAlign = "left";
    ctx.font = "bold 12px Courier New, monospace";
    if (!rhythm.active) {
      ctx.fillStyle = "#8B93A0";
      ctx.fillText("DAMPENERS: INACTIVE (L1)", boxX + 12, boxY + 21);
    } else if (rhythm.hazardArmed) {
      ctx.fillStyle = rhythm.stabilized
        ? PALETTE.SUCCESS_GREEN
        : inSafe
          ? PALETTE.SUCCESS_GREEN
          : PALETTE.SMOGGY_AMBER;
      ctx.fillText(
        rhythm.stabilized ? "DAMPENER: STABILIZED" : inSafe ? "PRESS [SPACE] NOW!" : "OFF-BEAT HAZARD ARMED",
        boxX + 12,
        boxY + 21
      );
    } else {
      ctx.fillStyle = "#9BA3B0";
      ctx.fillText("DAMPENER: IDLE BEAT", boxX + 12, boxY + 21);
    }

    const trackX = boxX + 12;
    const trackY = boxY + 35;
    const trackW = 200;
    const trackH = 14;
    ctx.fillStyle = "#1B1F28";
    ctx.fillRect(trackX, trackY, trackW, trackH);

    if (rhythm.active && rhythm.hazardArmed) {
      const winStart = (RHYTHM.STRIKE_PHASE - RHYTHM.WINDOW_HALF_WIDTH) * trackW;
      const winWidth = RHYTHM.WINDOW_HALF_WIDTH * 2 * trackW;
      ctx.fillStyle = rhythm.stabilized ? "rgba(88, 179, 104, 0.35)" : "rgba(88, 179, 104, 0.55)";
      ctx.fillRect(trackX + winStart, trackY, winWidth, trackH);

      ctx.fillStyle = PALETTE.DANGER_RED;
      ctx.fillRect(trackX + RHYTHM.STRIKE_PHASE * trackW - 1.5, trackY - 2, 3, trackH + 4);
    }

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.fillRect(trackX + phase * trackW - 2, trackY - 3, 4, trackH + 6);

    const pivX = boxX + 258;
    const pivY = boxY + 14;
    const swingAngle = Math.sin(phase * Math.PI * 2) * 0.55;
    const bobX = pivX + Math.sin(swingAngle) * 32;
    const bobY = pivY + Math.cos(swingAngle) * 32;
    ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivX, pivY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    ctx.fillStyle = rhythm.malletPulse > 0.1 ? PALETTE.DANGER_RED : inSafe ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
    ctx.beginPath();
    ctx.arc(bobX, bobY, 7, 0, Math.PI * 2);
    ctx.fill();

    if (rhythm.feedback) {
      ctx.textAlign = "right";
      ctx.font = "bold 13px Courier New, monospace";
      ctx.fillStyle = rhythm.feedback.ok ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
      ctx.fillText(rhythm.feedback.text, CONFIG.WIDTH - 24, 98);
    }
  }

  _drawInspectionBay(ctx, game, alpha) {
    const { INSPECTION_ZONE, PALETTE } = CONFIG;
    const left = INSPECTION_ZONE.X - INSPECTION_ZONE.WIDTH / 2;
    const top = INSPECTION_ZONE.Y - INSPECTION_ZONE.HEIGHT / 2;

    this._drawBrassPlate(
      ctx,
      left,
      top,
      INSPECTION_ZONE.WIDTH,
      INSPECTION_ZONE.HEIGHT,
      PALETTE.DUSTY_TEAL,
      "rgba(24, 27, 34, 0.9)"
    );

    ctx.fillStyle = "#8C98A8";
    ctx.font = "12px Courier New, monospace";
    ctx.textAlign = "center";
    ctx.fillText("INSPECTION STAGE", INSPECTION_ZONE.X, top + INSPECTION_ZONE.HEIGHT - 8);

    for (const part of game.parts) {
      const pos = part.getInterpolatedPos(alpha);
      const pw = part.targetWidth;
      const ph = part.height;

      ctx.fillStyle = part.color;
      ctx.fillRect(pos.x - pw / 2, pos.y - ph / 2, pw, ph);

      ctx.strokeStyle = PALETTE.PITCH_BLACK;
      ctx.lineWidth = 3;
      ctx.strokeRect(pos.x - pw / 2, pos.y - ph / 2, pw, ph);
      ctx.strokeStyle = PALETTE.CREAM_TEXT;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pos.x - pw / 2 + 2, pos.y - ph / 2 + 2, pw - 4, ph - 4);

      ctx.fillStyle = PALETTE.PITCH_BLACK;
      ctx.fillRect(pos.x - 2, pos.y - ph / 2 + 6, 4, ph - 12);

      ctx.fillStyle = PALETTE.CREAM_TEXT;
      ctx.font = "bold 13px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText(part.categoryLabel.toUpperCase(), pos.x, top - 10);
    }
  }

  _drawCaliper(ctx, game, alpha) {
    const { CALIPER, PALETTE } = CONFIG;
    const gap = game.caliper.getInterpolatedGap(alpha);
    const half = gap / 2;
    const cx = CALIPER.CENTER_X;
    const y = CALIPER.Y;

    ctx.fillStyle = "#2A2520";
    ctx.fillRect(cx - 160, y - 42, 320, 16);
    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 160, y - 42, 320, 16);
    ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 160, y - 42, 320, 16);

    ctx.strokeStyle = "#8F774B";
    ctx.lineWidth = 1;
    for (let dx = -140; dx <= 140; dx += 10) {
      const tickH = dx % 50 === 0 ? 9 : 5;
      ctx.beginPath();
      ctx.moveTo(cx + dx, y - 26);
      ctx.lineTo(cx + dx, y - 26 - tickH);
      ctx.stroke();
    }

    const nodes = game.level.caliperNodes;
    for (let i = 0; i < nodes; i++) {
      const nx = cx - 45 + (nodes === 1 ? 45 : (i / (nodes - 1)) * 90);
      ctx.fillStyle = PALETTE.SMOGGY_AMBER;
      ctx.beginPath();
      ctx.arc(nx, y - 34, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const evalResult = game.currentEvaluation;
    const jawColor = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.TARNISHED_BRASS;

    const leftJawX = cx - half - CALIPER.JAW_THICKNESS;
    ctx.fillStyle = jawColor;
    ctx.fillRect(leftJawX, y - 26, CALIPER.JAW_THICKNESS, CALIPER.JAW_HEIGHT);
    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(leftJawX, y - 26, CALIPER.JAW_THICKNESS, CALIPER.JAW_HEIGHT);

    const rightJawX = cx + half;
    ctx.fillStyle = jawColor;
    ctx.fillRect(rightJawX, y - 26, CALIPER.JAW_THICKNESS, CALIPER.JAW_HEIGHT);
    ctx.strokeRect(rightJawX, y - 26, CALIPER.JAW_THICKNESS, CALIPER.JAW_HEIGHT);

    ctx.strokeStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx - half, y + 64);
    ctx.lineTo(cx + half, y + 64);
    ctx.stroke();
    ctx.setLineDash([]);

    const handles = game.caliper.getJawHandles();
    for (const h of [handles.left, handles.right]) {
      ctx.fillStyle = game.caliper.dragging ? PALETTE.CREAM_TEXT : PALETTE.WARM_COPPER;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  _drawSortingChutes(ctx, game) {
    const { PALETTE } = CONFIG;
    const mx = game.input.mouse.x;
    const my = game.input.mouse.y;

    for (const chute of game.sorting.chutes) {
      const left = chute.x - chute.width / 2;
      const top = chute.y - chute.height / 2;
      const hovered = mx >= left && mx <= left + chute.width && my >= top && my <= top + chute.height;

      let bg = hovered ? "rgba(38, 44, 56, 0.95)" : "rgba(22, 25, 32, 0.92)";
      let border = hovered ? PALETTE.CREAM_TEXT : chute.color;

      if (chute.flashTimer > 0) {
        bg = chute.flashOk ? "rgba(30, 58, 42, 0.96)" : "rgba(63, 30, 34, 0.96)";
        border = chute.flashOk ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
      }

      this._drawBrassPlate(ctx, left, top, chute.width, chute.height, border, bg);

      ctx.textAlign = "center";
      ctx.fillStyle = PALETTE.CREAM_TEXT;
      ctx.font = "bold 14px Courier New, monospace";
      ctx.fillText(`[${chute.hotkey}] ${chute.label}`, chute.x, chute.y - 6);

      ctx.fillStyle = "#AEB7C4";
      ctx.font = "12px Courier New, monospace";
      ctx.fillText(chute.rangeText, chute.x, chute.y + 16);
    }

    if (game.sorting.lastFeedback) {
      const fb = game.sorting.lastFeedback;
      ctx.textAlign = "center";
      ctx.font = "bold 15px Courier New, monospace";
      ctx.fillStyle = fb.ok ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
      ctx.fillText(fb.message, 640, 486);
    }
  }

  _drawBalanceBeam(ctx, game, alpha) {
    const { BEAM, PALETTE } = CONFIG;
    const bal = game.balance;
    const interp = bal.getInterpolatedState(alpha);

    const cx = BEAM.CENTER_X;
    const cy = BEAM.CENTER_Y;
    const half = BEAM.HALF_LENGTH;

    ctx.fillStyle = "#2A241E";
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 44);
    ctx.lineTo(cx + 28, cy + 44);
    ctx.lineTo(cx, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.WARM_COPPER;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(interp.angle);

    ctx.fillStyle = bal.damageFlashTimer > 0 ? "#4D2222" : "#2D2926";
    ctx.fillRect(-half, -10, half * 2, 20);
    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 3;
    ctx.strokeRect(-half, -10, half * 2, 20);
    ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-half, -10, half * 2, 20);

    ctx.fillStyle = bal.inDanger ? "rgba(217, 83, 79, 0.28)" : "rgba(88, 179, 104, 0.32)";
    ctx.fillRect(-BEAM.SAFE_ZONE_RADIUS, -12, BEAM.SAFE_ZONE_RADIUS * 2, 24);
    ctx.strokeStyle = bal.inDanger ? PALETTE.DANGER_RED : PALETTE.SUCCESS_GREEN;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-BEAM.SAFE_ZONE_RADIUS, -12, BEAM.SAFE_ZONE_RADIUS * 2, 24);

    for (const hx of [-half, half]) {
      ctx.fillStyle = bal.dragging ? PALETTE.CREAM_TEXT : PALETTE.WARM_COPPER;
      ctx.beginPath();
      ctx.arc(hx, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const crystalX = interp.crystalPos;
    const crystalY = -28;
    const crystalColor =
      bal.stability <= 30
        ? PALETTE.DANGER_RED
        : bal.inDanger
          ? PALETTE.SMOGGY_AMBER
          : "#7BDFF2";

    ctx.fillStyle = crystalColor;
    ctx.beginPath();
    ctx.moveTo(crystalX, crystalY - 18);
    ctx.lineTo(crystalX + 14, crystalY);
    ctx.lineTo(crystalX + 9, crystalY + 18);
    ctx.lineTo(crystalX - 9, crystalY + 18);
    ctx.lineTo(crystalX - 14, crystalY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (bal.stability < 65) {
      ctx.strokeStyle = PALETTE.PITCH_BLACK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(crystalX - 4, crystalY - 8);
      ctx.lineTo(crystalX + 2, crystalY + 2);
      ctx.lineTo(crystalX - 3, crystalY + 12);
      ctx.stroke();
    }

    ctx.restore();

    const stabBarX = cx - 120;
    const stabBarY = cy + 50;
    const stabBarW = 240;
    const stabBarH = 14;

    ctx.fillStyle = "#0B0C0F";
    ctx.fillRect(stabBarX, stabBarY, stabBarW, stabBarH);
    const sRatio = Math.max(0, Math.min(1, bal.stability / 100));
    ctx.fillStyle = sRatio > 0.55 ? "#7BDFF2" : sRatio > 0.3 ? PALETTE.SMOGGY_AMBER : PALETTE.DANGER_RED;
    ctx.fillRect(stabBarX + 2, stabBarY + 2, (stabBarW - 4) * sRatio, stabBarH - 4);
    ctx.strokeStyle = PALETTE.DUSTY_TEAL;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(stabBarX, stabBarY, stabBarW, stabBarH);

    ctx.textAlign = "left";
    ctx.fillStyle = bal.inDanger ? PALETTE.DANGER_RED : PALETTE.CREAM_TEXT;
    ctx.font = "bold 12px Courier New, monospace";
    const modeTag = bal.canBreak ? "" : " (DEMO)";
    ctx.fillText(`CRYSTAL STABILITY${modeTag}: ${Math.round(bal.stability)}%`, stabBarX + stabBarW + 12, stabBarY + 11);
  }

  _drawReadoutPanel(ctx, game) {
    const { PALETTE } = CONFIG;
    const evalResult = game.currentEvaluation;
    const panelX = 36;
    const panelY = 112;
    const panelW = 324;
    const panelH = 195;

    this._drawBrassPlate(
      ctx,
      panelX,
      panelY,
      panelW,
      panelH,
      evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.TARNISHED_BRASS
    );

    ctx.textAlign = "left";
    ctx.fillStyle = PALETTE.TARNISHED_BRASS;
    ctx.font = "bold 14px Courier New, monospace";
    ctx.fillText("VERNIER READOUT", panelX + 16, panelY + 26);

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "15px Courier New, monospace";
    ctx.fillText(`Measured Jaw : ${evalResult.measured} px`, panelX + 16, panelY + 58);

    if (evalResult.target !== null) {
      ctx.fillText(`Target Width : ${evalResult.target} px`, panelX + 16, panelY + 86);
      ctx.fillText(`Tolerance    : ±${evalResult.tolerance} px`, panelX + 16, panelY + 114);
      ctx.fillText(`Accuracy     : ${evalResult.accuracy}%`, panelX + 16, panelY + 142);

      ctx.fillStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
      ctx.font = "bold 15px Courier New, monospace";
      ctx.fillText(
        evalResult.inTolerance ? "STATUS: IN TOLERANCE [SORT NOW]" : "STATUS: ADJUST JAWS (W/S)",
        panelX + 16,
        panelY + 174
      );
    } else {
      ctx.fillStyle = "#8B93A0";
      ctx.fillText("Waiting for next part...", panelX + 16, panelY + 94);
    }

    const tutX = CONFIG.WIDTH - 344;
    const tutY = 112;
    const tutW = 308;
    const tutH = 195;
    this._drawBrassPlate(ctx, tutX, tutY, tutW, tutH, PALETTE.DUSTY_TEAL);

    ctx.fillStyle = PALETTE.SMOGGY_AMBER;
    ctx.font = "bold 14px Courier New, monospace";
    ctx.fillText("WORKSHOP BRIEF", tutX + 16, tutY + 26);

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "12px Courier New, monospace";
    let lineY = tutY + 50;
    for (const step of game.level.tutorialSteps) {
      const wrapped = this._wrapText(ctx, step, tutW - 32);
      for (const line of wrapped) {
        ctx.fillText(line, tutX + 16, lineY);
        lineY += 17;
      }
      lineY += 5;
    }
  }

  _drawBottomControlsBar(ctx, game) {
    const { PALETTE } = CONFIG;
    ctx.fillStyle = "rgba(16, 17, 22, 0.96)";
    ctx.fillRect(0, CONFIG.HEIGHT - 40, CONFIG.WIDTH, 40);
    ctx.strokeStyle = PALETTE.WARM_COPPER;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.HEIGHT - 40);
    ctx.lineTo(CONFIG.WIDTH, CONFIG.HEIGHT - 40);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#AEB7C4";
    ctx.font = "12px Courier New, monospace";
    ctx.fillText(
      "W/S: Jaws  |  A/D: Beam  |  SPACE: Stabilize  |  Drag: Jaws/Beam  |  Click/1-3: Sort  |  R: Restart  |  ESC: Pause",
      24,
      CONFIG.HEIGHT - 15
    );

    // Clickable Mute button in bottom-right
    const btnX = 1110;
    const btnY = CONFIG.HEIGHT - 34;
    const btnW = 154;
    const btnH = 28;
    const muted = Boolean(this.audio?.muted);

    ctx.fillStyle = muted ? "#2D1C1E" : "#1D2A24";
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = muted ? PALETTE.DANGER_RED : PALETTE.TARNISHED_BRASS;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.textAlign = "center";
    ctx.fillStyle = muted ? PALETTE.DANGER_RED : PALETTE.CREAM_TEXT;
    ctx.font = "bold 12px Courier New, monospace";
    ctx.fillText(muted ? "[M] MUTED" : "[M] SOUND: ON", btnX + btnW / 2, btnY + 18);
  }

  _drawOverlay(ctx, game) {
    const { WIDTH, HEIGHT, PALETTE } = CONFIG;
    ctx.fillStyle = "rgba(13, 13, 15, 0.84)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    if (game.state === GAME_STATES.LEVEL_INTRO) {
      this._drawLevelIntroOverlay(ctx, game);
      return;
    }

    const boxW = 680;
    const boxH = 340;
    const boxX = (WIDTH - boxW) / 2;
    const boxY = (HEIGHT - boxH) / 2;

    this._drawBrassPlate(ctx, boxX, boxY, boxW, boxH, PALETTE.TARNISHED_BRASS, "rgba(22, 24, 31, 0.96)");

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.TARNISHED_BRASS;
    ctx.font = "bold 28px Courier New, monospace";

    let title = "";
    let body = "";
    let actionText = "";

    switch (game.state) {
      case GAME_STATES.MENU:
        title = "THE CALIPER'S TOLL";
        body = "Measure with brass precision. Balance the crystal. Survive the off-beat mallet.";
        actionText = "Click anywhere or press ENTER to Begin";
        break;
      case GAME_STATES.PAUSED:
        title = "PAUSED";
        body = "Press ESC to Resume or R to Restart Level.";
        actionText = "Click or press ESC to Resume";
        break;
      case GAME_STATES.LEVEL_COMPLETE:
        title = "LEVEL COMPLETE";
        body = `${game.level.name} cleared! Sorted: ${game.sorting.sortedCount}/${game.level.quota}`;
        actionText = "Click or press ENTER for Level 2 Introduction";
        break;
      case GAME_STATES.GAME_COMPLETE:
        title = "BOTH LEVELS COMPLETE";
        body = "You mastered The Mossy Workshop and The Soot Foundry!";
        actionText = "Click or press R / ENTER to Play Again";
        break;
      case GAME_STATES.GAME_OVER:
        title = "MECHANICAL FAILURE";
        body = game.gameOverReason || `Too many faults (${game.sorting.faultCount}).`;
        actionText = "Press R or Click to Instant Restart";
        break;
      default:
        title = game.state;
        break;
    }

    ctx.fillText(title, WIDTH / 2, boxY + 84);

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "16px Courier New, monospace";
    ctx.fillText(body, WIDTH / 2, boxY + 148);

    ctx.fillStyle = "#A9977A";
    ctx.font = "italic 13px Courier New, monospace";
    ctx.fillText(`"${game.dialogue.currentLine}"`, WIDTH / 2, boxY + 195);

    ctx.fillStyle = PALETTE.SMOGGY_AMBER;
    ctx.font = "bold 16px Courier New, monospace";
    ctx.fillText(actionText, WIDTH / 2, boxY + 260);
  }

  _drawLevelIntroOverlay(ctx, game) {
    const { WIDTH, HEIGHT, PALETTE } = CONFIG;
    const boxW = 860;
    const boxH = 500;
    const boxX = (WIDTH - boxW) / 2;
    const boxY = (HEIGHT - boxH) / 2;

    this._drawBrassPlate(ctx, boxX, boxY, boxW, boxH, PALETTE.TARNISHED_BRASS, "rgba(22, 24, 31, 0.96)");

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.TARNISHED_BRASS;
    ctx.font = "bold 26px Courier New, monospace";
    ctx.fillText(game.level.name.toUpperCase(), WIDTH / 2, boxY + 52);

    ctx.fillStyle = PALETTE.SMOGGY_AMBER;
    ctx.font = "bold 14px Courier New, monospace";
    ctx.fillText(game.level.subtitle, WIDTH / 2, boxY + 80);

    ctx.textAlign = "left";
    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "14px Courier New, monospace";
    let ly = boxY + 122;
    for (const para of game.level.introLines) {
      const wrapped = this._wrapText(ctx, para, boxW - 72);
      for (const line of wrapped) {
        ctx.fillText(line, boxX + 36, ly);
        ly += 21;
      }
      ly += 10;
    }

    const ctrlY = boxY + 340;
    ctx.fillStyle = "#0E1015";
    ctx.fillRect(boxX + 36, ctrlY, boxW - 72, 74);
    ctx.strokeStyle = PALETTE.DUSTY_TEAL;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX + 36, ctrlY, boxW - 72, 74);

    ctx.fillStyle = PALETTE.SMOGGY_AMBER;
    ctx.font = "bold 13px Courier New, monospace";
    ctx.fillText("CONTROLS", boxX + 52, ctrlY + 22);

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "12px Courier New, monospace";
    ctx.fillText(
      "W/S or Up/Down or Drag: Caliper Jaws   |   A/D or Left/Right or Drag: Tilt Beam   |   M: Mute",
      boxX + 52,
      ctrlY + 42
    );
    ctx.fillText(
      "Click Chute or 1/2/3: Sort Part   |   SPACE: Stabilize Dampener   |   R: Restart   |   ESC: Pause",
      boxX + 52,
      ctrlY + 60
    );

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.SUCCESS_GREEN;
    ctx.font = "bold 17px Courier New, monospace";
    ctx.fillText("Click anywhere or press ENTER to Start Level", WIDTH / 2, boxY + 458);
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

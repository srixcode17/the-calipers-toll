import { CONFIG } from "../config.js";
import { drawBrassPlate, wrapText } from "./drawUtils.js";

export function drawTopHud(ctx, game, alpha) {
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
  // Quarter tick marks for colorblind-friendly threshold reading
  ctx.strokeStyle = "rgba(13, 13, 15, 0.7)";
  ctx.lineWidth = 1;
  for (const frac of [0.25, 0.5, 0.75]) {
    const tx = barX + barW * frac;
    ctx.beginPath();
    ctx.moveTo(tx, barY + 2);
    ctx.lineTo(tx, barY + barH - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.TARNISHED_BRASS;
  ctx.font = "bold 17px Courier New, monospace";
  ctx.fillText(game.level.name.toUpperCase(), 640, 24);

  const liveScore = game.getDisplayScore ? game.getDisplayScore() : (game.totalScore || 0) + game.sorting.score;
  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "bold 14px Courier New, monospace";
  ctx.fillText(
    `SORTED: ${game.sorting.sortedCount}/${game.level.quota}  |  FAULTS: ${game.sorting.faultCount}  |  STREAK: ${game.sorting.streak}  |  SCORE: ${liveScore}`,
    640,
    47
  );

  // Segmented quota progress bar
  const segCount = game.level.quota;
  const progW = 360;
  const progX = 640 - progW / 2;
  const progY = 56;
  const segGap = 3;
  const segW = (progW - segGap * (segCount - 1)) / segCount;
  for (let i = 0; i < segCount; i++) {
    const filled = i < game.sorting.sortedCount;
    ctx.fillStyle = filled ? PALETTE.SUCCESS_GREEN : "#1A1E26";
    ctx.fillRect(progX + i * (segW + segGap), progY, segW, 10);
    ctx.strokeStyle = filled ? "#7CE88C" : PALETTE.WARM_COPPER;
    ctx.lineWidth = 1;
    ctx.strokeRect(progX + i * (segW + segGap), progY, segW, 10);
  }

  drawRhythmHud(ctx, game, alpha);
}

export function drawRhythmHud(ctx, game, alpha) {
  const { PALETTE, RHYTHM } = CONFIG;
  const boxX = CONFIG.WIDTH - 322;
  const boxY = 8;
  const boxW = 298;
  const boxH = 64;

  const rhythm = game.rhythm;
  const phase = rhythm.getInterpolatedPhase(alpha);
  const inSafe = rhythm.isInSafeWindow();
  const approaching = rhythm.isApproachingWindow();

  const border = !rhythm.active
    ? "#444A56"
    : inSafe
      ? PALETTE.SUCCESS_GREEN
      : approaching
        ? "#F4C95D"
        : rhythm.hazardArmed
          ? PALETTE.SMOGGY_AMBER
          : PALETTE.WARM_COPPER;

  drawBrassPlate(ctx, boxX, boxY, boxW, boxH, border, "rgba(14, 16, 21, 0.95)");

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
        : approaching
          ? "#F4C95D"
          : PALETTE.SMOGGY_AMBER;
    ctx.fillText(
      rhythm.stabilized
        ? "DAMPENER: STABILIZED"
        : inSafe
          ? "PRESS [SPACE] NOW!"
          : approaching
            ? "GET READY... [SPACE]"
            : "OFF-BEAT HAZARD ARMED",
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

  if (rhythm.stabilizePulse > 0.05) {
    ctx.strokeStyle = `rgba(88, 179, 104, ${rhythm.stabilizePulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bobX, bobY, 7 + (1 - rhythm.stabilizePulse) * 12, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (rhythm.feedback) {
    ctx.textAlign = "right";
    ctx.font = "bold 13px Courier New, monospace";
    ctx.fillStyle = rhythm.feedback.ok ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
    ctx.fillText(rhythm.feedback.text, CONFIG.WIDTH - 24, 98);
  }
}

export function drawReadoutPanel(ctx, game) {
  const { PALETTE } = CONFIG;
  const evalResult = game.currentEvaluation;
  const panelX = 36;
  const panelY = 112;
  const panelW = 324;
  const panelH = 195;

  drawBrassPlate(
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
  ctx.strokeStyle = "rgba(200, 150, 62, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX + 16, panelY + 34);
  ctx.lineTo(panelX + panelW - 16, panelY + 34);
  ctx.stroke();

  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "15px Courier New, monospace";
  ctx.fillText(`Measured Jaw : ${evalResult.measured.toFixed(1)} px`, panelX + 16, panelY + 56);

  if (evalResult.target !== null) {
    const sign = evalResult.signedDelta > 0 ? "+" : "";
    const deltaText = evalResult.isExact ? "EXACT" : `${sign}${evalResult.signedDelta.toFixed(1)} px`;
    ctx.fillText(`Target Width : ${evalResult.target} ±${evalResult.tolerance} px`, panelX + 16, panelY + 84);
    ctx.fillText(`Jaw Offset   : ${deltaText}`, panelX + 16, panelY + 112);
    ctx.fillText(`Accuracy     : ${evalResult.accuracy}%`, panelX + 16, panelY + 140);

    // Tolerance proximity meter
    const meterX = panelX + 16;
    const meterY = panelY + 148;
    const meterW = panelW - 32;
    const meterH = 8;
    ctx.fillStyle = "#0B0C0F";
    ctx.fillRect(meterX, meterY, meterW, meterH);
    ctx.fillStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
    ctx.fillRect(meterX + 1, meterY + 1, (meterW - 2) * evalResult.proximity, meterH - 2);

    ctx.fillStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
    ctx.font = "bold 14px Courier New, monospace";
    const hint = evalResult.signedDelta < 0 ? "TOO NARROW — WIDEN (W)" : "TOO WIDE — NARROW (S)";
    ctx.fillText(
      evalResult.isExact
        ? "[EXACT] PERFECT MATCH [SORT]"
        : evalResult.inTolerance
          ? "[OK] IN TOLERANCE [SORT NOW]"
          : `[!] ${hint}`,
      panelX + 16,
      panelY + 178
    );
  } else {
    ctx.fillStyle = "#8B93A0";
    ctx.fillText("Waiting for next part...", panelX + 16, panelY + 94);
  }

  const tutX = CONFIG.WIDTH - 344;
  const tutY = 112;
  const tutW = 308;
  const tutH = 195;
  drawBrassPlate(ctx, tutX, tutY, tutW, tutH, PALETTE.DUSTY_TEAL);

  ctx.fillStyle = PALETTE.SMOGGY_AMBER;
  ctx.font = "bold 14px Courier New, monospace";
  ctx.fillText("WORKSHOP BRIEF", tutX + 16, tutY + 26);
  ctx.strokeStyle = "rgba(38, 70, 83, 0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tutX + 16, tutY + 34);
  ctx.lineTo(tutX + tutW - 16, tutY + 34);
  ctx.stroke();

  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "12px Courier New, monospace";
  let lineY = tutY + 50;
  for (const step of game.level.tutorialSteps) {
    const wrapped = wrapText(ctx, step, tutW - 32);
    for (const line of wrapped) {
      ctx.fillText(line, tutX + 16, lineY);
      lineY += 17;
    }
    lineY += 5;
  }
}

export function drawBottomControlsBar(ctx, audio) {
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
  ctx.fillStyle = "#C0C8D4";
  ctx.font = "12px Courier New, monospace";
  ctx.fillText(
    "W/S (+Shift): Jaws | A/D: Beam | SPACE: Stabilize | Wheel/Drag: Adjust | 1-3/Click: Sort | R: Restart | ESC: Pause",
    20,
    CONFIG.HEIGHT - 15
  );

  const { X: btnX, Y: btnY, WIDTH: btnW, HEIGHT: btnH } = CONFIG.UI.MUTE_BUTTON;
  const muted = Boolean(audio?.muted);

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

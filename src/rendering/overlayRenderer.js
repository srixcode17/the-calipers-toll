import { CONFIG, GAME_STATES } from "../config.js";
import { drawBrassPlate, wrapText } from "./drawUtils.js";

export function drawOverlay(ctx, game) {
  const { WIDTH, HEIGHT, PALETTE } = CONFIG;
  ctx.fillStyle = "rgba(13, 13, 15, 0.84)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (game.state === GAME_STATES.MENU) {
    drawMenuOverlay(ctx, game);
    return;
  }

  if (game.state === GAME_STATES.LEVEL_INTRO) {
    drawLevelIntroOverlay(ctx, game);
    return;
  }

  const boxW = 720;
  const boxH = 370;
  const boxX = (WIDTH - boxW) / 2;
  const boxY = (HEIGHT - boxH) / 2;

  const isFailure = game.state === GAME_STATES.GAME_OVER;
  const isSuccess = game.state === GAME_STATES.LEVEL_COMPLETE || game.state === GAME_STATES.GAME_COMPLETE;
  const borderCol = isFailure ? PALETTE.DANGER_RED : isSuccess ? PALETTE.SUCCESS_GREEN : PALETTE.TARNISHED_BRASS;

  drawBrassPlate(ctx, boxX, boxY, boxW, boxH, borderCol, "rgba(22, 24, 31, 0.96)");

  // Level badge at top of modal
  ctx.textAlign = "center";
  ctx.fillStyle = "#8DB3C0";
  ctx.font = "bold 12px Courier New, monospace";
  ctx.fillText(game.level.name.toUpperCase(), WIDTH / 2, boxY + 32);

  ctx.fillStyle = borderCol;
  ctx.font = "bold 28px Courier New, monospace";

  let title = "";
  let body = "";
  let actionText = "";

  switch (game.state) {
    case GAME_STATES.PAUSED:
      title = "WORKSHOP PAUSED";
      body = `Sorted: ${game.sorting.sortedCount}/${game.level.quota}  •  Score: ${(game.totalScore || 0) + game.sorting.score}  •  Integrity: ${Math.round(game.integrity)}%`;
      actionText = "Click or press ESC to Resume  |  R to Restart";
      break;
    case GAME_STATES.LEVEL_COMPLETE:
      title = "LEVEL COMPLETE";
      body = `${game.level.name} cleared! Sorted: ${game.sorting.sortedCount}/${game.level.quota}  •  Avg Accuracy: ${game.sorting.getAverageAccuracy()}%`;
      actionText = "Click or press ENTER for Level 2 Introduction";
      break;
    case GAME_STATES.GAME_COMPLETE:
      title = "BOTH LEVELS COMPLETE";
      body = `Final Score: ${game.totalScore}  •  Best Streak: ${game.sorting.bestStreak}  •  Integrity: ${Math.round(game.integrity)}%`;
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

  ctx.fillText(title, WIDTH / 2, boxY + 76);

  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "15px Courier New, monospace";
  let by = boxY + 118;
  for (const line of wrapText(ctx, body, boxW - 72).slice(0, 2)) {
    ctx.fillText(line, WIDTH / 2, by);
    by += 22;
  }

  if (game.state === GAME_STATES.LEVEL_COMPLETE) {
    ctx.fillStyle = PALETTE.SUCCESS_GREEN;
    ctx.font = "bold 14px Courier New, monospace";
    ctx.fillText(
      `Score: ${game.totalScore}  |  Best Streak: ${game.sorting.bestStreak}  |  Faults: ${game.sorting.faultCount}  |  Integrity: ${Math.round(game.integrity)}%`,
      WIDTH / 2,
      boxY + 172
    );
  } else if (game.state === GAME_STATES.GAME_OVER && game.gameOverTip) {
    ctx.fillStyle = PALETTE.SMOGGY_AMBER;
    ctx.font = "13px Courier New, monospace";
    ctx.fillText(game.gameOverTip, WIDTH / 2, boxY + 172);
  }

  ctx.fillStyle = "#A9977A";
  ctx.font = "italic 13px Courier New, monospace";
  let qy = boxY + 214;
  for (const qline of wrapText(ctx, `"${game.dialogue.currentLine}"`, boxW - 88).slice(0, 2)) {
    ctx.fillText(qline, WIDTH / 2, qy);
    qy += 18;
  }

  // Action callout bar
  const btnW = 480;
  const btnH = 38;
  const btnX = WIDTH / 2 - btnW / 2;
  const btnY = boxY + 292;
  ctx.fillStyle = "rgba(12, 14, 19, 0.9)";
  ctx.fillRect(btnX, btnY, btnW, btnH);
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(btnX, btnY, btnW, btnH);

  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "bold 15px Courier New, monospace";
  ctx.fillText(actionText, WIDTH / 2, btnY + 24);
}

export function drawLevelIntroOverlay(ctx, game) {
  const { WIDTH, HEIGHT, PALETTE } = CONFIG;
  const boxW = 860;
  const boxH = 500;
  const boxX = (WIDTH - boxW) / 2;
  const boxY = (HEIGHT - boxH) / 2;

  drawBrassPlate(ctx, boxX, boxY, boxW, boxH, PALETTE.TARNISHED_BRASS, "rgba(22, 24, 31, 0.96)");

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
    const wrapped = wrapText(ctx, para, boxW - 72);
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
    "W/S or Up/Down (+Shift Fine / Wheel / Drag): Caliper Jaws   |   A/D or Left/Right or Drag: Tilt Beam",
    boxX + 52,
    ctrlY + 42
  );
  ctx.fillText(
    "Click Chute or 1/2/3: Sort Part   |   SPACE: Stabilize   |   M: Mute   |   R: Restart   |   ESC/P: Pause",
    boxX + 52,
    ctrlY + 60
  );

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.SUCCESS_GREEN;
  ctx.font = "bold 17px Courier New, monospace";
  ctx.fillText("Click anywhere or press ENTER to Start Level", WIDTH / 2, boxY + 458);
}

export function drawMenuOverlay(ctx, game) {
  const { WIDTH, HEIGHT, PALETTE } = CONFIG;
  const boxW = 780;
  const boxH = 440;
  const boxX = (WIDTH - boxW) / 2;
  const boxY = (HEIGHT - boxH) / 2;

  drawBrassPlate(ctx, boxX, boxY, boxW, boxH, PALETTE.TARNISHED_BRASS, "rgba(18, 20, 26, 0.96)");

  // Decorative brass caliper emblem
  const cx = WIDTH / 2;
  const ey = boxY + 46;
  ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 26, ey - 10);
  ctx.lineTo(cx + 26, ey - 10);
  ctx.moveTo(cx - 18, ey - 10);
  ctx.lineTo(cx - 12, ey + 14);
  ctx.moveTo(cx + 18, ey - 10);
  ctx.lineTo(cx + 12, ey + 14);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.TARNISHED_BRASS;
  ctx.font = "bold 34px Courier New, monospace";
  ctx.fillText("THE CALIPER'S TOLL", cx, boxY + 104);

  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "15px Courier New, monospace";
  const taglines = wrapText(
    ctx,
    "Measure with brass precision. Balance the crystal. Survive the off-beat mallet.",
    boxW - 96
  );
  let ty = boxY + 136;
  for (const line of taglines) {
    ctx.fillText(line, cx, ty);
    ty += 20;
  }

  // Two-column level preview cards
  const cardW = 330;
  const cardH = 126;
  const cardY = boxY + 190;
  const cards = [
    {
      x: boxX + 46,
      title: "LEVEL 1: MOSSY WORKSHOP",
      meta: "2 Categories • ±8 px • Quota 8",
      desc: "Introductory vernier caliper and safe balance beam practice."
    },
    {
      x: boxX + boxW - 46 - cardW,
      title: "LEVEL 2: SOOT FOUNDRY",
      meta: "3 Categories • ±4 px • Quota 12",
      desc: "Fragile crystal payload and active off-beat acoustic dampeners."
    }
  ];

  for (const card of cards) {
    ctx.fillStyle = "rgba(12, 14, 19, 0.9)";
    ctx.fillRect(card.x, cardY, cardW, cardH);
    ctx.strokeStyle = PALETTE.DUSTY_TEAL;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(card.x, cardY, cardW, cardH);

    ctx.textAlign = "left";
    ctx.fillStyle = PALETTE.SMOGGY_AMBER;
    ctx.font = "bold 13px Courier New, monospace";
    ctx.fillText(card.title, card.x + 14, cardY + 24);

    ctx.fillStyle = "#8DB3C0";
    ctx.font = "bold 12px Courier New, monospace";
    ctx.fillText(card.meta, card.x + 14, cardY + 46);

    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "12px Courier New, monospace";
    let cy = cardY + 70;
    for (const line of wrapText(ctx, card.desc, cardW - 28)) {
      ctx.fillText(line, card.x + 14, cy);
      cy += 17;
    }
  }

  // Start prompt button
  const btnW = 340;
  const btnH = 42;
  const btnX = cx - btnW / 2;
  const btnY = boxY + 352;
  ctx.fillStyle = "#1D2A24";
  ctx.fillRect(btnX, btnY, btnW, btnH);
  ctx.strokeStyle = PALETTE.SUCCESS_GREEN;
  ctx.lineWidth = 2;
  ctx.strokeRect(btnX, btnY, btnW, btnH);

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.SUCCESS_GREEN;
  ctx.font = "bold 16px Courier New, monospace";
  ctx.fillText("ENTER or CLICK TO BEGIN", cx, btnY + 26);
}

import { CONFIG, GAME_STATES } from "../config.js";
import { drawBrassPlate, wrapText } from "./drawUtils.js";

export function drawOverlay(ctx, game) {
  const { WIDTH, HEIGHT, PALETTE } = CONFIG;
  ctx.fillStyle = "rgba(13, 13, 15, 0.84)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (game.state === GAME_STATES.LEVEL_INTRO) {
    drawLevelIntroOverlay(ctx, game);
    return;
  }

  const boxW = 680;
  const boxH = 340;
  const boxX = (WIDTH - boxW) / 2;
  const boxY = (HEIGHT - boxH) / 2;

  drawBrassPlate(ctx, boxX, boxY, boxW, boxH, PALETTE.TARNISHED_BRASS, "rgba(22, 24, 31, 0.96)");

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

  ctx.fillText(title, WIDTH / 2, boxY + 84);

  ctx.fillStyle = PALETTE.CREAM_TEXT;
  ctx.font = "15px Courier New, monospace";
  ctx.fillText(body, WIDTH / 2, boxY + 144);

  if (game.state === GAME_STATES.LEVEL_COMPLETE) {
    ctx.fillStyle = PALETTE.SUCCESS_GREEN;
    ctx.font = "bold 14px Courier New, monospace";
    ctx.fillText(
      `Score: ${game.totalScore}  |  Best Streak: ${game.sorting.bestStreak}  |  Faults: ${game.sorting.faultCount}  |  Integrity: ${Math.round(game.integrity)}%`,
      WIDTH / 2,
      boxY + 174
    );
  } else if (game.state === GAME_STATES.GAME_OVER && game.gameOverTip) {
    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "13px Courier New, monospace";
    ctx.fillText(game.gameOverTip, WIDTH / 2, boxY + 174);
  }

  ctx.fillStyle = "#A9977A";
  ctx.font = "italic 13px Courier New, monospace";
  ctx.fillText(`"${game.dialogue.currentLine}"`, WIDTH / 2, boxY + 210);

  ctx.fillStyle = PALETTE.SMOGGY_AMBER;
  ctx.font = "bold 16px Courier New, monospace";
  ctx.fillText(actionText, WIDTH / 2, boxY + 266);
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

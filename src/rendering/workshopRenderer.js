import { CONFIG } from "../config.js";
import { drawBrassPlate } from "./drawUtils.js";

export function drawInspectionBay(ctx, game, alpha) {
  const { INSPECTION_ZONE, PALETTE } = CONFIG;
  const left = INSPECTION_ZONE.X - INSPECTION_ZONE.WIDTH / 2;
  const top = INSPECTION_ZONE.Y - INSPECTION_ZONE.HEIGHT / 2;

  drawBrassPlate(
    ctx,
    left,
    top,
    INSPECTION_ZONE.WIDTH,
    INSPECTION_ZONE.HEIGHT,
    PALETTE.DUSTY_TEAL,
    "rgba(24, 27, 34, 0.9)"
  );

  // Subtle stage center crosshair & scale ticks
  ctx.strokeStyle = "rgba(140, 152, 168, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(INSPECTION_ZONE.X, top + 24);
  ctx.lineTo(INSPECTION_ZONE.X, top + INSPECTION_ZONE.HEIGHT - 22);
  ctx.stroke();

  ctx.fillStyle = "#8C98A8";
  ctx.font = "11px Courier New, monospace";
  ctx.textAlign = "center";
  ctx.fillText("INSPECTION STAGE", INSPECTION_ZONE.X, top + INSPECTION_ZONE.HEIGHT - 8);

  for (const part of game.parts) {
    const pos = part.getInterpolatedPos(alpha);
    const pw = part.targetWidth;
    const ph = part.height;
    const px = pos.x - pw / 2;
    const py = pos.y - ph / 2;

    // Subtle drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(px + 3, py + 4, pw, ph);

    ctx.fillStyle = part.color;
    ctx.fillRect(px, py, pw, ph);

    // Category-specific mechanical silhouette details
    ctx.fillStyle = "rgba(13, 13, 15, 0.35)";
    if (part.category === "wide" || part.category === "medium") {
      // Gear / cog teeth notches along top and bottom
      for (let tx = px + 8; tx < px + pw - 8; tx += 14) {
        ctx.fillRect(tx, py, 6, 5);
        ctx.fillRect(tx, py + ph - 5, 6, 5);
      }
    } else if (part.category === "heavy") {
      // Flange corner bolts
      for (const [bx, by] of [
        [px + 8, py + 8],
        [px + pw - 8, py + 8],
        [px + 8, py + ph - 8],
        [px + pw - 8, py + ph - 8]
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pin / reed machined groove lines
      ctx.fillRect(px + 4, pos.y - 6, pw - 8, 2);
      ctx.fillRect(px + 4, pos.y + 4, pw - 8, 2);
    }

    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);
    ctx.strokeStyle = PALETTE.CREAM_TEXT;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);

    // Center datum notch
    ctx.fillStyle = PALETTE.PITCH_BLACK;
    ctx.fillRect(pos.x - 2, py + 6, 4, ph - 12);

    if (part.state === "inspecting") {
      ctx.fillStyle = PALETTE.CREAM_TEXT;
      ctx.font = "bold 12px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${part.categoryLabel.toUpperCase()} (${part.targetWidth}px)`, INSPECTION_ZONE.X, top + 18);
    }
  }
}

export function drawCaliper(ctx, game, alpha) {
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
  const jawColor = evalResult.isExact
    ? "#7CE88C"
    : evalResult.inTolerance
      ? PALETTE.SUCCESS_GREEN
      : PALETTE.TARNISHED_BRASS;

  // Draw visual tolerance band around active part's target width
  if (evalResult.target !== null && evalResult.tolerance !== null) {
    const targetHalf = evalResult.target / 2;
    const tolHalf = evalResult.tolerance / 2;
    ctx.save();
    ctx.fillStyle = evalResult.inTolerance ? "rgba(88, 179, 104, 0.22)" : "rgba(217, 155, 82, 0.16)";
    ctx.fillRect(cx - targetHalf - tolHalf, y + 60, tolHalf * 2, 8);
    ctx.fillRect(cx + targetHalf - tolHalf, y + 60, tolHalf * 2, 8);
    ctx.strokeStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - targetHalf - tolHalf, y + 60, tolHalf * 2, 8);
    ctx.strokeRect(cx + targetHalf - tolHalf, y + 60, tolHalf * 2, 8);
    ctx.restore();
  }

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

  // Inner jaw tip alignment ticks
  ctx.fillStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.CREAM_TEXT;
  ctx.fillRect(cx - half - 3, y + 20, 3, 14);
  ctx.fillRect(cx + half, y + 20, 3, 14);

  ctx.strokeStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.SMOGGY_AMBER;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx - half, y + 64);
  ctx.lineTo(cx + half, y + 64);
  ctx.stroke();
  ctx.setLineDash([]);

  // Compact live gap pill under span line
  const pillW = 76;
  const pillH = 18;
  ctx.fillStyle = "rgba(13, 13, 15, 0.88)";
  ctx.fillRect(cx - pillW / 2, y + 69, pillW, pillH);
  ctx.strokeStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.WARM_COPPER;
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - pillW / 2, y + 69, pillW, pillH);
  ctx.fillStyle = evalResult.inTolerance ? PALETTE.SUCCESS_GREEN : PALETTE.CREAM_TEXT;
  ctx.font = "bold 11px Courier New, monospace";
  ctx.textAlign = "center";
  ctx.fillText(`${evalResult.measured.toFixed(0)} px`, cx, y + 81);

  const handles = game.caliper.getJawHandles();
  const mx = game.input.mouse.x;
  const my = game.input.mouse.y;
  for (const h of [handles.left, handles.right]) {
    const hovered = Math.hypot(mx - h.x, my - h.y) <= h.radius + 8;
    ctx.fillStyle = game.caliper.dragging || hovered ? PALETTE.CREAM_TEXT : PALETTE.WARM_COPPER;
    ctx.beginPath();
    ctx.arc(h.x, h.y, hovered ? 11 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.TARNISHED_BRASS;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawSortingChutes(ctx, game) {
  const { PALETTE } = CONFIG;
  const mx = game.input.mouse.x;
  const my = game.input.mouse.y;
  const activePart = game.getActivePart();
  const readyToSort = Boolean(activePart && game.currentEvaluation?.inTolerance);

  for (const chute of game.sorting.chutes) {
    const left = chute.x - chute.width / 2;
    const top = chute.y - chute.height / 2;
    const hovered = mx >= left && mx <= left + chute.width && my >= top && my <= top + chute.height;
    const isTargetMatch = readyToSort && activePart.category === chute.id;

    let bg = hovered ? "rgba(42, 49, 62, 0.96)" : "rgba(22, 25, 32, 0.92)";
    let border = hovered ? PALETTE.CREAM_TEXT : isTargetMatch ? PALETTE.SUCCESS_GREEN : chute.color;

    if (chute.flashTimer > 0) {
      bg = chute.flashOk ? "rgba(30, 58, 42, 0.96)" : "rgba(63, 30, 34, 0.96)";
      border = chute.flashOk ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
    }

    const yOffset = hovered ? -2 : 0;
    drawBrassPlate(ctx, left, top + yOffset, chute.width, chute.height, border, bg);

    // Tactile hotkey keycap
    ctx.fillStyle = isTargetMatch ? PALETTE.SUCCESS_GREEN : PALETTE.WARM_COPPER;
    ctx.fillRect(left + 10, top + yOffset + 11, 22, 20);
    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left + 10, top + yOffset + 11, 22, 20);
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.PITCH_BLACK;
    ctx.font = "bold 12px Courier New, monospace";
    ctx.fillText(chute.hotkey, left + 21, top + yOffset + 25);

    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.CREAM_TEXT;
    ctx.font = "bold 13px Courier New, monospace";
    ctx.fillText(chute.label, chute.x + 12, chute.y + yOffset - 6);

    ctx.fillStyle = isTargetMatch ? "#A8E6B3" : "#AEB7C4";
    ctx.font = "12px Courier New, monospace";
    ctx.fillText(chute.rangeText, chute.x, chute.y + yOffset + 17);
  }

  if (game.sorting.lastFeedback) {
    const fb = game.sorting.lastFeedback;
    const prefix = fb.ok ? "[OK]" : "[FAULT]";
    const text = `${prefix} ${fb.message}`;
    ctx.font = "bold 14px Courier New, monospace";
    const tw = Math.min(620, ctx.measureText(text).width + 28);
    ctx.fillStyle = "rgba(13, 13, 15, 0.9)";
    ctx.fillRect(640 - tw / 2, 469, tw, 24);
    ctx.strokeStyle = fb.ok ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(640 - tw / 2, 469, tw, 24);
    ctx.textAlign = "center";
    ctx.fillStyle = fb.ok ? PALETTE.SUCCESS_GREEN : PALETTE.DANGER_RED;
    ctx.fillText(text, 640, 486);
  }
}

export function drawBalanceBeam(ctx, game, alpha) {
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

  // Danger or recovery aura around crystal
  const pulse = 0.5 + 0.5 * Math.sin((game.collector?.time || 0) * 7.5);
  if (bal.inDanger || (bal.canBreak && bal.stability <= 45)) {
    ctx.fillStyle = bal.stability <= 30
      ? `rgba(217, 83, 79, ${0.18 + pulse * 0.22})`
      : `rgba(217, 155, 82, ${0.14 + pulse * 0.16})`;
    ctx.beginPath();
    ctx.arc(crystalX, crystalY, 24 + pulse * 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (bal.stability < 100) {
    ctx.fillStyle = "rgba(88, 179, 104, 0.14)";
    ctx.beginPath();
    ctx.arc(crystalX, crystalY, 22, 0, Math.PI * 2);
    ctx.fill();
  }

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

  // Inner crystal facet highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(crystalX, crystalY - 13);
  ctx.lineTo(crystalX - 7, crystalY - 1);
  ctx.lineTo(crystalX, crystalY + 11);
  ctx.stroke();

  if (bal.stability < 70) {
    ctx.strokeStyle = PALETTE.PITCH_BLACK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(crystalX - 4, crystalY - 8);
    ctx.lineTo(crystalX + 2, crystalY + 2);
    ctx.lineTo(crystalX - 3, crystalY + 12);
    if (bal.stability < 40) {
      ctx.moveTo(crystalX + 2, crystalY + 2);
      ctx.lineTo(crystalX + 8, crystalY + 6);
      ctx.moveTo(crystalX - 4, crystalY - 2);
      ctx.lineTo(crystalX - 10, crystalY + 2);
    }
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

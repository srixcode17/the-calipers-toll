import { CONFIG } from "../config.js";

/**
 * Draw a framed brass plate with copper corner rivets.
 */
export function drawBrassPlate(
  ctx,
  x,
  y,
  w,
  h,
  borderColor = CONFIG.PALETTE.TARNISHED_BRASS,
  bgColor = "rgba(20, 21, 26, 0.92)"
) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = CONFIG.PALETTE.PITCH_BLACK;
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

/**
 * Wrap text to fit within maxWidth using the current canvas font.
 */
export function wrapText(ctx, text, maxWidth) {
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

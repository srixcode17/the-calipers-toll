import { CONFIG, GAME_STATES } from "../config.js";
import {
  drawBottomControlsBar,
  drawReadoutPanel,
  drawTopHud
} from "./hudRenderer.js";
import {
  drawBalanceBeam,
  drawCaliper,
  drawInspectionBay,
  drawSortingChutes
} from "./workshopRenderer.js";
import { drawOverlay } from "./overlayRenderer.js";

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

    if (this.background) {
      this.background.draw(ctx, game, alpha);
    }

    drawTopHud(ctx, game, alpha);
    drawInspectionBay(ctx, game, alpha);
    drawCaliper(ctx, game, alpha);
    drawSortingChutes(ctx, game);
    drawBalanceBeam(ctx, game, alpha);
    drawReadoutPanel(ctx, game);

    game.collector.draw(ctx);
    game.dialogue.draw(ctx);

    if (this.effects) {
      this.effects.drawParticles(ctx);
    }

    ctx.restore();

    if (this.effects) {
      this.effects.drawFlash(ctx, WIDTH, HEIGHT);
    }

    drawBottomControlsBar(ctx, this.audio);

    if (game.state !== GAME_STATES.PLAYING) {
      drawOverlay(ctx, game);
    }
  }
}

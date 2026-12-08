import { CONFIG } from "./config.js";
import { InputSystem } from "./systems/input.js";
import { Game } from "./game.js";
import { AssetLoader } from "./rendering/assets.js";
import { BackgroundRenderer } from "./rendering/background.js";
import { GameFeelEffects } from "./rendering/effects.js";
import { AudioManager } from "./audio/audioManager.js";
import { GreyboxRenderer } from "./rendering/renderer.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;

if (!canvas || !ctx) {
  throw new Error("Could not initialize #game-canvas 2D rendering context.");
}

const input = new InputSystem(canvas, CONFIG.WIDTH, CONFIG.HEIGHT);
const assetLoader = new AssetLoader();
const background = new BackgroundRenderer(assetLoader);
const effects = new GameFeelEffects();
const audio = new AudioManager();

const game = new Game(input, { audio, effects });
const renderer = new GreyboxRenderer(ctx, { background, effects, audio });

// Preload downloaded backgrounds asynchronously without blocking gameplay
assetLoader.preloadAll();

// Unlock Web Audio on first user gesture and suspend when tab is hidden
const unlockAudio = () => {
  audio.unlock();
};
window.addEventListener("keydown", unlockAudio, { once: true });
canvas.addEventListener("pointerdown", unlockAudio, { once: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    audio.suspend();
  } else {
    audio.resume();
  }
});

let lastTime = performance.now();
let accumulator = 0;
let loopHalted = false;

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(CONFIG.WIDTH * dpr);
  const targetH = Math.round(CONFIG.HEIGHT * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
if (typeof ResizeObserver !== "undefined") {
  const shell = document.getElementById("game-shell") || canvas.parentElement;
  if (shell) {
    new ResizeObserver(resizeCanvas).observe(shell);
  }
}
resizeCanvas();

function frame(now) {
  if (loopHalted) return;
  try {
    const rawDt = Math.max(0, (now - lastTime) / 1000);
    lastTime = now;

    effects.updateRealTime(rawDt);

    if (effects.hitStopTimer <= 0) {
      const clampedDt = Math.min(rawDt, CONFIG.FIXED_DT * CONFIG.MAX_STEPS);
      accumulator += clampedDt;

      let steps = 0;
      while (accumulator >= CONFIG.FIXED_DT && steps < CONFIG.MAX_STEPS) {
        game.storePrevious();
        game.update(CONFIG.FIXED_DT);
        background.update(CONFIG.FIXED_DT);
        effects.updateParticles(CONFIG.FIXED_DT);
        input.endTick();
        accumulator -= CONFIG.FIXED_DT;
        steps += 1;
      }
    }

    const alpha = accumulator / CONFIG.FIXED_DT;
    renderer.render(game, alpha);
    requestAnimationFrame(frame);
  } catch (err) {
    loopHalted = true;
    console.error("Game loop halted due to unexpected error:", err);
  }
}

requestAnimationFrame(frame);

window.__CALIPER_GAME__ = game;
window.__CALIPER_ASSETS__ = assetLoader;

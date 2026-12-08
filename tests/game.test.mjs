import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG, GAME_STATES } from "../src/config.js";
import { Game } from "../src/game.js";
import { CaliperSystem } from "../src/systems/caliper.js";
import { SortingSystem } from "../src/systems/sorting.js";
import { BalanceSystem } from "../src/systems/balance.js";
import { RhythmSystem } from "../src/systems/rhythm.js";
import { InputSystem } from "../src/systems/input.js";
import { AudioManager } from "../src/audio/audioManager.js";
import { AssetLoader, drawCoverImage } from "../src/rendering/assets.js";
import { LEVEL_1 } from "../src/levels/level1.js";
import { LEVEL_2 } from "../src/levels/level2.js";

function createMockInput() {
  return {
    held: new Set(),
    justPressed: new Set(),
    mouse: { x: 0, y: 0, down: false, justPressed: false, justReleased: false },
    isHeld(action) {
      return this.held.has(action);
    },
    wasJustPressed(action) {
      return this.justPressed.has(action);
    },
    endTick() {
      this.justPressed.clear();
      this.mouse.justPressed = false;
      this.mouse.justReleased = false;
    }
  };
}

test("Game initializes in MENU state on Level 1", () => {
  const input = createMockInput();
  const game = new Game(input);
  assert.equal(game.state, GAME_STATES.MENU);
  assert.equal(game.level.id, 1);
  assert.equal(game.integrity, CONFIG.INTEGRITY.MAX);
});

test("Level 1 and Level 2 preserve distinct hazard and tolerance configurations", () => {
  assert.equal(LEVEL_1.activeDampeners, false);
  assert.equal(LEVEL_1.crystalCanBreak, false);
  assert.equal(LEVEL_1.tolerance, 8);

  assert.equal(LEVEL_2.activeDampeners, true);
  assert.equal(LEVEL_2.crystalCanBreak, true);
  assert.equal(LEVEL_2.tolerance, 4);
});

test("CaliperSystem evaluates part tolerance accurately", () => {
  const caliper = new CaliperSystem();
  caliper.jawGap = 62;
  const evalOk = caliper.evaluatePart({ targetWidth: 60, tolerance: 4 });
  assert.equal(evalOk.inTolerance, true);
  assert.equal(evalOk.delta, 2);
  assert.equal(evalOk.signedDelta, 2);
  assert.equal(evalOk.isExact, false);

  caliper.jawGap = 60.5;
  const evalExact = caliper.evaluatePart({ targetWidth: 60, tolerance: 4 });
  assert.equal(evalExact.isExact, true);

  caliper.jawGap = 70;
  const evalFail = caliper.evaluatePart({ targetWidth: 60, tolerance: 4 });
  assert.equal(evalFail.inTolerance, false);
});

test("SortingSystem validates both measurement and category", () => {
  const sorting = new SortingSystem();
  sorting.configure(LEVEL_1.categories);
  const part = {
    state: "inspecting",
    category: "narrow",
    categoryLabel: "Narrow Pin",
    targetWidth: 60,
    tolerance: 8,
    sendToChute() {}
  };

  const wrongChute = sorting.attemptSort(part, { inTolerance: true, measured: 60 }, sorting.getChuteByIndex(1));
  assert.equal(wrongChute.success, false);
  assert.equal(sorting.faultCount, 1);

  const rightChute = sorting.attemptSort(part, { inTolerance: true, measured: 60, accuracy: 100, isExact: true }, sorting.getChuteByIndex(0));
  assert.equal(rightChute.success, true);
  assert.equal(sorting.sortedCount, 1);
  assert.equal(sorting.streak, 1);
  assert.equal(sorting.exactCount, 1);
  assert.ok(sorting.score > 0);
});

test("BalanceSystem and RhythmSystem enforce Level 1 vs Level 2 behavior", () => {
  const balance = new BalanceSystem();
  balance.configure(LEVEL_1);
  assert.equal(balance.canBreak, false);

  const rhythm = new RhythmSystem();
  rhythm.configure(LEVEL_1.activeDampeners);
  assert.equal(rhythm.active, false);

  rhythm.configure(LEVEL_2.activeDampeners);
  assert.equal(rhythm.active, true);
  assert.equal(rhythm.hazardArmed, true);
});

test("Caliper and Balance prevent simultaneous drag conflict", () => {
  const input = createMockInput();
  const caliper = new CaliperSystem();
  const balance = new BalanceSystem();
  balance.configure(LEVEL_1);

  const handles = caliper.getJawHandles();
  input.mouse.x = handles.right.x;
  input.mouse.y = handles.right.y;
  input.mouse.down = true;
  input.mouse.justPressed = true;

  caliper.update(1 / 60, input, { canDrag: !balance.dragging });
  balance.update(1 / 60, input, { canDrag: !caliper.dragging });
  assert.equal(caliper.dragging, true);
  assert.equal(balance.dragging, false);
});

test("Game handles state transitions, pause, and restart reliably", () => {
  const input = createMockInput();
  const game = new Game(input);

  input.justPressed.add("confirm");
  game.update(1 / 60);
  assert.equal(game.state, GAME_STATES.LEVEL_INTRO);

  input.justPressed.add("confirm");
  game.update(1 / 60);
  assert.equal(game.state, GAME_STATES.PLAYING);

  game.caliper.dragging = true;
  input.justPressed.add("pause");
  game.update(1 / 60);
  assert.equal(game.state, GAME_STATES.PAUSED);
  assert.equal(game.caliper.dragging, false);

  game.integrity = 40;
  input.justPressed.add("restart");
  game.update(1 / 60);
  assert.equal(game.state, GAME_STATES.PLAYING);
  assert.equal(game.integrity, CONFIG.INTEGRITY.MAX);
  assert.equal(game.totalScore, 0);
});

test("CaliperSystem supports fine-tune Shift modifier and wheel nudge", () => {
  const input = createMockInput();
  input.modifiers = { shift: false };
  input.wheelDelta = 0;
  const caliper = new CaliperSystem();
  const startGap = caliper.jawGap;

  input.held.add("caliper_up");
  caliper.update(1 / 60, input);
  const normalStep = caliper.jawGap - startGap;

  caliper.reset(startGap);
  input.modifiers.shift = true;
  caliper.update(1 / 60, input);
  const fineStep = caliper.jawGap - startGap;
  assert.ok(fineStep > 0 && fineStep < normalStep);

  input.held.clear();
  caliper.reset(startGap);
  input.modifiers.shift = false;
  input.wheelDelta = -100;
  caliper.update(1 / 60, input);
  assert.ok(caliper.jawGap > startGap);
});

test("Game progresses from LEVEL_COMPLETE to Level 2 Intro and GAME_COMPLETE", () => {
  const input = createMockInput();
  const game = new Game(input);
  game.startLevel(0);
  game.sorting.score = 450;
  game.totalScore = 450;
  game.state = GAME_STATES.LEVEL_COMPLETE;

  input.justPressed.add("confirm");
  game.update(1 / 60);
  assert.equal(game.state, GAME_STATES.LEVEL_INTRO);
  assert.equal(game.level.id, 2);
  assert.equal(game.totalScore, 450);

  input.justPressed.add("confirm");
  game.update(1 / 60);
  assert.equal(game.state, GAME_STATES.PLAYING);
  assert.equal(game.rhythm.active, true);
});

test("BalanceSystem couples crystal offset torque and preserves Level 1 non-breaking demo", () => {
  const input = createMockInput();
  const balL1 = new BalanceSystem();
  balL1.configure(LEVEL_1);
  balL1.crystalPos = 150;
  balL1.stability = 30;
  for (let i = 0; i < 60; i++) balL1.update(1 / 60, input);
  assert.equal(balL1.shattered, false);
  assert.ok(balL1.stability >= 30);

  const balL2 = new BalanceSystem();
  balL2.configure(LEVEL_2);
  balL2.crystalPos = 160;
  balL2.stability = 1;
  for (let i = 0; i < 30; i++) balL2.update(1 / 60, input);
  assert.equal(balL2.shattered, true);
});

test("RhythmSystem stabilizes in safe window and ignores Level 1", () => {
  const input = createMockInput();
  const balance = new BalanceSystem();
  balance.configure(LEVEL_2);

  const r1 = new RhythmSystem();
  r1.configure(false);
  input.justPressed.add("stabilize");
  const out1 = r1.update(1 / 60, input, balance);
  assert.equal(out1.stabilized, false);
  assert.equal(out1.mistimed, false);

  const r2 = new RhythmSystem();
  r2.configure(true);
  r2.phase = CONFIG.RHYTHM.STRIKE_PHASE;
  input.justPressed.add("stabilize");
  const out2 = r2.update(1 / 60, input, balance);
  assert.equal(out2.stabilized, true);
  assert.ok(r2.stabilizePulse > 0);
});

test("Game populates clear gameOverReason and gameOverTip on crystal shatter", () => {
  const input = createMockInput();
  const game = new Game(input);
  game.startLevel(1);
  game.balance.crystalPos = 180;
  game.balance.stability = 0.1;
  for (let i = 0; i < 10 && game.state === GAME_STATES.PLAYING; i++) {
    game.update(1 / 60);
  }
  assert.equal(game.state, GAME_STATES.GAME_OVER);
  assert.ok(game.gameOverReason.includes("crystal"));
  assert.ok(game.gameOverTip.length > 0);
});

test("InputSystem maps accessibility aliases (KeyP, Numpad1-3, NumpadEnter)", () => {
  const mapKey = InputSystem.prototype._mapKey;
  assert.equal(mapKey("KeyP"), "pause");
  assert.equal(mapKey("Escape"), "pause");
  assert.equal(mapKey("Numpad1"), "chute_1");
  assert.equal(mapKey("Numpad2"), "chute_2");
  assert.equal(mapKey("Numpad3"), "chute_3");
  assert.equal(mapKey("NumpadEnter"), "confirm");
});

test("AudioManager toggles mute safely without browser AudioContext", () => {
  const audio = new AudioManager();
  assert.equal(audio.muted, false);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.setMuted(false), false);
});

test("AssetLoader and drawCoverImage handle missing/invalid assets gracefully", async () => {
  assert.equal(drawCoverImage(null, null, 0, 0, 100, 100), false);
  const loader = new AssetLoader();
  const assets = await loader.preloadAll();
  assert.equal(loader.loaded, true);
  assert.equal(loader.completedCount, loader.totalCount);
  assert.ok(Array.isArray(assets.backgrounds.level1));
});

test("Game.getDisplayScore does not double-count score on LEVEL_COMPLETE", () => {
  const input = createMockInput();
  const game = new Game(input);
  game.startLevel(0);
  game.sorting.score = 1200;
  assert.equal(game.getDisplayScore(), 1200);

  game.totalScore += game.sorting.score;
  game.state = GAME_STATES.LEVEL_COMPLETE;
  assert.equal(game.getDisplayScore(), 1200);
});

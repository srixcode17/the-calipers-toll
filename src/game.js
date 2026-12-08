import { CONFIG, GAME_STATES } from "./config.js";
import { CaliperSystem } from "./systems/caliper.js";
import { SortingSystem } from "./systems/sorting.js";
import { BalanceSystem } from "./systems/balance.js";
import { RhythmSystem } from "./systems/rhythm.js";
import { Collector } from "./entities/collector.js";
import { DialogueSystem } from "./ui/dialogue.js";
import { Part } from "./entities/part.js";
import { LEVEL_1 } from "./levels/level1.js";
import { LEVEL_2 } from "./levels/level2.js";

export class Game {
  constructor(input, { audio = null, effects = null } = {}) {
    this.input = input;
    this.audio = audio;
    this.effects = effects;

    this.caliper = new CaliperSystem();
    this.sorting = new SortingSystem();
    this.balance = new BalanceSystem();
    this.rhythm = new RhythmSystem();
    this.collector = new Collector(CONFIG.UI.COLLECTOR_X, CONFIG.UI.COLLECTOR_Y);
    this.dialogue = new DialogueSystem();

    this.levels = [LEVEL_1, LEVEL_2];
    this.levelIndex = 0;
    this.level = this.levels[0];

    this.state = GAME_STATES.MENU;
    this.integrity = CONFIG.INTEGRITY.MAX;
    this.totalScore = 0;
    this.gameOverReason = "";
    this.gameOverTip = "";
    this.damageGraceTimer = 0;
    this.parts = [];
    this.spawnTimer = 0;
    this.partCounter = 0;
    this.currentEvaluation = this.caliper.evaluatePart(null);

    this._lastTickGap = CONFIG.CALIPER.INITIAL_GAP;
    this._lastRhythmPhase = 0;
  }

  _resetLevelState(index) {
    const safeIndex = Math.max(0, Math.min(this.levels.length - 1, index));
    this.levelIndex = safeIndex;
    this.level = this.levels[safeIndex];
    this.integrity = CONFIG.INTEGRITY.MAX;
    this.gameOverReason = "";
    this.gameOverTip = "";
    this.damageGraceTimer = 0;
    this.parts = [];
    this.spawnTimer = 0.15;
    this.partCounter = 0;
    this.caliper.reset(CONFIG.CALIPER.INITIAL_GAP);
    this._lastTickGap = this.caliper.jawGap;
    this.sorting.configure(this.level.categories);
    this.balance.configure(this.level);
    this.rhythm.configure(this.level.activeDampeners);
    this._lastRhythmPhase = 0;
    this.currentEvaluation = this.caliper.evaluatePart(null);
    this.effects?.reset();
    this.input.clearEdges?.();
  }

  _transitionTo(nextState) {
    if (nextState !== GAME_STATES.PLAYING) {
      this.caliper.dragging = false;
      this.balance.dragging = false;
    }
    this.state = nextState;
    this.input.clearEdges?.();
  }

  enterLevelIntro(index) {
    if (index === 0) {
      this.totalScore = 0;
    }
    this._resetLevelState(index);
    this.dialogue.trigger("level_intro", true);
    this.collector.react("idle", 1.0);
    this._transitionTo(GAME_STATES.LEVEL_INTRO);
  }

  startLevel(index) {
    this._resetLevelState(index);
    this.dialogue.trigger("game_start", true);
    this._transitionTo(GAME_STATES.PLAYING);
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.audio?.brassClick();
      this._transitionTo(GAME_STATES.PAUSED);
      return true;
    }
    if (this.state === GAME_STATES.PAUSED) {
      this.audio?.brassClick();
      this._transitionTo(GAME_STATES.PLAYING);
      return true;
    }
    return false;
  }

  restartLevel() {
    this.audio?.brassClick();
    this.startLevel(this.levelIndex);
  }

  getActivePart() {
    return this.parts.find((p) => p.state === "inspecting") || null;
  }

  getDisplayScore() {
    if (this.state === GAME_STATES.LEVEL_COMPLETE || this.state === GAME_STATES.GAME_COMPLETE) {
      return this.totalScore;
    }
    return this.totalScore + this.sorting.score;
  }

  _spawnPart() {
    const categories = this.level.categories;
    const cat = categories[Math.floor(Math.random() * categories.length)];
    const targetWidth = cat.widths[Math.floor(Math.random() * cat.widths.length)];
    this.partCounter += 1;

    const part = new Part({
      id: this.partCounter,
      targetWidth,
      tolerance: this.level.tolerance,
      category: cat.id,
      categoryLabel: cat.label,
      color: cat.color,
      x: -80,
      y: CONFIG.INSPECTION_ZONE.Y,
      targetX: CONFIG.INSPECTION_ZONE.X,
      targetY: CONFIG.INSPECTION_ZONE.Y
    });
    this.parts.push(part);
    this.audio?.partSlide();
  }

  _isMuteButtonClicked() {
    if (!this.input.mouse.justPressed) return false;
    const mx = this.input.mouse.x;
    const my = this.input.mouse.y;
    const btn = CONFIG.UI.MUTE_BUTTON;
    return mx >= btn.X && mx <= btn.X + btn.WIDTH && my >= btn.Y && my <= btn.Y + btn.HEIGHT;
  }

  storePrevious() {
    this.caliper.storePrevious();
    this.balance.storePrevious();
    this.rhythm.storePrevious();
    for (const part of this.parts) {
      part.storePrevious();
    }
  }

  update(dt) {
    this.collector.update(dt);
    this.dialogue.update(dt);

    // Mute toggle (M key or HUD mute button)
    if (this.input.wasJustPressed("mute") || this._isMuteButtonClicked()) {
      this.audio?.toggleMute();
      this.audio?.brassClick();
      return;
    }

    // Global instant restart
    if (this.input.wasJustPressed("restart")) {
      if (this.state === GAME_STATES.GAME_COMPLETE || this.state === GAME_STATES.MENU) {
        this.audio?.brassClick();
        this.enterLevelIntro(0);
      } else {
        this.restartLevel();
      }
      return;
    }

    // Global pause toggle
    if (this.input.wasJustPressed("pause")) {
      if (this.togglePause()) return;
    }

    // Non-playing overlay states
    if (this.state !== GAME_STATES.PLAYING) {
      const clickedOrEnter = this.input.mouse.justPressed || this.input.wasJustPressed("confirm");
      if (clickedOrEnter) {
        this.audio?.brassClick();
        if (this.state === GAME_STATES.MENU) {
          this.enterLevelIntro(0);
        } else if (this.state === GAME_STATES.LEVEL_INTRO) {
          this.startLevel(this.levelIndex);
        } else if (this.state === GAME_STATES.PAUSED) {
          this._transitionTo(GAME_STATES.PLAYING);
        } else if (this.state === GAME_STATES.LEVEL_COMPLETE) {
          if (this.levelIndex + 1 < this.levels.length) {
            this.enterLevelIntro(this.levelIndex + 1);
          } else {
            this._transitionTo(GAME_STATES.GAME_COMPLETE);
          }
        } else if (this.state === GAME_STATES.GAME_OVER) {
          this.restartLevel();
        } else if (this.state === GAME_STATES.GAME_COMPLETE) {
          this.enterLevelIntro(0);
        }
      }
      return;
    }

    // Active gameplay simulation
    this.caliper.update(dt, this.input, { canDrag: !this.balance.dragging });
    if (Math.abs(this.caliper.jawGap - this._lastTickGap) >= 6) {
      this._lastTickGap = this.caliper.jawGap;
      this.audio?.jawTick();
    }

    this.sorting.update(dt);
    if (this.damageGraceTimer > 0) {
      this.damageGraceTimer = Math.max(0, this.damageGraceTimer - dt);
    }
    this.balance.update(dt, this.input, { canDrag: !this.caliper.dragging });
    if (this.balance.endStopHit && this.balance.canBreak) {
      this.effects?.addTrauma(0.18);
      this.audio?.beamCreak();
    }
    if (Math.abs(this.balance.angularVelocity) > 0.45) {
      this.audio?.beamCreak();
    }

    const prevPhase = this._lastRhythmPhase;
    const rhythmOutcome = this.rhythm.update(dt, this.input, this.balance);
    const curPhase = this.rhythm.phase;
    this._lastRhythmPhase = curPhase;

    if (curPhase < prevPhase) {
      this.audio?.pendulumTick(false);
    } else if (this.rhythm.active && prevPhase < 0.5 && curPhase >= 0.5) {
      this.audio?.pendulumTick(true);
    }

    if (rhythmOutcome.stabilized) {
      this.dialogue.trigger("stabilized");
      this.collector.react("proud", 1.3);
      this.audio?.stabilizeSuccess();
      this.effects?.spawnBurst(CONFIG.BEAM.CENTER_X, CONFIG.BEAM.CENTER_Y, "#58B368", 14, 160);
      this.effects?.addTrauma(CONFIG.FX.STABILIZE_TRAUMA);
    } else if (rhythmOutcome.hit) {
      this.collector.react("startled", 1.3);
      this.audio?.dampenerStrike();
      this.effects?.addTrauma(CONFIG.FX.DAMPENER_HIT_TRAUMA);
      this.effects?.triggerFlash("#D99B52", 0.16);
      this.effects?.spawnBurst(CONFIG.BEAM.CENTER_X, CONFIG.BEAM.CENTER_Y, "#D99B52", 16, 200);
    } else if (rhythmOutcome.mistimed) {
      if (this.damageGraceTimer <= 0) {
        this.integrity = Math.max(0, this.integrity - CONFIG.RHYTHM.MISTIME_INTEGRITY_PENALTY);
        this.damageGraceTimer = 0.25;
      }
      this.collector.react("startled", 1.3);
      this.audio?.stabilizeMistime();
      this.effects?.addTrauma(CONFIG.FX.MISTIME_TRAUMA);
      if (this.integrity <= 0) {
        this.gameOverReason = "Workshop integrity lost from mistimed dampener stabilization.";
        this.gameOverTip = "Tip: Press SPACE only when the top-right bar enters the green zone.";
        this.dialogue.trigger("game_over", true);
        this.collector.react("alarmed", 3.0);
        this.audio?.gameOver();
        this._transitionTo(GAME_STATES.GAME_OVER);
        return;
      }
    }

    if (
      this.rhythm.active &&
      this.rhythm.hazardArmed &&
      !this.rhythm.stabilized &&
      this.rhythm.phase >= 0.18 &&
      this.rhythm.phase < 0.34
    ) {
      this.dialogue.trigger("dampener_approaching");
    }

    if (this.balance.inDanger && (this.balance.canBreak || this.balance.stability < 80)) {
      this.dialogue.trigger("crystal_danger");
      this.collector.react("alarmed", 1.0);
      if (this.balance.canBreak) {
        this.audio?.crystalWarn();
      }
    }

    if (this.balance.shattered) {
      this.gameOverReason = "The fragile crystal payload shattered on the tilting beam!";
      this.gameOverTip = "Tip: Counter-tilt with A/D (or drag beam) to keep the crystal in the green center.";
      this.dialogue.trigger("game_over", true);
      this.collector.react("alarmed", 3.0);
      this.audio?.crystalShatter();
      this.audio?.gameOver();
      this.effects?.addTrauma(CONFIG.FX.SHATTER_TRAUMA);
      this.effects?.triggerHitStop(CONFIG.FX.SHATTER_HIT_STOP);
      this.effects?.triggerFlash("#7BDFF2", 0.28);
      this.effects?.spawnBurst(
        CONFIG.BEAM.CENTER_X + this.balance.crystalPos,
        CONFIG.BEAM.CENTER_Y - 24,
        "#7BDFF2",
        28,
        240
      );
      this._transitionTo(GAME_STATES.GAME_OVER);
      return;
    }

    // Spawn next part if none is entering/inspecting
    const hasCurrent = this.parts.some((p) => p.state === "entering" || p.state === "inspecting");
    if (!hasCurrent) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnPart();
        this.spawnTimer = this.level.spawnInterval;
      }
    }

    for (const part of this.parts) {
      part.update(dt);
    }
    this.parts = this.parts.filter((p) => p.state !== "done");

    const activePart = this.getActivePart();
    this.currentEvaluation = this.caliper.evaluatePart(activePart);

    // Check sorting interaction
    let chosenChute = null;
    if (this.input.mouse.justPressed && !this.caliper.dragging && !this.balance.dragging) {
      chosenChute = this.sorting.getChuteAt(this.input.mouse.x, this.input.mouse.y);
    } else if (this.input.wasJustPressed("chute_1")) {
      chosenChute = this.sorting.getChuteByIndex(0);
    } else if (this.input.wasJustPressed("chute_2")) {
      chosenChute = this.sorting.getChuteByIndex(1);
    } else if (this.input.wasJustPressed("chute_3")) {
      chosenChute = this.sorting.getChuteByIndex(2);
    }

    if (chosenChute && activePart) {
      const result = this.sorting.attemptSort(activePart, this.currentEvaluation, chosenChute);
      if (result) {
        if (result.success) {
          this.integrity = Math.min(CONFIG.INTEGRITY.MAX, this.integrity + CONFIG.INTEGRITY.CORRECT_BONUS);
          this.dialogue.trigger("correct_sort");
          this.collector.react("pleased", 1.4);
          this.audio?.sortSuccess(this.sorting.streak, this.currentEvaluation.isExact);
          this.effects?.spawnBurst(chosenChute.x, chosenChute.y, "#58B368", 14, 175);
          this.effects?.addTrauma(CONFIG.FX.SORT_TRAUMA);
          this.effects?.triggerHitStop(CONFIG.FX.SORT_HIT_STOP);

          if (this.sorting.sortedCount >= this.level.quota) {
            this.totalScore += this.sorting.score;
            this.dialogue.trigger("level_complete", true);
            this.collector.react("proud", 3.0);
            this.audio?.levelComplete();
            this.state =
              this.levelIndex + 1 < this.levels.length
                ? GAME_STATES.LEVEL_COMPLETE
                : GAME_STATES.GAME_COMPLETE;
          }
        } else {
          const penalty = !result.measurementOk
            ? CONFIG.INTEGRITY.WRONG_MEASUREMENT_PENALTY
            : CONFIG.INTEGRITY.WRONG_CHUTE_PENALTY;
          this.integrity = Math.max(0, this.integrity - penalty);
          this.dialogue.trigger("incorrect_sort");
          this.collector.react("startled", 1.5);
          this.audio?.sortFail();
          this.effects?.spawnBurst(chosenChute.x, chosenChute.y, "#D9534F", 14, 190);
          this.effects?.addTrauma(CONFIG.FX.FAIL_TRAUMA);

          if (this.integrity <= 0) {
            this.gameOverReason = `Too many sorting/measurement faults (${this.sorting.faultCount}).`;
            this.gameOverTip = "Tip: Hold Shift for fine caliper control and check the green tolerance band.";
            this.dialogue.trigger("game_over", true);
            this.collector.react("alarmed", 3.0);
            this.audio?.gameOver();
            this._transitionTo(GAME_STATES.GAME_OVER);
          }
        }
      }
    }
  }
}

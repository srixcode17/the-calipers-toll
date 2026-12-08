export class InputSystem {
  constructor(canvas, virtualWidth, virtualHeight) {
    this.canvas = canvas;
    this.virtualWidth = virtualWidth;
    this.virtualHeight = virtualHeight;

    this.held = new Set();
    this.justPressed = new Set();
    this.modifiers = { shift: false };
    this.wheelDelta = 0;

    this.mouse = {
      x: virtualWidth / 2,
      y: virtualHeight / 2,
      down: false,
      justPressed: false,
      justReleased: false
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onMouseUp = this._handleMouseUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onBlur = this._handleBlur.bind(this);
    this._onVisibilityChange = this._handleVisibilityChange.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
    document.addEventListener("visibilitychange", this._onVisibilityChange);
    canvas.addEventListener("mousemove", this._onMouseMove);
    canvas.addEventListener("mousedown", this._onMouseDown);
    canvas.addEventListener("wheel", this._onWheel, { passive: false });
    window.addEventListener("mouseup", this._onMouseUp);
  }

  _mapKey(code) {
    switch (code) {
      case "KeyW":
      case "ArrowUp":
        return "caliper_up";
      case "KeyS":
      case "ArrowDown":
        return "caliper_down";
      case "KeyA":
      case "ArrowLeft":
        return "beam_left";
      case "KeyD":
      case "ArrowRight":
        return "beam_right";
      case "Space":
        return "stabilize";
      case "KeyR":
        return "restart";
      case "Escape":
      case "KeyP":
        return "pause";
      case "Enter":
      case "NumpadEnter":
        return "confirm";
      case "Digit1":
      case "Numpad1":
        return "chute_1";
      case "Digit2":
      case "Numpad2":
        return "chute_2";
      case "Digit3":
      case "Numpad3":
        return "chute_3";
      case "KeyM":
        return "mute";
      default:
        return null;
    }
  }

  _handleKeyDown(e) {
    this.modifiers.shift = Boolean(e.shiftKey);
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const action = this._mapKey(e.code);
    if (!action) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!this.held.has(action)) {
      this.justPressed.add(action);
    }
    this.held.add(action);
  }

  _handleKeyUp(e) {
    this.modifiers.shift = Boolean(e.shiftKey);
    const action = this._mapKey(e.code);
    if (!action) return;
    this.held.delete(action);
  }

  _updateMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    const contentW = this.canvas.clientWidth || rect.width;
    const contentH = this.canvas.clientHeight || rect.height;
    if (contentW === 0 || contentH === 0) return;
    const offsetX = e.clientX - rect.left - (this.canvas.clientLeft || 0);
    const offsetY = e.clientY - rect.top - (this.canvas.clientTop || 0);
    this.mouse.x = Math.max(0, Math.min(this.virtualWidth, (offsetX / contentW) * this.virtualWidth));
    this.mouse.y = Math.max(0, Math.min(this.virtualHeight, (offsetY / contentH) * this.virtualHeight));
  }

  _handleMouseMove(e) {
    this._updateMousePos(e);
  }

  _handleMouseDown(e) {
    if (e.button !== 0) return;
    this._updateMousePos(e);
    if (!this.mouse.down) {
      this.mouse.justPressed = true;
    }
    this.mouse.down = true;
  }

  _handleMouseUp(e) {
    if (e.button !== 0) return;
    this._updateMousePos(e);
    if (this.mouse.down) {
      this.mouse.justReleased = true;
    }
    this.mouse.down = false;
  }

  _handleWheel(e) {
    e.preventDefault();
    this.wheelDelta += e.deltaY;
  }

  _handleBlur() {
    this.held.clear();
    this.justPressed.clear();
    this.modifiers.shift = false;
    this.wheelDelta = 0;
    this.mouse.down = false;
    this.mouse.justPressed = false;
    this.mouse.justReleased = false;
  }

  _handleVisibilityChange() {
    if (document.hidden) {
      this._handleBlur();
    }
  }

  isHeld(action) {
    return this.held.has(action);
  }

  wasJustPressed(action) {
    return this.justPressed.has(action);
  }

  getAxis(negAction, posAction) {
    return (this.isHeld(posAction) ? 1 : 0) - (this.isHeld(negAction) ? 1 : 0);
  }

  clearEdges() {
    this.justPressed.clear();
    this.mouse.justPressed = false;
    this.mouse.justReleased = false;
    this.wheelDelta = 0;
  }

  endTick() {
    this.clearEdges();
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    this.canvas.removeEventListener("mousemove", this._onMouseMove);
    this.canvas.removeEventListener("mousedown", this._onMouseDown);
    this.canvas.removeEventListener("wheel", this._onWheel);
    window.removeEventListener("mouseup", this._onMouseUp);
  }
}

/**
 * ============================================================================
 * STAGE 8: TIME STONE — "CHRONOS MULTI-RING ALIGNMENT"
 * Harmonic Timing & Speed Control (Doctor Strange Eye of Agamotto)
 *
 * Features:
 * - 4 concentric Eye of Agamotto clockwork rings spinning at distinct speeds/directions.
 * - Locking an outer ring dynamically alters the speed/direction of the next inner ring.
 * - Strict Failure Gate: 5 Temporal Integrity charges & 50s Chronos Window.
 * ============================================================================
 */

class TimeStoneGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;
    this.timerInterval = null;

    this.score = 0;
    this.timeLeft = 50;
    this.chargesLeft = 5;
    this.maxCharges = 5;
    this.activeRingIdx = 0;
    this.dilationActive = false;
    this.dilationUsed = false;
    this.isLockedOut = false;
    this.isCompleted = false;

    // Compatibility stubs
    this.totalLevels = 3;
    this.currentLevel = 1;
    this.currentWave = 1;
    this.stage1Data = {};
    this.stage2Data = {};
    this.stage3Data = {};

    this.rings = [];
    this.targetAngle = -Math.PI / 2; // 12 o'clock Golden Alignment Beam
    this.tolerance = 0.30; // ~17 deg window

    this.keydownHandler = null;
    this.resizeHandler = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.score = 0;
    this.timeLeft = 50;
    this.chargesLeft = this.maxCharges;
    this.activeRingIdx = 0;
    this.dilationActive = false;
    this.dilationUsed = false;
    this.isLockedOut = false;
    this.isCompleted = false;

    this.initRings();
    this.renderDOM();
    this.setupListeners();
    this.startTimer();
    this.startLoop();

    window.gameManager?.updateHeroCompanion('time', 'ready', '"STRANGE: Press SPACE or click LOCK RING when the dot hits the top line!"');
  }

  retry() {
    this.cleanUp();
    this.start(this.container, this.onComplete, this.onFail);
  }

  cleanUp() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }

  // Compatibility stub
  renderLevel(lvl) {
    this.currentLevel = Math.max(1, Math.min(lvl, this.totalLevels));
  }

  initRings() {
    this.rings = [
      { id: 0, label: 'RING 1 (OUTER)', radiusRatio: 0.88, angle: 0.8, speed: 0.025, color: '#00ff9d', locked: false },
      { id: 1, label: 'RING 2', radiusRatio: 0.68, angle: 2.4, speed: -0.030, color: '#38bdf8', locked: false },
      { id: 2, label: 'RING 3', radiusRatio: 0.49, angle: 4.1, speed: 0.034, color: '#ffd700', locked: false },
      { id: 3, label: 'RING 4 (INNER)', radiusRatio: 0.30, angle: 1.5, speed: -0.036, color: '#c084fc', locked: false }
    ];
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="time-stage-wrapper">
        <div class="time-game-top-bar">
          <div class="time-hero-badge">
            <img src="assets/images/characters/doctor_strange.png" alt="Doctor Strange" class="time-hero-thumb">
            <div>
              <div class="time-hero-name">DOCTOR STRANGE / STOP THE SPINNING RINGS</div>
              <div class="time-hero-sub" id="time-briefing-text">"Lock all 4 rings at the top yellow line! Each ring spins at a different speed!"</div>
            </div>
          </div>

          <div class="time-metrics-group">
            <div class="time-metric-box">
              <span class="time-metric-label">RINGS LOCKED</span>
              <span class="time-metric-val glow-text-emerald" id="time-rings-val">0 / 4</span>
            </div>
            <div class="time-metric-box">
              <span class="time-metric-label">TRIES LEFT</span>
              <span class="time-metric-val glow-text-gold" id="time-charges-val">⚡⚡⚡⚡⚡</span>
            </div>
            <div class="time-metric-box">
              <span class="time-metric-label">TIME LEFT</span>
              <span class="time-metric-val glow-text-cyan" id="time-window-val">50s</span>
            </div>
            <div class="time-metric-box">
              <span class="time-metric-label">SCORE</span>
              <span class="time-metric-val glow-text-gold" id="time-score-val">+0</span>
            </div>
            <button id="btn-time-hint" class="hud-btn-hint" title="Slow all rings down for 3.5 seconds">
              ⏳ SLOW MOTION
            </button>
          </div>
        </div>

        <div class="time-canvas-container" id="time-canvas-container" style="flex:1; position:relative; display:flex; align-items:center; justify-content:center; min-height:0;">
          <canvas id="time-chronos-canvas"></canvas>

          <div class="chronos-controls-overlay">
            <div class="chronos-active-info" id="chronos-active-info">NOW: RING 1 (CW)</div>
            <button class="btn-cosmic btn-emerald" id="btn-lock-chronos-ring" style="padding: 10px 28px; font-size: 1.05rem;">
              ⏱ LOCK RING [SPACE]
            </button>
          </div>
        </div>
      </div>
    `;

    this.canvas = document.getElementById('time-chronos-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = 'RINGS 0 / 4';
  }

  resizeCanvas() {
    const box = document.getElementById('time-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.65) || 460;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    document.getElementById('btn-lock-chronos-ring')?.addEventListener('click', () => this.handleLockAttempt());
    document.getElementById('btn-time-hint')?.addEventListener('click', () => this.triggerTimeDilation());

    this.keydownHandler = (e) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        this.handleLockAttempt();
      }
    };
    window.addEventListener('keydown', this.keydownHandler);
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (this.isCompleted || this.isLockedOut) return;

      this.timeLeft--;
      const el = document.getElementById('time-window-val');
      if (el) {
        el.textContent = `${this.timeLeft}s`;
        el.style.color = this.timeLeft <= 12 ? '#ff3b5c' : '#38bdf8';
      }

      if (this.timeLeft <= 0) {
        this.isLockedOut = true;
        this.cleanUp();
        if (this.onFail) this.onFail('Time ran out! Try locking the rings faster.');
      }
    }, 1000);
  }

  triggerTimeDilation() {
    if (this.dilationUsed || this.isCompleted || this.isLockedOut) return;
    this.dilationUsed = true;
    this.dilationActive = true;
    const btn = document.getElementById('btn-time-hint');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ ACTIVE';
    }
    if (window.soundEngine?.playTimeFreeze) window.soundEngine.playTimeFreeze();
    window.gameManager?.showFloatingText('⏳ SLOW MOTION ON (3.5s)!', window.innerWidth / 2, window.innerHeight / 2, '#00ff9d');

    setTimeout(() => {
      this.dilationActive = false;
      if (btn) btn.textContent = '⏳ USED';
    }, 3500);
  }

  normalizeAngleDiff(a, b) {
    let diff = (a - b) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff);
  }

  handleLockAttempt() {
    if (this.isCompleted || this.isLockedOut) return;
    const ring = this.rings[this.activeRingIdx];
    if (!ring) return true;

    const diff = this.normalizeAngleDiff(ring.angle, this.targetAngle);
    if (diff <= this.tolerance) {
      ring.locked = true;
      ring.angle = this.targetAngle;
      const pts = 400 + Math.round((1 - diff / this.tolerance) * 200);
      this.score += pts;

      if (window.soundEngine?.playTimeSync) window.soundEngine.playTimeSync();
      window.gameManager?.showFloatingText(`✓ ${ring.label} LOCKED! +${pts}`, window.innerWidth / 2, window.innerHeight / 2 - 40, ring.color);

      this.activeRingIdx++;

      // Locking ring dynamically shifts the speed & direction of the next inner ring!
      if (this.activeRingIdx < this.rings.length) {
        const nextRing = this.rings[this.activeRingIdx];
        nextRing.speed = -nextRing.speed * 1.28;
        window.gameManager?.triggerHeroReaction('combo', `"Nice! Now lock ${nextRing.label}!"`);
      }

      this.updateHUD();

      if (this.activeRingIdx >= this.rings.length) {
        this.onAllRingsLocked();
      }
      return true;
    } else {
      this.chargesLeft--;
      if (window.soundEngine?.playTimeReverse) window.soundEngine.playTimeReverse();
      window.gameManager?.shakeScreen(280, 'medium');
      window.gameManager?.triggerHitStopFlash('rgba(255, 59, 92, 0.35)');
      window.gameManager?.showFloatingText('MISSED! (-1 TRY)', window.innerWidth / 2, window.innerHeight / 2, '#ff3b5c');
      this.updateHUD();

      if (this.chargesLeft <= 0) {
        this.isLockedOut = true;
        this.cleanUp();
        if (this.onFail) this.onFail('Out of tries! Watch the top yellow line and try again.');
      }
      return false;
    }
  }

  onAllRingsLocked() {
    this.isCompleted = true;
    this.cleanUp();
    const timeBonus = this.timeLeft * 15;
    this.score += 500 + timeBonus;
    this.updateHUD();

    if (window.soundEngine?.playSnapSound) window.soundEngine.playSnapSound();
    window.gameManager?.showFloatingText(`★ ALL 4 RINGS LOCKED! +${500 + timeBonus} ★`, window.innerWidth / 2, window.innerHeight / 2, '#00ff9d');

    setTimeout(() => {
      if (this.onComplete) this.onComplete(this.score);
    }, 1150);
  }

  updateHUD() {
    const ringsEl = document.getElementById('time-rings-val');
    const chargesEl = document.getElementById('time-charges-val');
    const scoreEl = document.getElementById('time-score-val');
    const infoEl = document.getElementById('chronos-active-info');
    const ind = document.getElementById('game-stage-indicator');

    if (ringsEl) ringsEl.textContent = `${this.activeRingIdx} / 4`;
    if (chargesEl) chargesEl.textContent = '⚡'.repeat(Math.max(0, this.chargesLeft)) + '✖'.repeat(Math.max(0, this.maxCharges - this.chargesLeft));
    if (scoreEl) scoreEl.textContent = `+${this.score}`;
    if (ind) ind.textContent = `RINGS ${this.activeRingIdx} / 4`;

    if (infoEl && this.activeRingIdx < this.rings.length) {
      const r = this.rings[this.activeRingIdx];
      const mult = (Math.abs(r.speed) / 0.025).toFixed(2);
      infoEl.textContent = `NOW: ${r.label} (${r.speed > 0 ? '↻ CW' : '↺ CCW'} ${mult}x)`;
      infoEl.style.color = r.color;
    }

    window.gameManager?.updateTelemetry({ accuracy: Math.round((this.chargesLeft / this.maxCharges) * 100) });
  }

  startLoop() {
    const loop = () => {
      this.update();
      this.render();
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  update() {
    const modal = document.getElementById('modal-hero-briefing');
    if (modal && !modal.classList.contains('hidden')) return;

    const factor = this.dilationActive ? 0.45 : 1.0;
    for (const r of this.rings) {
      if (!r.locked) {
        r.angle = (r.angle + r.speed * factor) % (Math.PI * 2);
      }
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 - 14;
    const maxR = Math.min(w * 0.42, h * 0.42, 185);

    // 12 o'clock Golden Alignment Beam
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - maxR - 22);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    // Tolerance target zone wedge at 12 o'clock
    ctx.fillStyle = 'rgba(0, 255, 157, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR + 12, this.targetAngle - this.tolerance, this.targetAngle + this.tolerance);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Draw 4 Clockwork Rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const rad = maxR * r.radiusRatio;
      const isActive = i === this.activeRingIdx;

      ctx.save();
      ctx.strokeStyle = r.locked ? '#10b981' : (isActive ? r.color : 'rgba(148, 163, 184, 0.35)');
      ctx.lineWidth = isActive ? 6 : 3.5;
      if (isActive) {
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      // Clockwork Rune Notch on the ring
      const nx = cx + Math.cos(r.angle) * rad;
      const ny = cy + Math.sin(r.angle) * rad;
      ctx.fillStyle = r.locked ? '#10b981' : r.color;
      ctx.beginPath();
      ctx.arc(nx, ny, isActive ? 12 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Center Eye of Agamotto Gem
    ctx.save();
    ctx.fillStyle = '#00ff9d';
    ctx.shadowColor = '#00ff9d';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

window.timeStoneGame = new TimeStoneGame();

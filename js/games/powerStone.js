/**
 * ============================================================================
 * STAGE 6: POWER STONE — "ORBITAL CORE STABILIZER"
 * Priority Target & Chain-Reaction Strategy (Thor Stormbreaker Arena)
 *
 * Features:
 * - Purple energy cores linked by plasma tethers must be struck in strict
 *   ascending order (1 -> 2 -> 3 -> 4...) to trigger chain-lightning discharges.
 * - Moving red antimatter mines patrol the arena; hitting a mine or striking
 *   out of order damages Shield Integrity.
 * - Strict Failure Gate: Depleting Shield Integrity or Surge Timer calls onFail.
 * ============================================================================
 */

class PowerStoneGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;

    this.score = 0;
    this.timeLeft = 40;
    this.timerInterval = null;
    this.combo = 1;
    this.maxCombo = 5;
    this.integrity = 3;
    this.maxIntegrity = 3;

    this.currentWave = 1;
    this.totalWaves = 3;
    this.nextExpectedOrder = 1;
    this.isLockedOut = false;
    this.isTransitioning = false;

    this.chainNodes = [];
    this.mines = [];
    this.targets = []; // Compatibility alias
    this.lightningArcs = [];
    this.particles = [];
    this.shakeFrames = 0;

    this.currentPhase = 1;
    this.bossCore = { active: false, hp: 8, maxHp: 8, x: 0, y: 0, radius: 60, pulse: 0 };

    this.resizeHandler = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.score = 0;
    this.timeLeft = 40;
    this.combo = 1;
    this.integrity = this.maxIntegrity;
    this.currentWave = 1;
    this.isLockedOut = false;
    this.isTransitioning = false;
    this.lightningArcs = [];
    this.particles = [];
    this.bossCore.active = false;

    this.renderDOM();
    this.setupListeners();
    this.spawnWave(1);
    this.startTimers();
    this.startLoop();

    window.gameManager?.updateHeroCompanion('power', 'ready', '"THOR: Click the glowing circles in order 1 → 2 → 3 → 4!"');
  }

  retry() {
    this.cleanUp();
    this.start(this.container, this.onComplete, this.onFail);
  }

  cleanUp() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }

  // Compatibility helpers
  spawnRandomTarget() {
    this.targets.push({ x: 200, y: 200, radius: 28, life: 1 });
  }
  triggerBossClimax() {
    this.currentPhase = 3;
    this.bossCore.active = true;
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="power-stage-wrapper">
        <div class="power-game-top-bar">
          <div class="power-hero-badge">
            <img src="assets/images/characters/thor.png" alt="Thor" class="power-hero-thumb">
            <div>
              <div class="power-hero-name">THOR / HIT CORES IN ORDER</div>
              <div class="power-hero-sub" id="power-briefing-text">"Click the purple circles in order (1 → 2 → 3 → 4)! Stay away from red bombs!"</div>
            </div>
          </div>

          <div class="power-metrics-group">
            <div class="power-metric-box">
              <span class="power-metric-label">WAVE</span>
              <span class="power-metric-val glow-text-cyan" id="power-wave-val">1 / 3</span>
            </div>
            <div class="power-metric-box">
              <span class="power-metric-label">HEARTS</span>
              <span class="power-metric-val glow-text-rose" id="power-integrity-val">❤️❤️❤️</span>
            </div>
            <div class="power-metric-box">
              <span class="power-metric-label">TIME LEFT</span>
              <span class="power-metric-val glow-text-purple" id="power-timer-val">40s</span>
            </div>
            <div class="power-metric-box">
              <span class="power-metric-label">STREAK</span>
              <span class="power-combo-pill" id="power-combo-val">1x</span>
            </div>
            <div class="power-metric-box">
              <span class="power-metric-label">SCORE</span>
              <span class="power-metric-val glow-text-gold" id="power-score-val">+0</span>
            </div>
            <button id="btn-power-hint" class="hud-btn-hint" title="Slow down all red bombs">
              ⚡ SLOW BOMBS
            </button>
          </div>
        </div>

        <div class="power-canvas-container" id="power-canvas-container">
          <canvas id="power-nav-canvas"></canvas>
        </div>

        <div class="power-controls-footer">
          <span>⚡ HOW TO PLAY:</span> Click the glowing circles in number order <strong id="power-next-badge">NEXT: #1</strong> • Do NOT click the moving <strong>Red Bombs</strong>!
        </div>
      </div>
    `;

    this.canvas = document.getElementById('power-nav-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();
  }

  resizeCanvas() {
    const box = document.getElementById('power-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.62) || 460;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    if (this.canvas) {
      const onAction = (e) => {
        if (this.isLockedOut || this.isTransitioning) return;
        const rect = this.canvas.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        this.handleArenaClick(cx - rect.left, cy - rect.top);
        e.preventDefault();
      };
      this.canvas.addEventListener('mousedown', onAction);
      this.canvas.addEventListener('touchstart', onAction, { passive: false });
    }

    document.getElementById('btn-power-hint')?.addEventListener('click', () => this.triggerThorSurge());
  }

  spawnWave(waveNum) {
    this.currentWave = waveNum;
    this.nextExpectedOrder = 1;
    const nodeCount = waveNum === 1 ? 4 : waveNum === 2 ? 5 : 6;
    const mineCount = waveNum === 1 ? 2 : waveNum === 2 ? 3 : 4;

    const w = this.canvas ? this.canvas.width : 840;
    const h = this.canvas ? this.canvas.height : 420;
    const padX = 95;
    const padY = 65;

    this.chainNodes = [];
    for (let i = 0; i < nodeCount; i++) {
      let placed = false;
      let nx = w / 2;
      let ny = h / 2;
      for (let attempt = 0; attempt < 40 && !placed; attempt++) {
        nx = padX + Math.random() * Math.max(120, w - padX * 2);
        ny = padY + Math.random() * Math.max(100, h - padY * 2);
        if (this.chainNodes.every(n => Math.hypot(n.x - nx, n.y - ny) > 95)) {
          placed = true;
        }
      }
      this.chainNodes.push({
        order: i + 1,
        x: nx,
        y: ny,
        radius: 30,
        cleared: false,
        pulse: Math.random() * Math.PI * 2
      });
    }

    this.mines = [];
    for (let m = 0; m < mineCount; m++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + waveNum * 0.55;
      this.mines.push({
        x: padX + Math.random() * Math.max(120, w - padX * 2),
        y: padY + Math.random() * Math.max(100, h - padY * 2),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 24,
        pulse: Math.random() * Math.PI * 2
      });
    }

    this.targets = this.chainNodes;
    this.updateHUD();
  }

  triggerThorSurge() {
    if (this.isLockedOut || this.isTransitioning) return;
    if (window.soundEngine?.playThunder) window.soundEngine.playThunder();
    window.gameManager?.shakeScreen(350, 'medium');

    // Temporarily stun/slow mines for 3s
    this.mines.forEach(m => {
      this.createLightningStrike(m.x, m.y);
      m.vx *= 0.35;
      m.vy *= 0.35;
    });
    window.gameManager?.showFloatingText('⚡ BOMBS SLOWED DOWN!', window.innerWidth / 2, window.innerHeight / 2, '#c048ff');
  }

  startTimers() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (this.isLockedOut || this.isTransitioning) return;

      this.timeLeft--;
      const timerEl = document.getElementById('power-timer-val');
      if (timerEl) timerEl.textContent = `${this.timeLeft}s`;

      if (this.timeLeft <= 0) {
        this.triggerFailure('Time ran out! Try clicking the circles faster.');
      }
    }, 1000);
  }

  handleArenaClick(clickX, clickY) {
    this.createLightningStrike(clickX, clickY);

    // 1. Check Antimatter Mines first
    for (const m of this.mines) {
      if (Math.hypot(clickX - m.x, clickY - m.y) <= m.radius + 10) {
        this.onDamage('You hit a Red Bomb!');
        return;
      }
    }

    // 2. Check Chain Nodes
    for (const node of this.chainNodes) {
      if (node.cleared) continue;
      if (Math.hypot(clickX - node.x, clickY - node.y) <= node.radius + 14) {
        if (node.order === this.nextExpectedOrder) {
          node.cleared = true;
          this.combo = Math.min(this.maxCombo, this.combo + 1);
          const pts = 180 * this.combo;
          this.score += pts;
          this.nextExpectedOrder++;

          // Chain-lightning arc from previous node!
          const prev = this.chainNodes.find(n => n.order === node.order - 1);
          if (prev) {
            this.lightningArcs.push({
              segments: [{ x1: prev.x, y1: prev.y, x2: node.x, y2: node.y }],
              alpha: 1.0,
              color: '#00e5ff'
            });
          }

          if (window.soundEngine?.playOrbPop) window.soundEngine.playOrbPop(this.combo);
          window.gameManager?.showFloatingText(`⚡ #${node.order} HIT! +${pts}`, clickX, clickY - 25, '#c084fc');
          this.updateHUD();

          if (this.chainNodes.every(n => n.cleared)) {
            this.onWaveCleared();
          }
          return;
        } else {
          this.onDamage(`Wrong order! Click #${this.nextExpectedOrder} next, not #${node.order}!`);
          return;
        }
      }
    }
  }

  onDamage(reason) {
    this.integrity--;
    this.combo = 1;
    this.shakeFrames = 14;
    if (window.soundEngine?.playMineExplosion) window.soundEngine.playMineExplosion();
    window.gameManager?.shakeScreen(300, 'medium');
    window.gameManager?.triggerHitStopFlash('rgba(255, 59, 92, 0.35)');
    window.gameManager?.triggerHeroReaction('hurt', `"THOR: ${reason}"`);
    this.updateHUD();

    if (this.integrity <= 0) {
      this.triggerFailure('You ran out of hearts! Watch out for red bombs.');
    }
  }

  onWaveCleared() {
    this.isTransitioning = true;
    this.score += 450;
    this.timeLeft += 8;
    this.updateHUD();

    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.triggerHeroReaction('combo', '"THOR: Wave cleared! +8 seconds added!"');

    if (this.currentWave < this.totalWaves) {
      setTimeout(() => {
        this.isTransitioning = false;
        this.spawnWave(this.currentWave + 1);
      }, 850);
    } else {
      setTimeout(() => {
        this.cleanUp();
        if (this.onComplete) this.onComplete(this.score);
      }, 950);
    }
  }

  triggerFailure(reason) {
    if (this.isLockedOut) return;
    this.isLockedOut = true;
    this.cleanUp();
    if (this.onFail) this.onFail(reason);
  }

  createLightningStrike(targetX, targetY) {
    if (!this.canvas) return;
    const startX = targetX + (Math.random() - 0.5) * 80;
    const segments = [];
    let curX = startX;
    let curY = 0;
    for (let i = 1; i <= 6; i++) {
      const nextX = startX + (targetX - startX) * (i / 6) + (Math.random() - 0.5) * 32;
      const nextY = (targetY * i) / 6;
      segments.push({ x1: curX, y1: curY, x2: nextX, y2: nextY });
      curX = nextX;
      curY = nextY;
    }
    this.lightningArcs.push({ segments, alpha: 1.0, color: '#c084fc' });

    for (let j = 0; j < 10; j++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 5 + 2;
      this.particles.push({ x: targetX, y: targetY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.0, color: '#e9d5ff' });
    }
    if (window.soundEngine?.playThunder) window.soundEngine.playThunder();
  }

  updateHUD() {
    const waveEl = document.getElementById('power-wave-val');
    const intEl = document.getElementById('power-integrity-val');
    const timerEl = document.getElementById('power-timer-val');
    const comboEl = document.getElementById('power-combo-val');
    const scoreEl = document.getElementById('power-score-val');
    const nextEl = document.getElementById('power-next-badge');
    const ind = document.getElementById('game-stage-indicator');

    if (waveEl) waveEl.textContent = `${this.currentWave} / ${this.totalWaves}`;
    if (intEl) intEl.textContent = '❤️'.repeat(Math.max(0, this.integrity)) + '🖤'.repeat(Math.max(0, this.maxIntegrity - this.integrity));
    if (timerEl) timerEl.textContent = `${this.timeLeft}s`;
    if (comboEl) comboEl.textContent = `${this.combo}x`;
    if (scoreEl) scoreEl.textContent = `+${this.score}`;
    if (nextEl) nextEl.textContent = `NEXT: #${this.nextExpectedOrder}`;
    if (ind) ind.textContent = `WAVE ${this.currentWave} / ${this.totalWaves}`;

    window.gameManager?.updateTelemetry({ combo: this.combo, accuracy: Math.round((this.integrity / this.maxIntegrity) * 100) });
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
    if (this.shakeFrames > 0) this.shakeFrames--;
    const w = this.canvas ? this.canvas.width : 840;
    const h = this.canvas ? this.canvas.height : 420;
    const pad = 45;

    for (const n of this.chainNodes) n.pulse += 0.08;
    for (const m of this.mines) {
      m.x += m.vx;
      m.y += m.vy;
      if (m.x < pad || m.x > w - pad) m.vx *= -1;
      if (m.y < pad || m.y > h - pad) m.vy *= -1;
      m.pulse += 0.1;
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].alpha -= 0.1;
      if (this.lightningArcs[i].alpha <= 0) this.lightningArcs.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();
    if (this.shakeFrames > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);

    // 1. Plasma Tethers connecting 1 -> 2 -> 3 -> 4...
    for (let i = 0; i < this.chainNodes.length - 1; i++) {
      const a = this.chainNodes[i];
      const b = this.chainNodes[i + 1];
      ctx.save();
      ctx.strokeStyle = a.cleared ? '#00e5ff' : 'rgba(192, 72, 255, 0.5)';
      ctx.lineWidth = a.cleared ? 4 : 2.5;
      if (!a.cleared) ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Chain Cores
    for (const n of this.chainNodes) {
      if (n.cleared) continue;
      const isNext = n.order === this.nextExpectedOrder;
      const r = n.radius + (isNext ? Math.sin(n.pulse * 2) * 4 : 0);

      ctx.save();
      if (isNext) {
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      const grad = ctx.createRadialGradient(n.x, n.y, 4, n.x, n.y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, isNext ? '#fde047' : '#c084fc');
      grad.addColorStop(0.85, isNext ? '#d97706' : '#7e22ce');
      grad.addColorStop(1, '#3b0764');
      ctx.fillStyle = grad;
      ctx.shadowColor = isNext ? '#ffd700' : '#c048ff';
      ctx.shadowBlur = isNext ? 26 : 16;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 20px var(--font-display)';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n.order), n.x, n.y);
      ctx.restore();
    }

    // 3. Moving Antimatter Mines
    for (const m of this.mines) {
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#ff3b5c';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fecdd3';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💣', m.x, m.y);
      ctx.restore();
    }

    // 4. Lightning Arcs
    for (const arc of this.lightningArcs) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 16;
      ctx.globalAlpha = Math.max(0, arc.alpha);
      ctx.beginPath();
      for (const s of arc.segments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

window.powerStoneGame = new PowerStoneGame();

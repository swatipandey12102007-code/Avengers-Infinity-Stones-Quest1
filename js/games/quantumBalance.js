/**
 * ============================================================================
 * STAGE 10: QUANTUM DEFENSE — "PROTECT THE TESSERACT"
 * Arcade Catch & Blaster (Iron Man / Tony Stark)
 *
 * Updated:
 * - 5 Shield Hearts (maxHearts = 5)
 * - Pause-aware via window.gameManager?.isPaused
 * ============================================================================
 */

class QuantumBalanceGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;
    this.spawnTimer = null;

    this.energyCaught = 0;
    this.energyTarget = 8;
    this.hearts = 5;
    this.maxHearts = 5;
    this.blastsLeft = 3;
    this.score = 0;
    this.isLockedOut = false;
    this.isCompleted = false;

    this.player = { x: 450, width: 108, height: 22, speed: 10 };
    this.keys = { left: false, right: false };
    this.lasers = [];
    this.items = [];
    this.particles = [];
    this.fireCooldown = 0;

    this.keydownHandler = null;
    this.keyupHandler = null;
    this.resizeHandler = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;

    this.energyCaught = 0;
    this.hearts = this.maxHearts;
    this.blastsLeft = 3;
    this.score = 0;
    this.isLockedOut = false;
    this.isCompleted = false;
    this.lasers = [];
    this.items = [];
    this.particles = [];
    this.keys = { left: false, right: false };

    this.renderDOM();
    this.setupListeners();
    this.player.x = (this.canvas ? this.canvas.width : 900) / 2;

    this.spawnInitialWave();
    this.startSpawning();
    this.startLoop();

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = `ENERGY 0 / ${this.energyTarget}`;

    window.gameManager?.updateHeroCompanion(
      'quantum',
      'ready',
      `"IRON MAN: Catch ${this.energyTarget} Blue Energy Cells and shoot Red Drones with Click or Space!"`
    );
    this.updateHUD();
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
    if (this.spawnTimer) {
      clearInterval(this.spawnTimer);
      this.spawnTimer = null;
    }
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.keyupHandler) {
      window.removeEventListener('keyup', this.keyupHandler);
      this.keyupHandler = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="quantum-stage-wrapper">
        <div class="space-game-top-bar" style="border-bottom-color: rgba(34, 211, 238, 0.45);">
          <div class="space-hero-badge">
            <img src="assets/images/characters/ironman.png" alt="Iron Man" class="space-hero-thumb" style="border-color:#22d3ee;">
            <div>
              <div class="space-hero-name">IRON MAN / PROTECT THE TESSERACT</div>
              <div class="space-hero-sub" id="quantum-briefing-text">"Catch ${this.energyTarget} Blue Energy Cells! Shoot Red Drones before they reach the bottom!"</div>
            </div>
          </div>

          <div class="space-metrics-group">
            <div class="space-metric-box">
              <span class="space-metric-label">ENERGY</span>
              <span class="space-metric-val glow-text-cyan" id="quantum-energy-val">0 / ${this.energyTarget}</span>
            </div>
            <div class="space-metric-box">
              <span class="space-metric-label">SHIELD</span>
              <span class="space-metric-val glow-text-rose" id="quantum-hearts-val" style="font-size:1.05rem;">❤️❤️❤️❤️❤️</span>
            </div>
            <div class="space-metric-box">
              <span class="space-metric-label">SCORE</span>
              <span class="space-metric-val glow-text-gold" id="quantum-score-val">+0</span>
            </div>
            <button id="btn-quantum-blast" class="hud-btn-hint" title="Destroy all red drones on screen">
              💥 MEGA BLAST (${this.blastsLeft})
            </button>
          </div>
        </div>

        <div class="soul-canvas-container" id="quantum-canvas-container">
          <canvas id="quantum-defense-canvas"></canvas>
        </div>

        <div class="soul-controls-footer">
          <span>🚀 HOW TO PLAY:</span> Move with <strong>Mouse</strong> or <strong>Arrow Keys</strong> • <strong>Catch Blue ⚡</strong> • <strong>Click or Space</strong> to shoot Red Drones!
        </div>
      </div>
    `;

    this.canvas = document.getElementById('quantum-defense-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();
  }

  resizeCanvas() {
    const box = document.getElementById('quantum-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.62) || 460;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
    this.player.x = Math.max(60, Math.min(this.canvas.width - 60, this.player.x));
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    this.keydownHandler = (e) => {
      if (window.gameManager?.isPaused || this.isLockedOut || this.isCompleted) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = true;
      } else if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.fireLaser();
      }
    };

    this.keyupHandler = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
    };

    window.addEventListener('keydown', this.keydownHandler);
    window.addEventListener('keyup', this.keyupHandler);

    if (this.canvas) {
      this.canvas.addEventListener('mousemove', (e) => {
        if (window.gameManager?.isPaused || this.isLockedOut || this.isCompleted) return;
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        this.player.x = Math.max(60, Math.min(this.canvas.width - 60, mx));
      });

      this.canvas.addEventListener('mousedown', () => {
        if (!window.gameManager?.isPaused && !this.isLockedOut && !this.isCompleted) this.fireLaser();
      });

      this.canvas.addEventListener('touchmove', (e) => {
        if (!e.touches[0] || window.gameManager?.isPaused || this.isLockedOut || this.isCompleted) return;
        const rect = this.canvas.getBoundingClientRect();
        this.player.x = Math.max(60, Math.min(this.canvas.width - 60, e.touches[0].clientX - rect.left));
        e.preventDefault();
      }, { passive: false });

      this.canvas.addEventListener('touchstart', (e) => {
        if (!window.gameManager?.isPaused && !this.isLockedOut && !this.isCompleted) this.fireLaser();
        e.preventDefault();
      }, { passive: false });
    }

    document.getElementById('btn-quantum-blast')?.addEventListener('click', () => this.triggerMegaBlast());
  }

  spawnInitialWave() {
    this.spawnItem('energy');
    this.spawnItem('drone');
  }

  startSpawning() {
    if (this.spawnTimer) clearInterval(this.spawnTimer);
    this.spawnTimer = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (window.gameManager?.isPaused || this.isLockedOut || this.isCompleted) return;

      const type = Math.random() < 0.65 ? 'energy' : 'drone';
      if (this.items.length < 5) {
        this.spawnItem(type);
      }
    }, 1050);
  }

  spawnItem(type) {
    const w = this.canvas ? this.canvas.width : 900;
    const x = 60 + Math.random() * (w - 120);
    const speedBoost = 1 + (this.energyCaught / this.energyTarget) * 0.18;
    this.items.push({
      type,
      x,
      y: -20,
      vx: (Math.random() - 0.5) * 0.65,
      vy: (type === 'energy' ? 2.1 : 1.75) * speedBoost + Math.random() * 0.45,
      r: type === 'energy' ? 20 : 20,
      pulse: Math.random() * Math.PI * 2
    });
  }

  fireLaser() {
    if (window.gameManager?.isPaused || this.fireCooldown > 0 || !this.canvas) return;
    this.fireCooldown = 6;
    const py = this.canvas.height - 46;
    this.lasers.push({ x: this.player.x, y: py - 14, vy: -14 });
    if (window.soundEngine?.playLaser) window.soundEngine.playLaser();
  }

  triggerMegaBlast() {
    if (window.gameManager?.isPaused || this.blastsLeft <= 0 || this.isLockedOut || this.isCompleted) return;
    this.blastsLeft--;
    const btn = document.getElementById('btn-quantum-blast');
    if (btn) {
      btn.textContent = `💥 MEGA BLAST (${this.blastsLeft})`;
      if (this.blastsLeft <= 0) btn.disabled = true;
    }

    let destroyed = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      if (this.items[i].type === 'drone') {
        this.createBurst(this.items[i].x, this.items[i].y, '#ff3b5c', 14);
        this.items.splice(i, 1);
        destroyed++;
      }
    }
    this.score += destroyed * 100;
    if (window.soundEngine?.playSupercharge) window.soundEngine.playSupercharge();
    window.gameManager?.shakeScreen(280, 'medium');
    window.gameManager?.showFloatingText(`💥 MEGA BLAST CLEARED ${destroyed} DRONES!`, window.innerWidth / 2, window.innerHeight / 2, '#22d3ee');
    this.updateHUD();
  }

  createBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 4;
      this.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.0, color });
    }
  }

  updateHUD() {
    const eEl = document.getElementById('quantum-energy-val');
    const hEl = document.getElementById('quantum-hearts-val');
    const sEl = document.getElementById('quantum-score-val');
    const ind = document.getElementById('game-stage-indicator');

    if (eEl) eEl.textContent = `${this.energyCaught} / ${this.energyTarget}`;
    if (hEl) hEl.textContent = '❤️'.repeat(Math.max(0, this.hearts)) + '🖤'.repeat(Math.max(0, this.maxHearts - this.hearts));
    if (sEl) sEl.textContent = `+${this.score}`;
    if (ind) ind.textContent = `ENERGY ${this.energyCaught} / ${this.energyTarget}`;

    window.gameManager?.updateTelemetry({ accuracy: Math.round((this.hearts / this.maxHearts) * 100) });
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
    if (window.gameManager?.isPaused) return;
    const modal = document.getElementById('modal-hero-briefing');
    if (modal && !modal.classList.contains('hidden')) return;
    if (!this.canvas || this.isLockedOut || this.isCompleted) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const py = h - 42;

    if (this.fireCooldown > 0) this.fireCooldown--;
    if (this.keys.left) this.player.x = Math.max(60, this.player.x - this.player.speed);
    if (this.keys.right) this.player.x = Math.min(w - 60, this.player.x + this.player.speed);

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.y += l.vy;
      if (l.y < -20) {
        this.lasers.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = this.items.length - 1; j >= 0; j--) {
        const it = this.items[j];
        if (it.type === 'drone' && Math.hypot(l.x - it.x, l.y - it.y) <= it.r + 14) {
          this.createBurst(it.x, it.y, '#ff3b5c', 16);
          this.items.splice(j, 1);
          this.score += 100;
          if (window.soundEngine?.playSnapSound) window.soundEngine.playSnapSound();
          this.updateHUD();
          hit = true;
          break;
        }
      }
      if (hit) this.lasers.splice(i, 1);
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.x += it.vx;
      it.y += it.vy;
      it.pulse += 0.1;

      if (it.x < 35 || it.x > w - 35) it.vx *= -1;

      if (Math.abs(it.x - this.player.x) <= this.player.width / 2 + it.r && Math.abs(it.y - py) <= 22 + it.r) {
        this.items.splice(i, 1);
        if (it.type === 'energy') {
          this.energyCaught++;
          this.score += 150;
          this.createBurst(it.x, it.y, '#00e5ff', 14);
          if (window.soundEngine?.playCollectCell) window.soundEngine.playCollectCell();
          this.updateHUD();
          if (this.energyCaught >= this.energyTarget) {
            this.onVictory();
            return;
          }
        } else {
          this.damageShield('A Red Drone hit Iron Man!');
        }
        continue;
      }

      if (it.y >= h - 14) {
        this.items.splice(i, 1);
        if (it.type === 'drone') {
          this.damageShield('A Red Drone broke through the bottom shield!');
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.045;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  damageShield(msg) {
    if (this.isLockedOut || this.isCompleted) return;
    this.hearts--;
    if (window.soundEngine?.playError) window.soundEngine.playError();
    window.gameManager?.shakeScreen(260, 'medium');
    window.gameManager?.triggerHitStopFlash('rgba(255, 59, 92, 0.35)');
    window.gameManager?.triggerHeroReaction('hurt', `"JARVIS: ${msg}"`);
    this.updateHUD();

    if (this.hearts <= 0) {
      this.isLockedOut = true;
      this.cleanUp();
      if (this.onFail) this.onFail('Your shield ran out of hearts! Try again.');
    }
  }

  onVictory() {
    this.isCompleted = true;
    this.cleanUp();
    const heartBonus = this.hearts * 100;
    this.score += 600 + heartBonus;
    this.updateHUD();

    if (window.soundEngine?.playSupercharge) window.soundEngine.playSupercharge();
    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.showFloatingText(`★ TESSERACT CHARGED! +${this.score} ★`, window.innerWidth / 2, window.innerHeight / 2, '#00ff9d');

    setTimeout(() => {
      if (this.onComplete) this.onComplete(this.score);
    }, 1150);
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const py = h - 42;

    ctx.save();
    ctx.strokeStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, h - 14);
    ctx.lineTo(w - 20, h - 14);
    ctx.stroke();
    ctx.restore();

    for (const l of this.lasers) {
      ctx.save();
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 14;
      ctx.fillRect(l.x - 3.5, l.y - 12, 7, 24);
      ctx.restore();
    }

    for (const it of this.items) {
      ctx.save();
      if (it.type === 'energy') {
        ctx.fillStyle = '#00e5ff';
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', it.x, it.y + 1);
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(it.x, it.y - it.r);
        ctx.lineTo(it.x + it.r, it.y);
        ctx.lineTo(it.x, it.y + it.r);
        ctx.lineTo(it.x - it.r, it.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '15px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👾', it.x, it.y + 1);
      }
      ctx.restore();
    }

    ctx.save();
    const grad = ctx.createLinearGradient(this.player.x - this.player.width / 2, py, this.player.x + this.player.width / 2, py);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect(this.player.x - this.player.width / 2, py - this.player.height / 2, this.player.width, this.player.height, 11);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(this.player.x, py - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

window.quantumBalanceGame = new QuantumBalanceGame();

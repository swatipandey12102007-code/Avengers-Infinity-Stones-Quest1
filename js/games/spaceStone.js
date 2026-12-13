/**
 * ============================================================================
 * STAGE 1: SPACE STONE — "QUANTUM WORMHOLE NAVIGATOR"
 * Pathfinding & Thruster Fuel Optimization (Iron Man / JARVIS HUD)
 *
 * Features:
 * - Both Level 1 and Level 2 use the exact same 7x5 grid and block size.
 * - Bright golden beam, expanding halo, sparks & "ROCKET HERE!" tag when
 *   jumping through IN -> OUT portals.
 * - Pause-aware via window.gameManager?.isPaused.
 * ============================================================================
 */

class SpaceStoneGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;
    this.patrolInterval = null;

    this.currentStage = 1;
    this.totalStages = 2;
    this.score = 0;
    this.combo = 1;
    this.isLockedOut = false;
    this.isTransitioning = false;

    this.ship = {
      col: 0,
      row: 0,
      hull: 100,
      fuel: 16,
      maxFuel: 16,
      invulnerable: 0,
      image: new Image()
    };
    this.ship.image.src = 'assets/images/starship.png';

    this.sectors = [
      {
        cols: 7,
        rows: 5,
        startFuel: 15,
        title: 'LEVEL 1: SPACE MAZE',
        start: { col: 0, row: 2 },
        goal: { col: 6, row: 2 },
        asteroids: [
          { col: 1, row: 0 }, { col: 1, row: 4 },
          { col: 2, row: 3 }, { col: 4, row: 1 },
          { col: 5, row: 0 }, { col: 5, row: 4 }
        ],
        barriers: [
          { col: 4, row: 2, active: true }
        ],
        patrols: [
          { col: 3, row: 1, min: 1, max: 2, axis: 'row', dir: 1 }
        ],
        wormholes: [
          { id: 'WH-A', from: { col: 3, row: 0 }, to: { col: 5, row: 1 }, color: '#c084fc' }
        ],
        beacons: [
          { col: 2, row: 1, collected: false },
          { col: 4, row: 3, collected: false }
        ],
        pickups: [
          { col: 1, row: 2, collected: false },
          { col: 3, row: 3, collected: false }
        ],
        briefing: '"Pick up both Golden Keys, jump through the purple Portal, and reach the exit!"'
      },
      {
        cols: 7,
        rows: 5,
        startFuel: 16,
        title: 'LEVEL 2: SPACE MAZE',
        start: { col: 0, row: 2 },
        goal: { col: 6, row: 2 },
        asteroids: [
          { col: 1, row: 0 }, { col: 1, row: 4 },
          { col: 3, row: 0 }, { col: 4, row: 3 },
          { col: 5, row: 0 }, { col: 5, row: 4 }
        ],
        barriers: [
          { col: 3, row: 2, active: true }
        ],
        patrols: [
          { col: 2, row: 1, min: 1, max: 2, axis: 'row', dir: 1 }
        ],
        wormholes: [
          { id: 'WH-B', from: { col: 2, row: 4 }, to: { col: 4, row: 1 }, color: '#c084fc' }
        ],
        beacons: [
          { col: 1, row: 1, collected: false },
          { col: 5, row: 1, collected: false }
        ],
        pickups: [
          { col: 1, row: 2, collected: false },
          { col: 3, row: 4, collected: false }
        ],
        briefing: '"Level 2: Collect both Golden Keys, jump through IN → OUT portal, and reach EXIT!"'
      }
    ];

    this.activePatrols = [];
    this.scannedPath = null;
    this.scanTimer = null;
    this.thrusterGlow = 0;
    this.portalPulse = 0;
    this.shakeFrames = 0;
    this.teleportFx = null;

    this.keydownHandler = null;
    this.resizeHandler = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.currentStage = 1;
    this.score = 0;
    this.combo = 1;
    this.isLockedOut = false;
    this.isTransitioning = false;
    this.ship.hull = 100;

    this.renderDOM();
    this.setupListeners();
    this.initSector(1);
    this.startLoop();
  }

  retry() {
    this.isLockedOut = false;
    this.isTransitioning = false;
    this.ship.hull = 100;
    this.initSector(this.currentStage);
  }

  cleanUp() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.patrolInterval) {
      clearInterval(this.patrolInterval);
      this.patrolInterval = null;
    }
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = null;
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

  spawnAsteroid() {
    return { col: 1, row: 1 };
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="space-stage-wrapper">
        <div class="space-game-top-bar">
          <div class="space-hero-badge">
            <img src="assets/images/characters/ironman.png" alt="Iron Man" class="space-hero-thumb">
            <div>
              <div class="space-hero-name">IRON MAN / SPACE MAZE</div>
              <div class="space-hero-sub" id="space-briefing-text">"Collect all Golden Keys and reach the exit before fuel runs out!"</div>
            </div>
          </div>

          <div class="space-metrics-group">
            <div class="space-metric-box">
              <span class="space-metric-label">LEVEL</span>
              <span class="space-metric-val glow-text-cyan" id="space-sector-num">1 / 2</span>
            </div>
            <div class="space-metric-box">
              <span class="space-metric-label">KEYS</span>
              <span class="space-metric-val glow-text-gold" id="space-beacons-val">0 / 2</span>
            </div>
            <div class="space-metric-box">
              <span class="space-metric-label">FUEL</span>
              <span class="space-metric-val glow-text-emerald" id="space-fuel-val">15</span>
            </div>
            <div class="space-metric-box">
              <span class="space-metric-label">HEALTH</span>
              <div class="space-hull-meter">
                <div class="space-hull-fill" id="space-hull-fill" style="width:100%;"></div>
              </div>
              <span class="space-hull-pct" id="space-hull-pct">100%</span>
            </div>
            <div class="space-metric-box">
              <span class="space-metric-label">SCORE</span>
              <span class="space-metric-val glow-text-gold" id="space-score-val">+0</span>
            </div>
            <button id="btn-space-hint" class="hud-btn-hint" title="Show the shortest path">
              💡 SHOW PATH
            </button>
          </div>
        </div>

        <div class="space-canvas-container" id="space-canvas-container">
          <canvas id="space-nav-canvas"></canvas>
        </div>

        <div class="space-dpad-footer">
          <div class="space-instructions-pill">
            <span>🚀 HOW TO PLAY:</span> <strong>Arrow Keys / WASD / Buttons / Click next square</strong> • 🔑 Get all <strong>Golden Keys</strong> • 🌀 <strong>Portals</strong> jump you forward!
          </div>

          <div class="space-dpad-cluster">
            <button class="space-dpad-btn btn-up" id="btn-dpad-up" title="Move Up (W / ↑)">▲</button>
            <div class="space-dpad-row">
              <button class="space-dpad-btn btn-left" id="btn-dpad-left" title="Move Left (A / ←)">◀</button>
              <div class="space-dpad-center"></div>
              <button class="space-dpad-btn btn-right" id="btn-dpad-right" title="Move Right (D / →)">▶</button>
            </div>
            <button class="space-dpad-btn btn-down" id="btn-dpad-down" title="Move Down (S / ↓)">▼</button>
          </div>
        </div>
      </div>
    `;

    this.canvas = document.getElementById('space-nav-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();

    document.getElementById('btn-space-hint')?.addEventListener('click', () => this.triggerJarvisScan());
  }

  resizeCanvas() {
    const box = document.getElementById('space-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.62) || 480;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    this.keydownHandler = (e) => {
      if (window.gameManager?.isPaused || this.isLockedOut || this.isTransitioning) return;
      let moved = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { this.attemptMove(0, -1); moved = true; }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { this.attemptMove(0, 1); moved = true; }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { this.attemptMove(-1, 0); moved = true; }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { this.attemptMove(1, 0); moved = true; }
      if (moved) e.preventDefault();
    };
    window.addEventListener('keydown', this.keydownHandler);

    const bindBtn = (id, dx, dy) => {
      document.getElementById(id)?.addEventListener('click', (e) => {
        e.preventDefault();
        this.attemptMove(dx, dy);
      });
    };
    bindBtn('btn-dpad-up', 0, -1);
    bindBtn('btn-dpad-down', 0, 1);
    bindBtn('btn-dpad-left', -1, 0);
    bindBtn('btn-dpad-right', 1, 0);

    this.canvas?.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.handleCanvasClick(e.clientX - rect.left, e.clientY - rect.top);
    });
  }

  initSector(sectorNum) {
    this.currentStage = sectorNum;
    this.isTransitioning = false;
    this.scannedPath = null;
    const sector = this.sectors[sectorNum - 1] || this.sectors[0];

    this.ship.col = sector.start.col;
    this.ship.row = sector.start.row;
    this.ship.fuel = sector.startFuel;
    this.ship.maxFuel = sector.startFuel;
    this.ship.invulnerable = 0;

    sector.beacons.forEach(b => b.collected = false);
    sector.pickups.forEach(p => p.collected = false);
    this.activePatrols = sector.patrols.map(p => ({ ...p }));

    if (this.patrolInterval) clearInterval(this.patrolInterval);
    this.patrolInterval = setInterval(() => this.stepPatrols(), 750);

    const secTag = document.getElementById('space-sector-num');
    const briefTag = document.getElementById('space-briefing-text');
    const ind = document.getElementById('game-stage-indicator');

    if (secTag) secTag.textContent = `${sectorNum} / ${this.totalStages}`;
    if (briefTag) briefTag.textContent = sector.briefing;
    if (ind) ind.textContent = sector.title;

    this.updateMetricsUI();
    window.gameManager?.updateHeroCompanion('space', 'ready', sector.briefing);
    window.gameManager?.updateTelemetry({ combo: 1, accuracy: this.ship.hull });
  }

  stepPatrols() {
    const modal = document.getElementById('modal-hero-briefing');
    if (modal && !modal.classList.contains('hidden')) return;
    if (window.gameManager?.isPaused || this.isLockedOut || this.isTransitioning) return;

    for (const p of this.activePatrols) {
      if (p.axis === 'row') {
        p.row += p.dir;
        if (p.row >= p.max || p.row <= p.min) p.dir *= -1;
      } else {
        p.col += p.dir;
        if (p.col >= p.max || p.col <= p.min) p.dir *= -1;
      }

      if (p.col === this.ship.col && p.row === this.ship.row) {
        this.damageHull(35, 'Patrol Asteroid Impact!');
      }
    }
  }

  triggerJarvisScan() {
    const sector = this.sectors[this.currentStage - 1];
    if (!sector) return;
    if (window.soundEngine?.playHover) window.soundEngine.playHover();

    const nextBeacon = sector.beacons.find(b => !b.collected);
    const target = nextBeacon || sector.goal;

    const blocked = new Set();
    sector.asteroids.forEach(a => blocked.add(`${a.col},${a.row}`));
    sector.barriers.forEach(b => { if (b.active) blocked.add(`${b.col},${b.row}`); });

    const start = { col: this.ship.col, row: this.ship.row };
    const queue = [[start]];
    const visited = new Set([`${start.col},${start.row}`]);
    let foundPath = null;

    while (queue.length > 0) {
      const path = queue.shift();
      const curr = path[path.length - 1];
      if (curr.col === target.col && curr.row === target.row) {
        foundPath = path;
        break;
      }

      const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      for (const [dx, dy] of dirs) {
        let nc = curr.col + dx;
        let nr = curr.row + dy;
        if (nc < 0 || nc >= sector.cols || nr < 0 || nr >= sector.rows) continue;
        if (blocked.has(`${nc},${nr}`)) continue;

        const wh = sector.wormholes.find(w => w.from.col === nc && w.from.row === nr);
        const dest = wh ? { col: wh.to.col, row: wh.to.row } : { col: nc, row: nr };
        const key = `${dest.col},${dest.row}`;
        if (!visited.has(key)) {
          visited.add(key);
          const nextPath = wh ? [...path, { col: nc, row: nr }, dest] : [...path, dest];
          queue.push(nextPath);
        }
      }
    }

    if (foundPath) {
      this.scannedPath = foundPath;
      if (this.scanTimer) clearTimeout(this.scanTimer);
      this.scanTimer = setTimeout(() => { this.scannedPath = null; }, 4500);
      const msg = `"Follow the glowing line to the ${nextBeacon ? 'next Golden Key' : 'Exit Portal'}!"`;
      const briefTag = document.getElementById('space-briefing-text');
      if (briefTag) briefTag.textContent = msg;
      window.gameManager?.updateHeroCompanion('space', 'ready', msg);
    }
  }

  handleCanvasClick(x, y) {
    const sector = this.sectors[this.currentStage - 1];
    if (!sector || !this.canvas) return;
    const metrics = this.getGridMetrics(sector);
    if (!metrics) return;

    const col = Math.floor((x - metrics.startX) / metrics.cellSize);
    const row = Math.floor((y - metrics.startY) / metrics.cellSize);
    if (col >= 0 && col < sector.cols && row >= 0 && row < sector.rows) {
      const dx = col - this.ship.col;
      const dy = row - this.ship.row;
      if (Math.abs(dx) + Math.abs(dy) === 1) {
        this.attemptMove(dx, dy);
      }
    }
  }

  attemptMove(dx, dy) {
    if (window.gameManager?.isPaused || this.isLockedOut || this.isTransitioning) return;
    const sector = this.sectors[this.currentStage - 1];
    if (!sector) return;

    const nextCol = this.ship.col + dx;
    const nextRow = this.ship.row + dy;

    if (nextCol < 0 || nextCol >= sector.cols || nextRow < 0 || nextRow >= sector.rows) return;

    if (sector.asteroids.some(a => a.col === nextCol && a.row === nextRow)) {
      this.damageHull(35, 'You hit a rock!');
      return;
    }
    if (sector.barriers.some(b => b.col === nextCol && b.row === nextRow && b.active)) {
      this.damageHull(40, 'You hit a laser wall!');
      return;
    }
    if (this.activePatrols.some(p => p.col === nextCol && p.row === nextRow)) {
      this.damageHull(35, 'A moving rock hit your ship!');
      return;
    }

    this.ship.col = nextCol;
    this.ship.row = nextRow;
    this.ship.fuel = Math.max(0, this.ship.fuel - 1);
    if (window.soundEngine?.playHover) window.soundEngine.playHover();

    // Check Wormhole One-Way Teleport with bright spark & rocket spotlight
    const wormhole = sector.wormholes.find(w => w.from.col === nextCol && w.from.row === nextRow);
    if (wormhole) {
      this.ship.col = wormhole.to.col;
      this.ship.row = wormhole.to.row;
      const sparks = [];
      for (let i = 0; i < 24; i++) {
        const ang = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
        const spd = 1.8 + Math.random() * 3.2;
        sparks.push({ dx: 0, dy: 0, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd });
      }
      this.teleportFx = {
        fromCol: wormhole.from.col,
        fromRow: wormhole.from.row,
        toCol: wormhole.to.col,
        toRow: wormhole.to.row,
        timer: 65,
        maxTimer: 65,
        color: '#fde047',
        sparks
      };
      if (window.soundEngine?.playWarp) window.soundEngine.playWarp();
      window.gameManager?.showFloatingText(`✨ ROCKET TELEPORTED TO OUT!`, window.innerWidth / 2, window.innerHeight / 2 - 40, '#fde047');
      window.gameManager?.spawnParticleBurst(window.innerWidth / 2, window.innerHeight / 2, '#fde047', 22);
    }

    const pickup = sector.pickups.find(p => p.col === this.ship.col && p.row === this.ship.row && !p.collected);
    if (pickup) {
      pickup.collected = true;
      this.ship.fuel += 3;
      this.score += 200;
      if (window.soundEngine?.playCollectCell) window.soundEngine.playCollectCell();
      window.gameManager?.showFloatingText('+3 FUEL & +200 POINTS!', window.innerWidth / 2, window.innerHeight / 2 - 30, '#00ff9d');
    }

    const beacon = sector.beacons.find(b => b.col === this.ship.col && b.row === this.ship.row && !b.collected);
    if (beacon) {
      beacon.collected = true;
      this.score += 350;
      if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
      const allDone = sector.beacons.every(b => b.collected);
      window.gameManager?.showFloatingText(allDone ? '🔓 EXIT UNLOCKED! +350' : '🔑 GOT KEY! +350', window.innerWidth / 2, window.innerHeight / 2 - 50, '#ffd700');
      window.gameManager?.triggerHeroReaction('score', allDone ? '"All Keys collected! Head to the Exit Portal!"' : '"Nice! Get the remaining Keys!"');
    }

    this.updateMetricsUI();

    if (this.ship.col === sector.goal.col && this.ship.row === sector.goal.row) {
      const allBeacons = sector.beacons.every(b => b.collected);
      if (allBeacons) {
        this.onSectorComplete();
        return;
      } else {
        if (window.soundEngine?.playError) window.soundEngine.playError();
        window.gameManager?.showFloatingText('🔒 GET ALL GOLDEN KEYS FIRST!', window.innerWidth / 2, window.innerHeight / 2, '#ff3b5c');
      }
    }

    if (this.ship.fuel <= 0) {
      this.triggerFailure('You ran out of fuel before reaching the exit!');
    }
  }

  damageHull(amount, reasonText) {
    if (this.ship.invulnerable > 0 || this.isLockedOut) return;
    this.ship.hull = Math.max(0, this.ship.hull - amount);
    this.ship.invulnerable = 12;
    this.shakeFrames = 14;

    if (window.soundEngine?.playError) window.soundEngine.playError();
    window.gameManager?.shakeScreen(300, 'medium');
    window.gameManager?.triggerHitStopFlash('rgba(255, 59, 92, 0.35)');
    window.gameManager?.triggerHeroReaction('hurt', `"Watch out! ${reasonText}"`);

    this.updateMetricsUI();
    if (this.ship.hull <= 0) {
      this.triggerFailure('Your ship took too much damage! Try again.');
    }
  }

  triggerFailure(reason) {
    if (this.isLockedOut) return;
    this.isLockedOut = true;
    this.cleanUp();
    if (this.onFail) this.onFail(reason);
  }

  onSectorComplete() {
    this.isTransitioning = true;
    const fuelBonus = this.ship.fuel * 40;
    this.score += 500 + fuelBonus;
    this.updateMetricsUI();
    if (window.soundEngine?.playSnapSound) window.soundEngine.playSnapSound();

    if (this.currentStage < this.totalStages) {
      const briefTag = document.getElementById('space-briefing-text');
      if (briefTag) briefTag.textContent = `★ SECTOR CLEAR! FUEL EFFICIENCY BONUS +${fuelBonus} ★`;
      setTimeout(() => this.initSector(this.currentStage + 1), 950);
    } else {
      const briefTag = document.getElementById('space-briefing-text');
      if (briefTag) briefTag.textContent = '★ SPACE STONE SECURED! WORMHOLE CORRIDOR CONQUERED! ★';
      setTimeout(() => {
        this.cleanUp();
        if (this.onComplete) this.onComplete(this.score);
      }, 1050);
    }
  }

  updateMetricsUI() {
    const sector = this.sectors[this.currentStage - 1];
    const fill = document.getElementById('space-hull-fill');
    const pct = document.getElementById('space-hull-pct');
    const fuelEl = document.getElementById('space-fuel-val');
    const beaconsEl = document.getElementById('space-beacons-val');
    const scoreEl = document.getElementById('space-score-val');

    if (fill) fill.style.width = `${this.ship.hull}%`;
    if (pct) pct.textContent = `${this.ship.hull}%`;
    if (fuelEl) {
      fuelEl.textContent = this.ship.fuel;
      fuelEl.style.color = this.ship.fuel <= 4 ? '#ff3b5c' : '#34d399';
    }
    if (beaconsEl && sector) {
      const got = sector.beacons.filter(b => b.collected).length;
      beaconsEl.textContent = `${got} / ${sector.beacons.length}`;
    }
    if (scoreEl) scoreEl.textContent = `+${this.score}`;
    window.gameManager?.updateTelemetry({ accuracy: this.ship.hull });
  }

  getGridMetrics(sector) {
    if (!this.canvas) return null;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const padX = 36;
    const padY = 24;
    const cellSize = Math.min(Math.floor((w - padX * 2) / sector.cols), Math.floor((h - padY * 2) / sector.rows), 80);
    const gridW = sector.cols * cellSize;
    const gridH = sector.rows * cellSize;
    return {
      cellSize,
      startX: Math.floor((w - gridW) / 2),
      startY: Math.floor((h - gridH) / 2),
      gridW,
      gridH
    };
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
    this.thrusterGlow = (this.thrusterGlow + 0.12) % (Math.PI * 2);
    this.portalPulse = (this.portalPulse + 0.06) % (Math.PI * 2);
    if (this.ship.invulnerable > 0) this.ship.invulnerable--;
    if (this.shakeFrames > 0) this.shakeFrames--;
    if (this.teleportFx) {
      this.teleportFx.timer--;
      for (const sp of this.teleportFx.sparks) {
        sp.dx += sp.vx;
        sp.dy += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
      }
      if (this.teleportFx.timer <= 0) this.teleportFx = null;
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const sector = this.sectors[this.currentStage - 1];
    if (!sector) return;
    const m = this.getGridMetrics(sector);
    if (!m) return;

    const { cellSize, startX, startY, gridW, gridH } = m;

    ctx.save();
    if (this.shakeFrames > 0) {
      ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    }

    ctx.fillStyle = 'rgba(15, 23, 56, 0.82)';
    ctx.fillRect(startX, startY, gridW, gridH);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, startY, gridW, gridH);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= sector.cols; c++) {
      ctx.beginPath();
      ctx.moveTo(startX + c * cellSize, startY);
      ctx.lineTo(startX + c * cellSize, startY + gridH);
      ctx.stroke();
    }
    for (let r = 0; r <= sector.rows; r++) {
      ctx.beginPath();
      ctx.moveTo(startX, startY + r * cellSize);
      ctx.lineTo(startX + gridW, startY + r * cellSize);
      ctx.stroke();
    }

    for (const p of this.activePatrols) {
      ctx.fillStyle = 'rgba(255, 59, 92, 0.12)';
      if (p.axis === 'row') {
        ctx.fillRect(startX + p.col * cellSize + 4, startY + p.min * cellSize + 4, cellSize - 8, (p.max - p.min + 1) * cellSize - 8);
      } else {
        ctx.fillRect(startX + p.min * cellSize + 4, startY + p.row * cellSize + 4, (p.max - p.min + 1) * cellSize - 8, cellSize - 8);
      }
    }

    if (this.scannedPath && this.scannedPath.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      this.scannedPath.forEach((pt, idx) => {
        const px = startX + pt.col * cellSize + cellSize / 2;
        const py = startY + pt.row * cellSize + cellSize / 2;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    for (const wh of sector.wormholes) {
      const fx = startX + wh.from.col * cellSize + cellSize / 2;
      const fy = startY + wh.from.row * cellSize + cellSize / 2;
      const tx = startX + wh.to.col * cellSize + cellSize / 2;
      const ty = startY + wh.to.row * cellSize + cellSize / 2;

      ctx.save();
      ctx.strokeStyle = wh.color;
      ctx.globalAlpha = 0.32;
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = wh.color;
      ctx.shadowColor = wh.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx, fy, cellSize * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px var(--font-mono)';
      ctx.textAlign = 'center';
      ctx.fillText('IN 🌀', fx, fy + 4);

      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(tx, ty, cellSize * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText('OUT', tx, ty + 4);
      ctx.restore();
    }

    for (const a of sector.asteroids) {
      const ax = startX + a.col * cellSize + cellSize / 2;
      const ay = startY + a.row * cellSize + cellSize / 2;
      ctx.save();
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ax, ay, cellSize * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${Math.floor(cellSize * 0.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🪨', ax, ay);
      ctx.restore();
    }

    for (const b of sector.barriers) {
      if (!b.active) continue;
      const bx = startX + b.col * cellSize;
      const by = startY + b.row * cellSize;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 59, 92, 0.25)';
      ctx.fillRect(bx + 6, by + 6, cellSize - 12, cellSize - 12);
      ctx.strokeStyle = '#ff3b5c';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 6, by + 6, cellSize - 12, cellSize - 12);
      ctx.fillStyle = '#fecdd3';
      ctx.font = 'bold 10px var(--font-mono)';
      ctx.textAlign = 'center';
      ctx.fillText('LASER', bx + cellSize / 2, by + cellSize / 2 + 3);
      ctx.restore();
    }

    for (const p of this.activePatrols) {
      const px = startX + p.col * cellSize + cellSize / 2;
      const py = startY + p.row * cellSize + cellSize / 2;
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#ff3b5c';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(px, py, cellSize * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☄️', px, py);
      ctx.restore();
    }

    for (const pk of sector.pickups) {
      if (pk.collected) continue;
      const px = startX + pk.col * cellSize + cellSize / 2;
      const py = startY + pk.row * cellSize + cellSize / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, cellSize * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 10px var(--font-mono)';
      ctx.textAlign = 'center';
      ctx.fillText('+3⚡', px, py + 4);
      ctx.restore();
    }

    for (const b of sector.beacons) {
      if (b.collected) continue;
      const bx = startX + b.col * cellSize + cellSize / 2;
      const by = startY + b.row * cellSize + cellSize / 2;
      ctx.save();
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(bx, by, cellSize * 0.28 + Math.sin(this.portalPulse * 2) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔑', bx, by);
      ctx.restore();
    }

    const unlocked = sector.beacons.every(b => b.collected);
    const gx = startX + sector.goal.col * cellSize + cellSize / 2;
    const gy = startY + sector.goal.row * cellSize + cellSize / 2;
    ctx.save();
    ctx.shadowColor = unlocked ? '#00e5ff' : '#ff3b5c';
    ctx.shadowBlur = 24;
    ctx.fillStyle = unlocked ? 'rgba(0, 229, 255, 0.28)' : 'rgba(255, 59, 92, 0.2)';
    ctx.strokeStyle = unlocked ? '#00e5ff' : '#ff3b5c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, cellSize * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px var(--font-display)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unlocked ? 'EXIT' : 'LOCK', gx, gy);
    ctx.restore();

    // Stark Quinjet Ship + Teleport Spark & Halo Effect
    const sx = startX + this.ship.col * cellSize + cellSize / 2;
    const sy = startY + this.ship.row * cellSize + cellSize / 2;

    if (this.teleportFx) {
      const fx = this.teleportFx;
      const ratio = fx.timer / fx.maxTimer;
      const fromX = startX + fx.fromCol * cellSize + cellSize / 2;
      const fromY = startY + fx.fromRow * cellSize + cellSize / 2;
      const toX = startX + fx.toCol * cellSize + cellSize / 2;
      const toY = startY + fx.toRow * cellSize + cellSize / 2;

      ctx.save();
      ctx.strokeStyle = `rgba(253, 224, 71, ${ratio * 0.9})`;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 22;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      const ringR = cellSize * (0.42 + (1 - ratio) * 0.45);
      ctx.strokeStyle = `rgba(253, 224, 71, ${ratio})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(toX, toY, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(253, 224, 71, ${ratio * 0.35})`;
      ctx.beginPath();
      ctx.arc(toX, toY, cellSize * 0.46, 0, Math.PI * 2);
      ctx.fill();

      for (const sp of fx.sparks) {
        ctx.fillStyle = `rgba(255, 255, 255, ${ratio})`;
        ctx.beginPath();
        ctx.arc(toX + sp.dx, toY + sp.dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11px var(--font-display)';
      ctx.textAlign = 'center';
      ctx.fillText('★ ROCKET HERE! ★', toX, toY - cellSize * 0.52);
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = this.teleportFx ? '#fde047' : '#00e5ff';
    ctx.shadowBlur = this.teleportFx ? 32 : 18;
    if (this.ship.image && this.ship.image.complete && this.ship.image.naturalWidth > 0) {
      const sz = cellSize * 0.72;
      ctx.drawImage(this.ship.image, sx - sz / 2, sy - sz / 2, sz, sz);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(sx + 16, sy);
      ctx.lineTo(sx - 12, sy - 12);
      ctx.lineTo(sx - 6, sy);
      ctx.lineTo(sx - 12, sy + 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }
}

window.spaceStoneGame = new SpaceStoneGame();
/**
 * ============================================================================
 * STAGE 5: CAPTAIN AMERICA PROTOCOL — "VIBRANIUM RICOCHET TRAJECTORY"
 * Geometry & Angle Physics (Single-Throw Ricochet + Red Absorption Barriers)
 *
 * Features:
 * - Aspect-locked 900x440 logical arena so bounce geometry is 100% consistent.
 * - Live multi-bounce laser sight preview.
 * - Single-Throw Requirement: Destroy ALL Hydra cores in ONE shield throw!
 * - Red Absorption Barriers consume the shield on impact.
 * - Strict Failure Gate: Exhausting all 3 throws triggers onFail.
 * ============================================================================
 */

class ShieldRicochetGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;

    this.LOGICAL_W = 900;
    this.LOGICAL_H = 440;

    this.currentLevel = 1;
    this.totalLevels = 1;
    this.score = 0;
    this.throwsLeft = 3;
    this.isShieldInFlight = false;
    this.isLockedOut = false;
    this.isTransitioning = false;

    this.aimAngle = (-140 * Math.PI) / 180;
    this.isAiming = false;

    this.shield = {
      x: 450,
      y: 395,
      vx: 0,
      vy: 0,
      radius: 15,
      speed: 12,
      bounces: 0,
      maxBounces: 9,
      trail: [],
      active: false
    };

    this.launcher = { x: 450, y: 395 };
    this.targets = [];
    this.walls = [];
    this.absorbers = [];
    this.particles = [];

    this.levelsData = [
      {
        level: 1,
        title: 'SHIELD BOUNCE (1 ROUND)',
        briefing: '"ROGERS: Hit all 3 red targets in ONE throw! Stay away from the red blocker bar!"',
        hint: 'Aim left around -152° so the shield bounces off the left wall and top ceiling!',
        defaultAngle: -135,
        targets: [
          { x: 175, y: 249, radius: 24, destroyed: false, name: 'Target 1' },
          { x: 163, y: 80, radius: 24, destroyed: false, name: 'Target 2' },
          { x: 481, y: 116, radius: 24, destroyed: false, name: 'Target 3' }
        ],
        walls: [
          { x1: 660, y1: 140, x2: 660, y2: 310 }
        ],
        absorbers: [
          { x1: 390, y1: 230, x2: 510, y2: 230 }
        ]
      }
    ];

    this.resizeHandler = null;
    this.windowMouseMove = null;
    this.windowMouseUp = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.currentLevel = 1;
    this.score = 0;
    this.isShieldInFlight = false;
    this.isLockedOut = false;
    this.isTransitioning = false;

    this.renderDOM();
    this.setupListeners();
    this.initLevel(1);
    this.startLoop();
  }

  retry() {
    this.isLockedOut = false;
    this.isTransitioning = false;
    this.initLevel(this.currentLevel);
  }

  cleanUp() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.windowMouseMove) {
      window.removeEventListener('mousemove', this.windowMouseMove);
      this.windowMouseMove = null;
    }
    if (this.windowMouseUp) {
      window.removeEventListener('mouseup', this.windowMouseUp);
      this.windowMouseUp = null;
    }
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="ricochet-stage-wrapper">
        <div class="soul-game-top-bar" style="border-bottom-color: rgba(59, 130, 246, 0.45);">
          <div class="soul-hero-badge">
            <img src="assets/images/characters/captain_america.png" alt="Captain America" class="soul-hero-thumb" style="border-color:#3b82f6;">
            <div>
              <div class="soul-hero-name">CAPTAIN AMERICA / SHIELD BOUNCE</div>
              <div class="soul-hero-sub" id="ricochet-briefing-text">"Hit all 3 red targets in ONE throw! Stay away from the red blocker bar!"</div>
            </div>
          </div>

          <div class="soul-metrics-group">
            <div class="soul-metric-box">
              <span class="soul-metric-label">THROWS LEFT</span>
              <span class="soul-metric-val glow-text-orange" id="ricochet-throws-val">3</span>
            </div>
            <div class="soul-metric-box">
              <span class="soul-metric-label">TARGETS</span>
              <span class="soul-status-pill pill-offline" id="ricochet-targets-pill">0 / 3</span>
            </div>
            <div class="soul-metric-box">
              <span class="soul-metric-label">SCORE</span>
              <span class="soul-metric-val glow-text-gold" id="ricochet-score-val">+${this.score}</span>
            </div>
            <button id="btn-ricochet-hint" class="hud-btn-hint" title="Show the best angle to aim">
              💡 HINT
            </button>
          </div>
        </div>

        <div class="ricochet-canvas-container" id="ricochet-canvas-container">
          <canvas id="ricochet-canvas"></canvas>

          <div class="ricochet-aim-overlay">
            <div class="aim-controls-bar" style="border-color:#3b82f6;">
              <span style="font-size:0.78rem; color:#f8fafc; font-weight:bold;">ANGLE (<span id="ricochet-deg-readout">-135°</span>):</span>
              <input type="range" id="ricochet-angle-slider" min="-165" max="-15" value="-135" class="aim-slider">
              <button class="btn-cosmic btn-gold" id="btn-launch-shield" style="padding: 7px 20px; font-size: 0.9rem;">
                ★ THROW SHIELD
              </button>
            </div>
          </div>
        </div>

        <div class="soul-controls-footer">
          <span>🛡️ HOW TO PLAY:</span> Drag or use the slider to aim • <strong>Blue Walls</strong> bounce the shield • <strong>Red Bar</strong> stops the shield!
        </div>
      </div>
    `;

    this.canvas = document.getElementById('ricochet-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();
  }

  resizeCanvas() {
    const box = document.getElementById('ricochet-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.62) || 460;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
  }

  getArenaTransform() {
    if (!this.canvas) return { scale: 1, offsetX: 0, offsetY: 0 };
    const pad = 16;
    const scale = Math.min((this.canvas.width - pad * 2) / this.LOGICAL_W, (this.canvas.height - pad * 2) / this.LOGICAL_H);
    const offsetX = (this.canvas.width - this.LOGICAL_W * scale) / 2;
    const offsetY = (this.canvas.height - this.LOGICAL_H * scale) / 2;
    return { scale, offsetX, offsetY };
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    const slider = document.getElementById('ricochet-angle-slider');
    const readout = document.getElementById('ricochet-deg-readout');
    if (slider) {
      slider.addEventListener('input', (e) => {
        const deg = parseFloat(e.target.value);
        this.aimAngle = (deg * Math.PI) / 180;
        if (readout) readout.textContent = `${Math.round(deg)}°`;
      });
    }

    document.getElementById('btn-launch-shield')?.addEventListener('click', () => this.launchShield());
    document.getElementById('btn-ricochet-hint')?.addEventListener('click', () => this.triggerCapHint());

    if (this.canvas) {
      const updateAimFromPointer = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const { scale, offsetX, offsetY } = this.getArenaTransform();
        const lx = (clientX - rect.left - offsetX) / scale;
        const ly = (clientY - rect.top - offsetY) / scale;
        const dx = lx - this.launcher.x;
        const dy = ly - this.launcher.y;
        let ang = Math.atan2(dy, dx);
        const minAng = (-165 * Math.PI) / 180;
        const maxAng = (-15 * Math.PI) / 180;
        if (ang > 0) ang = -Math.PI / 2;
        this.aimAngle = Math.max(minAng, Math.min(maxAng, ang));
        const deg = Math.round((this.aimAngle * 180) / Math.PI);
        if (slider) slider.value = deg;
        if (readout) readout.textContent = `${deg}°`;
      };

      this.canvas.addEventListener('mousedown', (e) => {
        if (this.isShieldInFlight || this.isLockedOut || this.isTransitioning) return;
        this.isAiming = true;
        updateAimFromPointer(e.clientX, e.clientY);
      });

      this.windowMouseMove = (e) => {
        if (this.isAiming && !this.isShieldInFlight) updateAimFromPointer(e.clientX, e.clientY);
      };
      this.windowMouseUp = () => { this.isAiming = false; };
      window.addEventListener('mousemove', this.windowMouseMove);
      window.addEventListener('mouseup', this.windowMouseUp);

      this.canvas.addEventListener('touchmove', (e) => {
        if (this.isShieldInFlight || !e.touches[0]) return;
        updateAimFromPointer(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }, { passive: false });
    }
  }

  initLevel(levelNum) {
    this.currentLevel = Math.max(1, Math.min(levelNum, this.totalLevels));
    const data = this.levelsData[this.currentLevel - 1];
    this.throwsLeft = 3;
    this.isShieldInFlight = false;
    this.isTransitioning = false;
    this.shield.active = false;
    this.shield.trail = [];
    this.particles = [];

    this.aimAngle = (data.defaultAngle * Math.PI) / 180;
    const slider = document.getElementById('ricochet-angle-slider');
    const readout = document.getElementById('ricochet-deg-readout');
    if (slider) slider.value = data.defaultAngle;
    if (readout) readout.textContent = `${data.defaultAngle}°`;

    this.targets = data.targets.map(t => ({ ...t, destroyed: false }));
    this.walls = data.walls.map(w => ({ ...w }));
    this.absorbers = data.absorbers.map(a => ({ ...a }));

    this.updateHUD();
    const brief = document.getElementById('ricochet-briefing-text');
    if (brief) brief.textContent = data.briefing;

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = `1 ROUND ONLY`;

    window.gameManager?.updateHeroCompanion('ricochet', 'ready', data.briefing);
  }

  launchShield() {
    if (this.isShieldInFlight || this.throwsLeft <= 0 || this.isLockedOut || this.isTransitioning) return;

    this.isShieldInFlight = true;
    this.throwsLeft--;
    this.updateHUD();

    this.shield.x = this.launcher.x;
    this.shield.y = this.launcher.y;
    this.shield.vx = Math.cos(this.aimAngle) * this.shield.speed;
    this.shield.vy = Math.sin(this.aimAngle) * this.shield.speed;
    this.shield.bounces = 0;
    this.shield.trail = [];
    this.shield.active = true;

    if (window.soundEngine?.playLaser) window.soundEngine.playLaser();
  }

  updateHUD() {
    const throwsEl = document.getElementById('ricochet-throws-val');
    const scoreEl = document.getElementById('ricochet-score-val');
    const pill = document.getElementById('ricochet-targets-pill');

    if (throwsEl) throwsEl.textContent = this.throwsLeft;
    if (scoreEl) scoreEl.textContent = `+${this.score}`;

    const destroyed = this.targets.filter(t => t.destroyed).length;
    const total = this.targets.length;
    if (pill) {
      pill.textContent = `${destroyed} / ${total} HIT`;
      pill.className = `soul-status-pill ${destroyed === total ? 'pill-online' : 'pill-offline'}`;
    }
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
    if (this.shield.active) {
      this.shield.x += this.shield.vx;
      this.shield.y += this.shield.vy;
      this.shield.trail.push({ x: this.shield.x, y: this.shield.y });
      if (this.shield.trail.length > 24) this.shield.trail.shift();

      const r = this.shield.radius;
      let bounced = false;

      if (this.shield.x <= r) { this.shield.x = r; this.shield.vx = Math.abs(this.shield.vx); bounced = true; }
      else if (this.shield.x >= this.LOGICAL_W - r) { this.shield.x = this.LOGICAL_W - r; this.shield.vx = -Math.abs(this.shield.vx); bounced = true; }
      if (this.shield.y <= r) { this.shield.y = r; this.shield.vy = Math.abs(this.shield.vy); bounced = true; }

      // Red Absorption Barriers (absorb shield immediately!)
      for (const abs of this.absorbers) {
        if (this.hitsSegment(abs)) {
          this.createSparks(this.shield.x, this.shield.y, '#ff3b5c', 26);
          if (window.soundEngine?.playError) window.soundEngine.playError();
          window.gameManager?.showFloatingText('HIT RED BLOCKER! TRY AGAIN!', window.innerWidth / 2, window.innerHeight / 2, '#ff3b5c');
          this.onShieldReturn(true);
          return;
        }
      }

      // Check Hydra Target Hits
      for (const t of this.targets) {
        if (!t.destroyed && Math.hypot(this.shield.x - t.x, this.shield.y - t.y) <= r + t.radius) {
          t.destroyed = true;
          this.createSparks(t.x, t.y, '#ffd700', 24);
          if (window.soundEngine?.playSnapSound) window.soundEngine.playSnapSound();
          this.updateHUD();
        }
      }

      // Single-throw clear check immediately when last target falls!
      if (this.targets.every(t => t.destroyed)) {
        this.shield.active = false;
        this.isShieldInFlight = false;
        this.onLevelCleared();
        return;
      }

      // Cyan Reflector Walls
      for (const wall of this.walls) {
        if (this.checkWallCollision(wall)) bounced = true;
      }

      if (bounced) {
        this.shield.bounces++;
        if (window.soundEngine?.playShieldRicochet) window.soundEngine.playShieldRicochet();
        this.createSparks(this.shield.x, this.shield.y, '#38bdf8', 12);
      }

      if (this.shield.y >= this.LOGICAL_H + 25 || this.shield.bounces >= this.shield.maxBounces) {
        this.onShieldReturn(false);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  hitsSegment(seg) {
    const sx = this.shield.x;
    const sy = this.shield.y;
    const l2 = (seg.x2 - seg.x1) ** 2 + (seg.y2 - seg.y1) ** 2;
    if (l2 === 0) return false;
    const t = Math.max(0, Math.min(1, ((sx - seg.x1) * (seg.x2 - seg.x1) + (sy - seg.y1) * (seg.y2 - seg.y1)) / l2));
    const px = seg.x1 + t * (seg.x2 - seg.x1);
    const py = seg.y1 + t * (seg.y2 - seg.y1);
    return Math.hypot(sx - px, sy - py) <= this.shield.radius + 6;
  }

  checkWallCollision(wall) {
    const sx = this.shield.x;
    const sy = this.shield.y;
    const l2 = (wall.x2 - wall.x1) ** 2 + (wall.y2 - wall.y1) ** 2;
    if (l2 === 0) return false;
    const t = Math.max(0, Math.min(1, ((sx - wall.x1) * (wall.x2 - wall.x1) + (sy - wall.y1) * (wall.y2 - wall.y1)) / l2));
    const projX = wall.x1 + t * (wall.x2 - wall.x1);
    const projY = wall.y1 + t * (wall.y2 - wall.y1);

    if (Math.hypot(sx - projX, sy - projY) <= this.shield.radius + 6) {
      const nx = -(wall.y2 - wall.y1);
      const ny = wall.x2 - wall.x1;
      const nlen = Math.hypot(nx, ny);
      const unx = nx / nlen;
      const uny = ny / nlen;
      const dot = this.shield.vx * unx + this.shield.vy * uny;
      this.shield.vx -= 2 * dot * unx;
      this.shield.vy -= 2 * dot * uny;
      this.shield.x = projX + unx * (this.shield.radius + 7);
      this.shield.y = projY + uny * (this.shield.radius + 7);
      return true;
    }
    return false;
  }

  onShieldReturn(wasAbsorbed) {
    this.shield.active = false;
    this.isShieldInFlight = false;

    if (this.targets.every(t => t.destroyed)) {
      this.onLevelCleared();
      return;
    }

    // Single-throw requirement: reset remaining targets if throw didn't clear all in one shot
    if (this.throwsLeft <= 0) {
      this.isLockedOut = true;
      this.cleanUp();
      if (this.onFail) {
        this.onFail(wasAbsorbed ? 'Shield hit the red bar on your last throw!' : 'You used all 3 throws without hitting all 3 targets!');
      }
      return;
    }

    this.targets.forEach(t => t.destroyed = false);
    this.updateHUD();
    if (!wasAbsorbed) {
      window.gameManager?.showFloatingText('MISSED! TARGETS RESET — AIM AGAIN!', window.innerWidth / 2, window.innerHeight / 2, '#fbbf24');
    }
  }

  onLevelCleared() {
    this.isTransitioning = true;
    const bonus = this.throwsLeft * 350;
    this.score += 700 + bonus;
    this.updateHUD();

    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.showFloatingText(`★ GREAT THROW! +${700 + bonus} ★`, window.innerWidth / 2, window.innerHeight / 2, '#38bdf8');

    if (this.currentLevel < this.totalLevels) {
      setTimeout(() => this.initLevel(this.currentLevel + 1), 1200);
    } else {
      setTimeout(() => {
        this.cleanUp();
        if (this.onComplete) this.onComplete(this.score);
      }, 1250);
    }
  }

  createSparks(x, y, color = '#ffd700', count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 4.5;
      this.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, color, life: 1.0 });
    }
  }

  triggerCapHint() {
    const data = this.levelsData[this.currentLevel - 1];
    const brief = document.getElementById('ricochet-briefing-text');
    if (brief) brief.textContent = `"Rogers: ${data.hint}"`;
    if (window.soundEngine?.playHover) window.soundEngine.playHover();
    window.gameManager?.updateHeroCompanion('ricochet', 'ready', data.hint);
  }

  computeAimPreviewPoints() {
    const pts = [{ x: this.launcher.x, y: this.launcher.y }];
    let x = this.launcher.x;
    let y = this.launcher.y;
    let vx = Math.cos(this.aimAngle) * 6;
    let vy = Math.sin(this.aimAngle) * 6;
    const r = this.shield.radius;
    let bounces = 0;
    for (let i = 0; i < 120 && bounces < 2; i++) {
      x += vx;
      y += vy;
      if (x <= r) { x = r; vx = Math.abs(vx); pts.push({ x, y }); bounces++; }
      else if (x >= this.LOGICAL_W - r) { x = this.LOGICAL_W - r; vx = -Math.abs(vx); pts.push({ x, y }); bounces++; }
      if (y <= r) { y = r; vy = Math.abs(vy); pts.push({ x, y }); bounces++; }
    }
    pts.push({ x, y });
    return pts;
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const { scale, offsetX, offsetY } = this.getArenaTransform();
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Arena boundary frame
    ctx.fillStyle = 'rgba(13, 21, 52, 0.85)';
    ctx.fillRect(0, 0, this.LOGICAL_W, this.LOGICAL_H);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, this.LOGICAL_W, this.LOGICAL_H);

    // Cyan Reflector Walls
    for (const wall of this.walls) {
      ctx.save();
      ctx.strokeStyle = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Red Absorption Barriers
    for (const abs of this.absorbers) {
      ctx.save();
      ctx.strokeStyle = '#ff3b5c';
      ctx.shadowColor = '#ff3b5c';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(abs.x1, abs.y1);
      ctx.lineTo(abs.x2, abs.y2);
      ctx.stroke();

      ctx.fillStyle = '#fecdd3';
      ctx.font = 'bold 10px var(--font-mono)';
      ctx.textAlign = 'center';
      ctx.fillText('BLOCKER', (abs.x1 + abs.x2) / 2, (abs.y1 + abs.y2) / 2 - 12);
      ctx.restore();
    }

    // Hydra Targets
    for (const t of this.targets) {
      if (t.destroyed) continue;
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#ff3b5c';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 10px var(--font-mono)';
      ctx.fillStyle = '#fca5a5';
      ctx.textAlign = 'center';
      ctx.fillText(t.name, t.x, t.y + t.radius + 14);
      ctx.restore();
    }

    // Multi-Bounce Laser Sight Preview
    if (!this.shield.active) {
      const pts = this.computeAimPreviewPoints();
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
      ctx.restore();
    }

    // Launcher Pad
    ctx.save();
    ctx.fillStyle = 'rgba(30, 41, 82, 0.9)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.launcher.x, this.launcher.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '18px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛡️', this.launcher.x, this.launcher.y);
    ctx.restore();

    // Shield in Flight
    if (this.shield.active) {
      for (let i = 0; i < this.shield.trail.length; i++) {
        const p = this.shield.trail[i];
        ctx.fillStyle = `rgba(56, 189, 248, ${(i / this.shield.trail.length) * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, this.shield.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(this.shield.x, this.shield.y);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, this.shield.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, this.shield.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(0, 0, this.shield.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

window.shieldRicochetGame = new ShieldRicochetGame();

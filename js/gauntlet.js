/**
 * ============================================================================
 * INFINITY GAUNTLET ASSEMBLY & 1-PART THANOS BOSS SHOWDOWN
 *
 * Flow:
 * 1. Gauntlet Assembly (Sockets all 6 Infinity Stones rapidly after 10 stages).
 * 2. Interactive 1-Part Thanos Boss Battle:
 *    - Deflect 8 Cosmic Meteors back at Thanos to defeat him and win!
 * 3. Strict Failure Gate: Shield HP hitting 0 calls onFail.
 * ============================================================================
 */

class GauntletActivationSequence {
  constructor() {
    this.stonesMeta = [
      { id: 'space', name: 'Space Stone', color: '#00e5ff', socketId: 'g-socket-space', hero: 'IRON MAN' },
      { id: 'mind', name: 'Mind Stone', color: '#ffd700', socketId: 'g-socket-mind', hero: 'DOCTOR STRANGE' },
      { id: 'reality', name: 'Reality Stone', color: '#ff2a6d', socketId: 'g-socket-reality', hero: 'SCARLET WITCH' },
      { id: 'power', name: 'Power Stone', color: '#c048ff', socketId: 'g-socket-power', hero: 'THOR' },
      { id: 'time', name: 'Time Stone', color: '#00ff9d', socketId: 'g-socket-time', hero: 'DOCTOR STRANGE' },
      { id: 'soul', name: 'Soul Stone', color: '#ff8800', socketId: 'g-socket-soul', hero: 'CAPTAIN AMERICA' }
    ];

    this.onComplete = null;
    this.onFail = null;
    this.bossAnimId = null;
    this.bossTimer = null;
    this.phase = 1;
    this.playerHp = 100;
    this.bossScore = 0;
    this.meteors = [];
    this.shieldNodes = [];
    this.meteorsDeflected = 0;
    this.targetMeteors = 8;
    this.isFinished = false;
  }

  start(onComplete, onFail) {
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.cleanUp();
    this.isFinished = false;

    const assemblyView = document.getElementById('gauntlet-assembly-view');
    const bossArena = document.getElementById('thanos-boss-arena');
    const chargeFill = document.getElementById('gauntlet-charge-fill');
    const statusText = document.getElementById('gauntlet-status-text');
    const subText = document.getElementById('gauntlet-subtext');

    if (assemblyView) assemblyView.classList.remove('hidden');
    if (bossArena) {
      bossArena.classList.add('hidden');
      bossArena.innerHTML = '';
    }
    if (chargeFill) chargeFill.style.width = '0%';

    this.stonesMeta.forEach(s => {
      const el = document.getElementById(s.socketId);
      if (el) {
        el.setAttribute('fill', '#0f172a');
        el.removeAttribute('filter');
      }
    });

    let step = 0;
    const socketNext = () => {
      if (step >= this.stonesMeta.length) {
        if (statusText) statusText.textContent = '★ GAUNTLET READY — THANOS IS HERE! ★';
        if (subText) subText.textContent = 'Starting the Final Boss Battle...';
        setTimeout(() => {
          if (assemblyView) assemblyView.classList.add('hidden');
          this.startBossShowdown();
        }, 700);
        return;
      }

      const stone = this.stonesMeta[step];
      const pct = Math.round(((step + 1) / this.stonesMeta.length) * 100);
      if (chargeFill) chargeFill.style.width = `${pct}%`;
      if (statusText) statusText.textContent = `★ ADDING ${stone.name.toUpperCase()}...`;
      if (subText) subText.textContent = `Gauntlet Power ${pct}%`;

      const sock = document.getElementById(stone.socketId);
      if (sock) {
        sock.setAttribute('fill', stone.color);
        sock.setAttribute('filter', 'url(#goldGlow)');
      }
      if (window.soundEngine?.playGauntletSocket) window.soundEngine.playGauntletSocket();
      step++;
      setTimeout(socketNext, 320);
    };

    setTimeout(socketNext, 300);
  }

  cleanUp() {
    if (this.bossAnimId) {
      cancelAnimationFrame(this.bossAnimId);
      this.bossAnimId = null;
    }
    if (this.bossTimer) {
      clearInterval(this.bossTimer);
      this.bossTimer = null;
    }
  }

  startBossShowdown() {
    document.body.dataset.stone = 'boss';
    const bossArena = document.getElementById('thanos-boss-arena');
    if (!bossArena) {
      if (this.onComplete) this.onComplete(1500);
      return;
    }

    this.phase = 1;
    this.playerHp = 100;
    this.bossScore = 0;
    this.meteorsDeflected = 0;
    this.meteors = [];
    this.shieldNodes = [];

    bossArena.classList.remove('hidden');
    bossArena.innerHTML = `
      <div class="boss-hud-bar glass-panel">
        <div class="boss-identity">
          <img src="assets/images/characters/thanos.png" alt="Thanos" class="boss-thanos-avatar" id="boss-thanos-img">
          <div>
            <div class="boss-title title-font glow-text-rose" id="boss-phase-title">FINAL BOSS: STOP THE METEORS</div>
            <div class="boss-sub" id="boss-phase-sub">Click 8 falling meteors to bounce them back at Thanos and win! (0 / ${this.targetMeteors})</div>
          </div>
        </div>

        <div class="boss-meters-group">
          <div class="boss-meter-col">
            <span class="boss-meter-lbl">AVENGERS SHIELD</span>
            <div class="space-hull-meter" style="width:140px;">
              <div class="space-hull-fill" id="boss-player-hp-fill" style="width:100%; background:#00e5ff;"></div>
            </div>
            <span id="boss-player-hp-txt" style="font-family:var(--font-mono); font-size:0.8rem; color:#38bdf8;">100%</span>
          </div>
          <div class="boss-meter-col">
            <span class="boss-meter-lbl">BOSS SCORE</span>
            <span id="boss-score-val" class="glow-text-gold" style="font-family:var(--font-mono); font-size:1.2rem; font-weight:800;">+0</span>
          </div>
        </div>
      </div>

      <div class="boss-canvas-wrap" id="boss-canvas-wrap">
        <canvas id="thanos-boss-canvas"></canvas>
      </div>
    `;

    const canvas = document.getElementById('thanos-boss-canvas');
    const wrap = document.getElementById('boss-canvas-wrap');
    if (canvas && wrap) {
      canvas.width = Math.max(wrap.clientWidth || window.innerWidth - 40, 600);
      canvas.height = Math.max(wrap.clientHeight || window.innerHeight * 0.62, 300);

      const handlePointer = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        this.handleBossClick(clientX - rect.left, clientY - rect.top);
      };

      canvas.addEventListener('mousedown', (e) => handlePointer(e.clientX, e.clientY));
      canvas.addEventListener('touchstart', (e) => {
        if (e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }, { passive: false });
    }

    this.initPhase1(canvas);
    this.startBossLoop(canvas);
  }

  initPhase1(canvas) {
    this.phase = 1;
    this.meteorsDeflected = 0;
    this.meteors = [];
    this.spawnMeteor(canvas);
    this.bossTimer = setInterval(() => {
      if (this.isFinished) return;
      if (this.meteors.length < 4) this.spawnMeteor(canvas);
    }, 900);
  }

  spawnMeteor(canvas) {
    const w = canvas ? canvas.width : 800;
    this.meteors.push({
      x: 70 + Math.random() * (w - 140),
      y: 25,
      vx: (Math.random() - 0.5) * 1.8,
      vy: 2.0 + Math.random() * 1.0,
      r: 28,
      deflected: false
    });
  }

  handleBossClick(x, y) {
    if (this.isFinished) return;

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (!m.deflected && Math.hypot(x - m.x, y - m.y) <= m.r + 20) {
        m.deflected = true;
        m.vy = -8;
        this.meteorsDeflected++;
        this.bossScore += 200;
        if (window.soundEngine?.playShieldRicochet) window.soundEngine.playShieldRicochet();
        this.updateBossHUD();

        const sub = document.getElementById('boss-phase-sub');
        if (sub) sub.textContent = `Click 8 falling meteors to bounce them back at Thanos and win! (${this.meteorsDeflected} / ${this.targetMeteors})`;

        if (this.meteorsDeflected >= this.targetMeteors) {
          this.triggerBossVictory();
        }
        return;
      }
    }
  }

  damagePlayer(amt) {
    if (this.isFinished) return;
    this.playerHp = Math.max(0, this.playerHp - amt);
    if (window.soundEngine?.playError) window.soundEngine.playError();
    window.gameManager?.shakeScreen(280, 'medium');
    window.gameManager?.triggerHitStopFlash('rgba(255, 59, 92, 0.35)');
    this.updateBossHUD();

    if (this.playerHp <= 0) {
      this.triggerBossFailure('Your shield broke! Try the Thanos battle again.');
    }
  }

  updateBossHUD() {
    const fill = document.getElementById('boss-player-hp-fill');
    const txt = document.getElementById('boss-player-hp-txt');
    const score = document.getElementById('boss-score-val');
    if (fill) {
      fill.style.width = `${this.playerHp}%`;
      fill.style.background = this.playerHp < 30 ? '#ff3b5c' : '#00e5ff';
    }
    if (txt) txt.textContent = `${this.playerHp}%`;
    if (score) score.textContent = `+${this.bossScore}`;
  }

  startBossLoop(canvas) {
    const ctx = canvas.getContext('2d');
    const loop = () => {
      if (this.isFinished) return;
      this.updateBoss(canvas);
      this.renderBoss(ctx, canvas);
      this.bossAnimId = requestAnimationFrame(loop);
    };
    this.bossAnimId = requestAnimationFrame(loop);
  }

  updateBoss(canvas) {
    const h = canvas.height;
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      if (m.y < -30) {
        this.meteors.splice(i, 1);
      } else if (m.y >= h - 10 && !m.deflected) {
        this.meteors.splice(i, 1);
        this.damagePlayer(15);
      }
    }
  }

  renderBoss(ctx, canvas) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Center Thanos Core Silhouette
    const cx = w / 2;
    const cy = 65;
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 55);
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(0.4, '#a855f7');
    grad.addColorStop(1, 'rgba(26, 16, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px var(--font-display)';
    ctx.textAlign = 'center';
    ctx.fillText('THANOS', cx, cy + 4);
    ctx.restore();

    // Defense shield floor line
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, h - 12);
    ctx.lineTo(w - 20, h - 12);
    ctx.stroke();

    for (const m of this.meteors) {
      ctx.save();
      ctx.fillStyle = m.deflected ? '#00e5ff' : '#ff3b5c';
      ctx.shadowColor = m.deflected ? '#00e5ff' : '#ff3b5c';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.deflected ? '🛡️' : '☄️', m.x, m.y);
      ctx.restore();
    }
  }

  triggerBossFailure(reason) {
    if (this.isFinished) return;
    this.isFinished = true;
    this.cleanUp();
    if (this.onFail) this.onFail(reason);
  }

  triggerBossVictory() {
    if (this.isFinished) return;
    this.isFinished = true;
    this.cleanUp();
    this.bossScore += 1000;

    if (window.soundEngine?.playSnapSound) window.soundEngine.playSnapSound();
    window.gameManager?.shakeScreen(700, 'heavy');

    const whiteout = document.createElement('div');
    whiteout.className = 'snap-whiteout-shockwave';
    document.body.appendChild(whiteout);
    setTimeout(() => { whiteout.style.opacity = '0'; }, 120);
    setTimeout(() => whiteout.remove(), 1300);

    setTimeout(() => {
      if (this.onComplete) this.onComplete(this.bossScore);
    }, 950);
  }
}

class ThanosBossBattleCompatibility {
  constructor() {
    this.hp = 100;
    this.timeLeft = 180;
  }
  start(onComplete) {
    if (onComplete) onComplete(1500);
  }
  initStage1() { return true; }
  validateStage2Sequence(arr) { return Array.isArray(arr) && arr.length === 5; }
  validateStage3Dials(arr) { return Array.isArray(arr) && arr[0] === 4 && arr[1] === 3 && arr[2] === 7 && arr[3] === 3; }
  cleanUp() {}
}

window.gauntletActivation = new GauntletActivationSequence();
window.thanosBossBattle = new ThanosBossBattleCompatibility();
/**
 * ============================================================================
 * STAGE 2: MIND STONE — "SYMBOL MEMORY"
 * Pure Spatial Memory (Doctor Strange Eldritch Mandala — 2s UI familiarization delay)
 * ============================================================================
 */

class MindStoneGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;

    this.currentRound = 1;
    this.totalRounds = 3;
    this.score = 0;
    this.strikesLeft = 3;
    this.maxStrikes = 3;
    this.isLockedOut = false;

    this.nodes = [
      { id: 0, label: 'AGAMOTTO', symbol: '✦', key: '1', color: '#ffd700', angle: -Math.PI / 2 },
      { id: 1, label: 'MIRROR', symbol: '◈', key: '2', color: '#00e5ff', angle: -Math.PI / 6 },
      { id: 2, label: 'CRIMSON', symbol: '⬡', key: '3', color: '#ff2a6d', angle: Math.PI / 6 },
      { id: 3, label: 'WINDS', symbol: '✿', key: '4', color: '#00ff9d', angle: Math.PI / 2 },
      { id: 4, label: 'SERAPHIM', symbol: '★', key: '5', color: '#c084fc', angle: 5 * Math.PI / 6 },
      { id: 5, label: 'CYTTORAK', symbol: '👁', key: '6', color: '#ff8800', angle: -5 * Math.PI / 6 }
    ];

    this.roundSequences = [
      [0, 2, 1],
      [1, 4, 0, 3],
      [0, 3, 5, 2, 4]
    ];

    this.activeSequence = [];
    this.roundRotationDir = 'CW';
    this.playerInputIndex = 0;
    this.isDemonstrating = false;
    this.playbackTimer = null;

    this.activeNodeId = null;
    this.activeNodeGlow = 0;
    this.hoverNodeId = null;
    this.mandalaAngle = 0;
    this.outerRingAngle = 0;
    this.shockwaves = [];

    this.keydownHandler = null;
    this.resizeHandler = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.currentRound = 1;
    this.score = 0;
    this.strikesLeft = this.maxStrikes;
    this.isLockedOut = false;

    this.renderDOM();
    this.setupListeners();
    this.startLoop();
    this.startRound(1);
  }

  retry() {
    this.strikesLeft = this.maxStrikes;
    this.isLockedOut = false;
    this.startRound(this.currentRound);
  }

  cleanUp() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.playbackTimer) {
      clearTimeout(this.playbackTimer);
      this.playbackTimer = null;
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

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="mind-stage-wrapper">
        <div class="mind-game-top-bar">
          <div class="mind-hero-badge">
            <img src="assets/images/characters/doctor_strange.png" alt="Doctor Strange" class="mind-hero-thumb">
            <div>
              <div class="mind-hero-name">DOCTOR STRANGE / SYMBOL MEMORY</div>
              <div class="mind-hero-sub" id="mind-briefing-text">"Watch the glowing symbols light up, then click them in the exact same order!"</div>
            </div>
          </div>

          <div class="mind-metrics-group">
            <div class="mind-metric-box">
              <span class="mind-metric-label">ROUND</span>
              <span class="mind-metric-val glow-text-gold" id="mind-round-val">1 / 3</span>
            </div>
            <div class="mind-metric-box">
              <span class="mind-metric-label">LIVES</span>
              <span class="mind-metric-val glow-text-rose" id="mind-strikes-val">❤️❤️❤️</span>
            </div>
            <div class="mind-metric-box">
              <span class="mind-metric-label">ORDER</span>
              <div class="mind-progress-pips" id="mind-progress-pips"></div>
            </div>
            <div class="mind-metric-box">
              <span class="mind-metric-label">SCORE</span>
              <span class="mind-metric-val glow-text-cyan" id="mind-score-val">+0</span>
            </div>
            <button id="btn-mind-replay" class="hud-btn-hint" title="Watch the pattern again">
              👁 WATCH AGAIN
            </button>
          </div>
        </div>

        <div class="mind-canvas-container" id="mind-canvas-container">
          <canvas id="mind-nav-canvas"></canvas>

          <div class="mind-status-banner" id="mind-status-banner">
            <span class="mind-banner-icon">👁</span>
            <span class="mind-banner-text" id="mind-banner-text">GET READY — WATCH THE SYMBOLS...</span>
          </div>
        </div>

        <div class="mind-rune-bar" id="mind-rune-bar"></div>
      </div>
    `;

    this.canvas = document.getElementById('mind-nav-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();
    this.renderRuneButtons();

    document.getElementById('btn-mind-replay')?.addEventListener('click', () => this.triggerSequenceReplay());
  }

  renderRuneButtons() {
    const bar = document.getElementById('mind-rune-bar');
    if (!bar) return;
    bar.innerHTML = this.nodes.map(n => `
      <button class="mind-rune-btn" id="rune-btn-${n.id}" data-id="${n.id}" style="--rune-color:${n.color};" title="${n.label} (Press ${n.key})">
        <span class="rune-glyph">${n.symbol}</span>
        <span class="rune-label">${n.label}</span>
        <span class="rune-shortcut">[${n.key}]</span>
      </button>
    `).join('');

    this.nodes.forEach(n => {
      document.getElementById(`rune-btn-${n.id}`)?.addEventListener('click', (e) => {
        e.preventDefault();
        this.handlePlayerInput(n.id);
      });
    });
  }

  resizeCanvas() {
    const box = document.getElementById('mind-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.62) || 460;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    this.keydownHandler = (e) => {
      if (window.gameManager?.isPaused) return;
      const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4, '6': 5 };
      if (e.key in keyMap) {
        this.handlePlayerInput(keyMap[e.key]);
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    this.canvas?.addEventListener('click', (e) => {
      if (window.gameManager?.isPaused) return;
      const rect = this.canvas.getBoundingClientRect();
      const clickedNode = this.getNodeAtCoords(e.clientX - rect.left, e.clientY - rect.top);
      if (clickedNode !== null) this.handlePlayerInput(clickedNode);
    });

    this.canvas?.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.hoverNodeId = this.getNodeAtCoords(e.clientX - rect.left, e.clientY - rect.top);
    });
  }

  getNodeAtCoords(x, y) {
    if (!this.canvas) return null;
    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    const radius = Math.min(cx, cy) * 0.60;
    for (const node of this.nodes) {
      const nx = cx + Math.cos(node.angle) * radius;
      const ny = cy + Math.sin(node.angle) * radius;
      if (Math.hypot(x - nx, y - ny) <= 42) return node.id;
    }
    return null;
  }

  startRound(roundNum) {
    this.currentRound = roundNum;
    this.activeSequence = [...this.roundSequences[roundNum - 1]];
    this.playerInputIndex = 0;

    const rVal = document.getElementById('mind-round-val');
    const ind = document.getElementById('game-stage-indicator');
    if (rVal) rVal.textContent = `${roundNum} / ${this.totalRounds}`;
    if (ind) ind.textContent = `ROUND ${roundNum} / ${this.totalRounds} (${this.activeSequence.length} RUNES)`;

    this.updateStrikesUI();
    this.renderProgressPips();
    this.playSequenceDemonstration();
  }

  updateStrikesUI() {
    const el = document.getElementById('mind-strikes-val');
    if (el) {
      el.textContent = '❤️'.repeat(Math.max(0, this.strikesLeft)) + '🖤'.repeat(Math.max(0, this.maxStrikes - this.strikesLeft));
    }
    window.gameManager?.updateTelemetry({ accuracy: Math.round((this.strikesLeft / this.maxStrikes) * 100) });
  }

  renderProgressPips() {
    const container = document.getElementById('mind-progress-pips');
    if (!container) return;
    container.innerHTML = this.activeSequence.map((_, idx) => {
      const isDone = idx < this.playerInputIndex;
      const isCurrent = idx === this.playerInputIndex && !this.isDemonstrating;
      return `<div class="mind-pip ${isDone ? 'pip-done' : ''} ${isCurrent ? 'pip-current' : ''}"></div>`;
    }).join('');
  }

  playSequenceDemonstration() {
    if (this.playbackTimer) clearTimeout(this.playbackTimer);
    this.isDemonstrating = true;
    this.playerInputIndex = 0;
    this.renderProgressPips();

    const bannerText = document.getElementById('mind-banner-text');
    if (bannerText) {
      bannerText.textContent = 'GET READY — WATCH THE SYMBOLS...';
      bannerText.style.color = '#ffd700';
    }

    let step = 0;
    const playNext = () => {
      if (this.isLockedOut) return;
      const modal = document.getElementById('modal-hero-briefing');
      if ((modal && !modal.classList.contains('hidden')) || window.gameManager?.isPaused) {
        this.playbackTimer = setTimeout(playNext, 300);
        return;
      }

      if (step === 0 && bannerText) {
        bannerText.textContent = 'WATCH THE GLOWING SYMBOLS...';
      }

      if (step >= this.activeSequence.length) {
        this.playbackTimer = setTimeout(() => {
          this.isDemonstrating = false;
          this.activeNodeId = null;
          if (bannerText) {
            bannerText.textContent = 'YOUR TURN: CLICK THE SYMBOLS IN ORDER!';
            bannerText.style.color = '#00ff9d';
          }
          this.renderProgressPips();
        }, 400);
        return;
      }

      this.triggerNodeActivation(this.activeSequence[step]);
      step++;
      this.playbackTimer = setTimeout(playNext, 680);
    };

    // Wait 2 seconds so kids can get familiar with the UI before glowing starts
    this.playbackTimer = setTimeout(playNext, 2000);
  }

  triggerSequenceReplay() {
    if (window.gameManager?.isPaused || this.isDemonstrating || this.isLockedOut) return;
    if (window.soundEngine?.playHover) window.soundEngine.playHover();
    this.playSequenceDemonstration();
  }

  triggerNodeActivation(nodeId) {
    this.activeNodeId = nodeId;
    this.activeNodeGlow = 1.0;
    const node = this.nodes[nodeId];

    if (window.soundEngine?.playRuneTone) window.soundEngine.playRuneTone(nodeId);

    if (this.canvas) {
      const cx = this.canvas.width / 2;
      const cy = this.canvas.height / 2;
      const radius = Math.min(cx, cy) * 0.60;
      const nx = cx + Math.cos(node.angle) * radius;
      const ny = cy + Math.sin(node.angle) * radius;
      this.shockwaves.push({ x: nx, y: ny, r: 10, color: node.color, alpha: 1.0 });
    }

    const btn = document.getElementById(`rune-btn-${nodeId}`);
    if (btn) {
      btn.classList.add('rune-active');
      setTimeout(() => btn.classList.remove('rune-active'), 360);
    }
  }

  handlePlayerInput(nodeId) {
    if (window.gameManager?.isPaused || this.isDemonstrating || this.isLockedOut) return;

    const expectedNodeId = this.activeSequence[this.playerInputIndex];
    this.triggerNodeActivation(nodeId);

    if (nodeId === expectedNodeId) {
      this.playerInputIndex++;
      this.score += 200;
      this.updateScoreUI();
      this.renderProgressPips();

      if (this.playerInputIndex >= this.activeSequence.length) {
        this.onRoundSuccess();
      }
    } else {
      this.handleStrike('Wrong symbol!');
    }
  }

  handleStrike(msg) {
    this.strikesLeft--;
    this.updateStrikesUI();
    if (window.soundEngine?.playError) window.soundEngine.playError();
    window.gameManager?.shakeScreen(300, 'medium');
    window.gameManager?.triggerHeroReaction('hurt', `"STRANGE: ${msg}"`);

    if (this.strikesLeft <= 0) {
      this.isLockedOut = true;
      this.cleanUp();
      if (this.onFail) this.onFail('You ran out of lives! Try watching the pattern again.');
      return;
    }

    const bannerText = document.getElementById('mind-banner-text');
    if (bannerText) {
      bannerText.textContent = `${msg} (${this.strikesLeft} LIVES LEFT) — WATCH AGAIN...`;
      bannerText.style.color = '#ff3b5c';
    }
    this.isDemonstrating = true;
    this.playbackTimer = setTimeout(() => this.playSequenceDemonstration(), 1000);
  }

  onRoundSuccess() {
    this.score += 500;
    this.updateScoreUI();
    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.triggerHeroReaction('score', '"STRANGE: Great memory!"');

    const bannerText = document.getElementById('mind-banner-text');
    if (bannerText) {
      bannerText.textContent = '★ ROUND COMPLETE! ★';
      bannerText.style.color = '#10b981';
    }

    if (this.currentRound < this.totalRounds) {
      setTimeout(() => this.startRound(this.currentRound + 1), 1000);
    } else {
      setTimeout(() => {
        this.cleanUp();
        if (this.onComplete) this.onComplete(this.score);
      }, 1100);
    }
  }

  updateScoreUI() {
    const el = document.getElementById('mind-score-val');
    if (el) el.textContent = `+${this.score}`;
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
    this.mandalaAngle = (this.mandalaAngle + 0.006) % (Math.PI * 2);
    this.outerRingAngle = (this.outerRingAngle + 0.012) % (Math.PI * 2);

    if (this.activeNodeGlow > 0) this.activeNodeGlow -= 0.04;
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += 2.6;
      sw.alpha -= 0.04;
      if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const ringRadius = Math.min(cx, cy) * 0.60;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.outerRingAngle);
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius + 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.mandalaAngle);
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, ringRadius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 40);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.35, '#ffd700');
    coreGrad.addColorStop(0.85, '#d97706');
    coreGrad.addColorStop(1, 'rgba(120, 53, 15, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 20px serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', cx, cy);

    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const node of this.nodes) {
      const nx = cx + Math.cos(node.angle) * ringRadius;
      const ny = cy + Math.sin(node.angle) * ringRadius;
      const isHovered = this.hoverNodeId === node.id;
      const isActive = this.activeNodeId === node.id && this.activeNodeGlow > 0;
      const nodeR = 30 + (isActive ? 8 : (isHovered ? 4 : 0));

      ctx.strokeStyle = isActive ? node.color : 'rgba(255, 215, 0, 0.18)';
      ctx.lineWidth = isActive ? 2.5 : 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.save();
      if (isActive) {
        ctx.shadowColor = node.color;
        ctx.shadowBlur = 24;
      }
      ctx.fillStyle = isActive ? node.color : 'rgba(18, 26, 58, 0.94)';
      ctx.beginPath();
      ctx.arc(nx, ny, nodeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = node.color;
      ctx.lineWidth = isActive ? 3.5 : 2;
      ctx.stroke();

      ctx.font = `${isActive ? 'bold 22px' : '18px'} var(--font-display), sans-serif`;
      ctx.fillStyle = isActive ? '#0d1326' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.symbol, nx, ny - 2);

      ctx.font = 'bold 10px var(--font-mono)';
      ctx.fillStyle = node.color;
      ctx.fillText(`[${node.key}] ${node.label}`, nx, ny + nodeR + 13);
      ctx.restore();
    }
  }
}

window.mindStoneGame = new MindStoneGame();
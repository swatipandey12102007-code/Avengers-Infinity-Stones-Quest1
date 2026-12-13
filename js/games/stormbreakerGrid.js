/**
 * ============================================================================
 * STAGE 7: THOR PROTOCOL — "BIFROST CIRCUIT OVERCHARGE"
 * 6x6 Cosmic Grid Pipe/Node Routing Puzzle (3 Planetary Relays + Countdown)
 *
 * Features:
 * - Rotate Bifrost conduit tiles on a 6x6 cosmic grid to route divine
 *   lightning from Stormbreaker simultaneously to all 3 planetary relays:
 *   Midgard (0,5), Asgard (3,5), and Nidavellir (5,2).
 * - Real-time BFS conductivity calculation & countdown clock (75s).
 * - Strict Failure Gate: Countdown hitting 00s triggers onFail.
 * ============================================================================
 */

class StormbreakerGridGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;

    this.currentLevel = 1;
    this.totalLevels = 1;
    this.score = 0;
    this.timeLeft = 75;
    this.movesLeft = 99; // Compatibility property
    this.timerInterval = null;
    this.isCompleted = false;
    this.isLockedOut = false;

    this.cols = 6;
    this.rows = 6;
    this.grid = [];
    this.generatorPos = { r: 2, c: 0 };
    this.relayPositions = [
      { r: 0, c: 5, name: 'MIDGARD' },
      { r: 3, c: 5, name: 'ASGARD' },
      { r: 5, c: 2, name: 'NIDAVELLIR' }
    ];

    // 100% BFS-verified 6x6 Grid (scrambled initial rotations; solution verified)
    this.baseLayout = [
      [
        { type: 'corner', rot: 2, solRot: 1 },
        { type: 'line', rot: 0, solRot: 1 },
        { type: 'obstacle', rot: 0, solRot: 0 },
        { type: 'corner', rot: 1, solRot: 2 },
        { type: 'corner', rot: 0, solRot: 1 },
        { type: 'relay', rot: 0, solRot: 0, relayName: 'MIDGARD' }
      ],
      [
        { type: 'line', rot: 1, solRot: 0 },
        { type: 'obstacle', rot: 0, solRot: 0 },
        { type: 'line', rot: 1, solRot: 0 },
        { type: 'obstacle', rot: 0, solRot: 0 },
        { type: 'line', rot: 1, solRot: 0 },
        { type: 'line', rot: 0, solRot: 0 }
      ],
      [
        { type: 'generator', rot: 0, solRot: 0, isStart: true },
        { type: 'line', rot: 0, solRot: 1 },
        { type: 't-junction', rot: 0, solRot: 2 },
        { type: 'line', rot: 0, solRot: 1 },
        { type: 't-junction', rot: 1, solRot: 3 },
        { type: 'corner', rot: 0, solRot: 2 }
      ],
      [
        { type: 'corner', rot: 1, solRot: 0 },
        { type: 'obstacle', rot: 0, solRot: 0 },
        { type: 'line', rot: 1, solRot: 0 },
        { type: 'obstacle', rot: 0, solRot: 0 },
        { type: 'corner', rot: 2, solRot: 0 },
        { type: 'relay', rot: 0, solRot: 0, relayName: 'ASGARD' }
      ],
      [
        { type: 'line', rot: 1, solRot: 0 },
        { type: 'corner', rot: 2, solRot: 1 },
        { type: 'line', rot: 1, solRot: 0 },
        { type: 'line', rot: 0, solRot: 1 },
        { type: 'obstacle', rot: 0, solRot: 0 },
        { type: 'line', rot: 1, solRot: 0 }
      ],
      [
        { type: 'corner', rot: 1, solRot: 0 },
        { type: 'line', rot: 0, solRot: 1 },
        { type: 'relay', rot: 0, solRot: 0, relayName: 'NIDAVELLIR' },
        { type: 'corner', rot: 0, solRot: 3 },
        { type: 'line', rot: 0, solRot: 1 },
        { type: 'corner', rot: 2, solRot: 3 }
      ]
    ];
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.currentLevel = 1;
    this.score = 0;
    this.timeLeft = 75;
    this.movesLeft = 25; // Legacy compatibility
    this.isCompleted = false;
    this.isLockedOut = false;

    this.initLevel(1);
    this.startTimer();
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
    this.isCompleted = false;
  }

  initLevel() {
    this.cols = 6;
    this.rows = 6;
    this.grid = this.baseLayout.map(row => row.map(cell => ({
      ...cell,
      powered: false
    })));

    this.renderDOM();
    this.calculatePowerFlow();
    this.updateGridDOM();

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = '6x6 PIPE GRID';

    window.gameManager?.updateHeroCompanion('stormbreaker', 'ready', '"THOR: Click pipe tiles to turn them and power all 3 stations!"');
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (this.isCompleted || this.isLockedOut) return;

      this.timeLeft--;
      const tEl = document.getElementById('grid-timer-val');
      if (tEl) {
        tEl.textContent = `${this.timeLeft}s`;
        tEl.style.color = this.timeLeft <= 15 ? '#ff3b5c' : '#fbbf24';
      }

      if (this.timeLeft <= 0) {
        this.isLockedOut = true;
        this.cleanUp();
        if (this.onFail) this.onFail('Time ran out! Try turning the pipes faster.');
      }
    }, 1000);
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="grid-stage-wrapper">
        <div class="power-game-top-bar">
          <div class="power-hero-badge">
            <img src="assets/images/characters/thor.png" alt="Thor" class="power-hero-thumb">
            <div>
              <div class="power-hero-name">THOR / CONNECT POWER PIPES</div>
              <div class="power-hero-sub" id="grid-briefing-text">"Click the pipe tiles to turn them and connect lightning to all 3 stations!"</div>
            </div>
          </div>

          <div class="power-metrics-group">
            <div class="power-metric-box">
              <span class="power-metric-label">TIME LEFT</span>
              <span class="power-metric-val glow-text-gold" id="grid-timer-val">${this.timeLeft}s</span>
            </div>
            <div class="power-metric-box">
              <span class="power-metric-label">STATIONS ON</span>
              <span class="power-combo-pill" id="grid-status-pill">0 / 3 ON</span>
            </div>
            <div class="power-metric-box">
              <span class="power-metric-label">SCORE</span>
              <span class="power-metric-val glow-text-purple" id="grid-score-val">+${this.score}</span>
            </div>
            <button id="btn-grid-hint" class="hud-btn-hint" title="Fix one pipe tile automatically">
              ⚡ HINT
            </button>
          </div>
        </div>

        <div class="grid-workspace-area">
          <div class="grid-board-frame grid-6x6" id="grid-board-frame" style="--cols: 6; --rows: 6;"></div>
        </div>
      </div>
    `;

    document.getElementById('btn-grid-hint')?.addEventListener('click', () => this.triggerThorHint());
  }

  updateGridDOM() {
    const frame = document.getElementById('grid-board-frame');
    if (!frame) return;

    let html = '';
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        const isFixed = cell.type === 'obstacle' || cell.type === 'generator' || cell.type === 'relay';
        const classes = [
          'grid-node-cell',
          cell.type === 'obstacle' ? 'node-obstacle' : (isFixed ? 'node-endpoint' : 'node-interactive'),
          cell.powered ? 'node-powered' : '',
          cell.type === 'generator' ? 'node-generator' : '',
          cell.type === 'relay' ? 'node-stormbreaker' : ''
        ].filter(Boolean).join(' ');

        html += `
          <div class="${classes}" data-r="${r}" data-c="${c}" style="transform: rotate(${cell.rot * 90}deg);">
            ${this.getNodeVisualHTML(cell)}
          </div>
        `;
      }
    }
    frame.innerHTML = html;

    frame.querySelectorAll('.node-interactive').forEach(el => {
      el.addEventListener('click', () => {
        if (this.isCompleted || this.isLockedOut) return;
        const r = parseInt(el.getAttribute('data-r'), 10);
        const c = parseInt(el.getAttribute('data-c'), 10);
        this.rotateNode(r, c);
      });
    });
  }

  getNodeVisualHTML(cell) {
    if (cell.type === 'obstacle') return '<div class="node-icon-obstacle">⛔</div>';
    if (cell.type === 'generator') {
      return `
        <div class="conduit-svg-wrap">
          <svg viewBox="0 0 60 60" class="conduit-svg">
            <circle cx="30" cy="30" r="15" fill="#00e5ff" />
            <line x1="0" y1="30" x2="60" y2="30" stroke="#00e5ff" stroke-width="7"/>
            <line x1="30" y1="0" x2="30" y2="60" stroke="#00e5ff" stroke-width="7"/>
          </svg>
          <span class="node-special-label" style="color:#ffffff;">🔨 GEN</span>
        </div>
      `;
    }
    if (cell.type === 'relay') {
      const col = cell.powered ? '#10b981' : '#a855f7';
      return `
        <div class="conduit-svg-wrap">
          <svg viewBox="0 0 60 60" class="conduit-svg">
            <circle cx="30" cy="30" r="16" fill="${col}" />
            <line x1="0" y1="30" x2="60" y2="30" stroke="${col}" stroke-width="6"/>
            <line x1="30" y1="0" x2="30" y2="60" stroke="${col}" stroke-width="6"/>
          </svg>
          <span class="node-special-label" style="color:#fde047;">${cell.relayName}</span>
        </div>
      `;
    }

    const color = cell.powered ? '#00e5ff' : '#64748b';
    if (cell.type === 'line') {
      return `<svg viewBox="0 0 60 60" class="conduit-svg"><line x1="30" y1="0" x2="30" y2="60" stroke="${color}" stroke-width="8" stroke-linecap="round"/></svg>`;
    }
    if (cell.type === 'corner') {
      return `<svg viewBox="0 0 60 60" class="conduit-svg"><path d="M30,0 L30,30 L60,30" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (cell.type === 't-junction') {
      return `<svg viewBox="0 0 60 60" class="conduit-svg"><line x1="0" y1="30" x2="60" y2="30" stroke="${color}" stroke-width="8" stroke-linecap="round"/><line x1="30" y1="30" x2="30" y2="0" stroke="${color}" stroke-width="8" stroke-linecap="round"/></svg>`;
    }
    if (cell.type === 'cross') {
      return `<svg viewBox="0 0 60 60" class="conduit-svg"><line x1="0" y1="30" x2="60" y2="30" stroke="${color}" stroke-width="8" stroke-linecap="round"/><line x1="30" y1="0" x2="30" y2="60" stroke="${color}" stroke-width="8" stroke-linecap="round"/></svg>`;
    }
    return '';
  }

  rotateNode(r, c) {
    const cell = this.grid[r][c];
    if (!cell || cell.type === 'obstacle' || cell.type === 'generator' || cell.type === 'relay') return;

    cell.rot = (cell.rot + 1) % 4;
    if (window.soundEngine?.playClick) window.soundEngine.playClick();

    const poweredRelays = this.calculatePowerFlow();
    this.updateGridDOM();

    if (poweredRelays === this.relayPositions.length) {
      this.onLevelCompleted();
    }
  }

  getOpenDirections(cell) {
    if (cell.type === 'obstacle') return [false, false, false, false];
    if (cell.type === 'generator' || cell.type === 'relay') return [true, true, true, true];
    let base = [false, false, false, false];
    if (cell.type === 'line') base = [true, false, true, false];
    else if (cell.type === 'corner') base = [true, true, false, false];
    else if (cell.type === 't-junction') base = [true, true, false, true];
    else if (cell.type === 'cross') base = [true, true, true, true];

    const shift = cell.rot % 4;
    const rotated = [false, false, false, false];
    for (let i = 0; i < 4; i++) rotated[(i + shift) % 4] = base[i];
    return rotated;
  }

  calculatePowerFlow() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.grid[r][c].powered = false;
      }
    }

    const queue = [{ r: this.generatorPos.r, c: this.generatorPos.c }];
    this.grid[this.generatorPos.r][this.generatorPos.c].powered = true;

    const dr = [-1, 0, 1, 0];
    const dc = [0, 1, 0, -1];
    const opp = [2, 3, 0, 1];

    while (queue.length > 0) {
      const curr = queue.shift();
      const currOpen = this.getOpenDirections(this.grid[curr.r][curr.c]);
      for (let d = 0; d < 4; d++) {
        if (!currOpen[d]) continue;
        const nr = curr.r + dr[d];
        const nc = curr.c + dc[d];
        if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols) continue;
        const neighbor = this.grid[nr][nc];
        if (neighbor.powered || neighbor.type === 'obstacle') continue;
        if (this.getOpenDirections(neighbor)[opp[d]]) {
          neighbor.powered = true;
          queue.push({ r: nr, c: nc });
        }
      }
    }

    const relaysPowered = this.relayPositions.filter(rp => this.grid[rp.r][rp.c].powered).length;
    const pill = document.getElementById('grid-status-pill');
    if (pill) {
      pill.textContent = `${relaysPowered} / 3 ON`;
      pill.style.background = relaysPowered === 3 ? 'rgba(16, 185, 129, 0.35)' : 'rgba(168, 85, 247, 0.25)';
    }
    window.gameManager?.updateTelemetry({ accuracy: Math.round((relaysPowered / 3) * 100) });
    return relaysPowered;
  }

  triggerThorHint() {
    if (this.isCompleted || this.isLockedOut) return;
    if (window.soundEngine?.playThunder) window.soundEngine.playThunder();

    // Auto-align one misaligned key path tile
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.type !== 'obstacle' && cell.type !== 'generator' && cell.type !== 'relay') {
          const validMatch = cell.type === 'line' ? (cell.rot % 2 === cell.solRot % 2) : (cell.rot === cell.solRot);
          if (!validMatch) {
            cell.rot = cell.solRot;
            const relaysPowered = this.calculatePowerFlow();
            this.updateGridDOM();
            window.gameManager?.showFloatingText(`⚡ FIXED TILE (${r + 1},${c + 1})!`, window.innerWidth / 2, window.innerHeight / 2, '#ffd700');
            if (relaysPowered === 3) this.onLevelCompleted();
            return;
          }
        }
      }
    }
  }

  onLevelCompleted() {
    this.isCompleted = true;
    this.cleanUp();
    const pts = 700 + this.timeLeft * 15;
    this.score += pts;
    const scoreEl = document.getElementById('grid-score-val');
    if (scoreEl) scoreEl.textContent = `+${this.score}`;

    if (window.soundEngine?.playThunder) window.soundEngine.playThunder();
    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.shakeScreen(350, 'medium');
    window.gameManager?.showFloatingText(`★ ALL 3 STATIONS POWERED! +${pts}`, window.innerWidth / 2, window.innerHeight / 2, '#00e5ff');

    setTimeout(() => {
      if (this.onComplete) this.onComplete(this.score);
    }, 1250);
  }
}

window.stormbreakerGridGame = new StormbreakerGridGame();

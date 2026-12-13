/**
 * ============================================================================
 * STAGE 3: STARK PROTOCOL — "POWER WIRE CONNECT"
 * 5x5 Color Flow Puzzle (Iron Man / JARVIS)
 * ============================================================================
 */

class InfinityCodebreakerGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;
    this.timerInterval = null;

    this.gridSize = 5;
    this.score = 0;
    this.timeLeft = 90;
    this.isSolved = false;
    this.isLockedOut = false;

    this.pairs = [
      {
        id: 'blue',
        name: 'Blue',
        color: '#00e5ff',
        start: { r: 0, c: 0 },
        end: { r: 2, c: 1 },
        solution: [
          { r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 },
          { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 1 }
        ]
      },
      {
        id: 'gold',
        name: 'Gold',
        color: '#ffd700',
        start: { r: 0, c: 3 },
        end: { r: 3, c: 1 },
        solution: [
          { r: 0, c: 3 }, { r: 1, c: 3 }, { r: 2, c: 3 },
          { r: 3, c: 3 }, { r: 3, c: 2 }, { r: 3, c: 1 }
        ]
      },
      {
        id: 'pink',
        name: 'Pink',
        color: '#ff2a6d',
        start: { r: 0, c: 4 },
        end: { r: 4, c: 3 },
        solution: [
          { r: 0, c: 4 }, { r: 1, c: 4 }, { r: 2, c: 4 },
          { r: 3, c: 4 }, { r: 4, c: 4 }, { r: 4, c: 3 }
        ]
      },
      {
        id: 'green',
        name: 'Green',
        color: '#00ff9d',
        start: { r: 1, c: 1 },
        end: { r: 4, c: 2 },
        solution: [
          { r: 1, c: 1 }, { r: 1, c: 0 }, { r: 2, c: 0 },
          { r: 3, c: 0 }, { r: 4, c: 0 }, { r: 4, c: 1 }, { r: 4, c: 2 }
        ]
      }
    ];

    this.paths = {};
    this.activeColor = null;
    this.isDragging = false;
    this.hoverCell = null;

    this.resizeHandler = null;
    this.windowMouseUp = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.score = 0;
    this.timeLeft = 90;
    this.isSolved = false;
    this.isLockedOut = false;
    this.activeColor = null;
    this.isDragging = false;
    this.resetPaths();

    this.renderDOM();
    this.setupListeners();
    this.startTimer();
    this.startLoop();

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = 'WIRES 0 / 4';

    window.gameManager?.updateHeroCompanion(
      'codebreaker',
      'ready',
      '"JARVIS: Drag from a colored dot to its matching dot. Do not cross wires!"'
    );
    window.gameManager?.updateTelemetry({ accuracy: 100 });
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
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.windowMouseUp) {
      window.removeEventListener('mouseup', this.windowMouseUp);
      window.removeEventListener('touchend', this.windowMouseUp);
      this.windowMouseUp = null;
    }
  }

  resetPaths() {
    this.paths = {};
    for (const p of this.pairs) {
      this.paths[p.id] = [];
    }
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="codebreaker-stage-wrapper">
        <div class="thanos-game-top-bar" style="border-bottom-color: rgba(56, 189, 248, 0.4);">
          <div class="thanos-hero-badge">
            <img src="assets/images/characters/ironman.png" alt="Iron Man" class="thanos-hero-thumb" style="border-color:#38bdf8; box-shadow:0 0 15px rgba(56,189,248,0.5);">
            <div>
              <div class="thanos-hero-name">TONY STARK / POWER WIRE CONNECT</div>
              <div class="thanos-hero-sub" id="wire-briefing-text">"Drag between matching colored dots to connect all 4 wires!"</div>
            </div>
          </div>

          <div class="thanos-metrics-group">
            <div class="thanos-metric-box">
              <span class="thanos-metric-label">CONNECTED</span>
              <span class="thanos-metric-val glow-text-emerald" id="wire-count-val">0 / 4</span>
            </div>
            <div class="thanos-metric-box">
              <span class="thanos-metric-label">TIME LEFT</span>
              <span class="thanos-metric-val glow-text-cyan" id="wire-timer-val">90s</span>
            </div>
            <div class="thanos-metric-box">
              <span class="thanos-metric-label">SCORE</span>
              <span class="thanos-metric-val glow-text-gold" id="wire-score-val">+0</span>
            </div>
            <button id="btn-wire-reset" class="hud-btn-hint" style="background:rgba(255,255,255,0.08); border-color:rgba(255,255,255,0.25); color:#e2e8f0;" title="Clear all wires">
              ↺ CLEAR WIRES
            </button>
            <button id="btn-wire-hint" class="hud-btn-hint" title="Connect one color wire for you">
              💡 HINT
            </button>
          </div>
        </div>

        <div class="soul-canvas-container" id="wire-canvas-container">
          <canvas id="wire-connect-canvas"></canvas>
        </div>

        <div class="soul-controls-footer">
          <span>⚡ HOW TO PLAY:</span> Click and drag from a colored dot to its matching dot • Wires cannot cross!
        </div>
      </div>
    `;

    this.canvas = document.getElementById('wire-connect-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();

    document.getElementById('btn-wire-reset')?.addEventListener('click', () => {
      if (this.isSolved || this.isLockedOut) return;
      this.resetPaths();
      this.activeColor = null;
      if (window.soundEngine?.playClick) window.soundEngine.playClick();
      this.updateHUD();
    });

    document.getElementById('btn-wire-hint')?.addEventListener('click', () => this.triggerHint());
  }

  resizeCanvas() {
    const box = document.getElementById('wire-canvas-container');
    if (!this.canvas) return;
    const w = (box && box.clientWidth > 100) ? box.clientWidth : (this.container?.clientWidth || window.innerWidth) || 900;
    const h = (box && box.clientHeight > 100) ? box.clientHeight : (this.container?.clientHeight || window.innerHeight * 0.62) || 460;
    this.canvas.width = Math.max(w, 480);
    this.canvas.height = Math.max(h, 280);
  }

  getGridMetrics() {
    if (!this.canvas) return null;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const pad = 24;
    const cellSize = Math.min(Math.floor((w - pad * 2) / this.gridSize), Math.floor((h - pad * 2) / this.gridSize), 86);
    const boardSize = cellSize * this.gridSize;
    return {
      cellSize,
      startX: Math.floor((w - boardSize) / 2),
      startY: Math.floor((h - boardSize) / 2),
      boardSize
    };
  }

  getCellFromCoords(clientX, clientY) {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / (rect.width || this.canvas.width);
    const scaleY = this.canvas.height / (rect.height || this.canvas.height);
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const m = this.getGridMetrics();
    if (!m) return null;
    const pad = 28;
    if (x < m.startX - pad || x > m.startX + m.boardSize + pad || y < m.startY - pad || y > m.startY + m.boardSize + pad) {
      return null;
    }
    const c = Math.max(0, Math.min(this.gridSize - 1, Math.floor((x - m.startX) / m.cellSize)));
    const r = Math.max(0, Math.min(this.gridSize - 1, Math.floor((y - m.startY) / m.cellSize)));
    return { r, c };
  }

  setupListeners() {
    this.resizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeHandler);

    const onStart = (clientX, clientY) => {
      if (this.isSolved || this.isLockedOut) return;
      const cell = this.getCellFromCoords(clientX, clientY);
      if (!cell) return;
      this.handlePointerStart(cell);
    };

    const onMove = (clientX, clientY) => {
      const cell = this.getCellFromCoords(clientX, clientY);
      this.hoverCell = cell;
      if (this.isDragging && cell && !this.isSolved && !this.isLockedOut) {
        this.handlePointerMove(cell);
      }
    };

    this.windowMouseUp = () => {
      this.isDragging = false;
    };
    window.addEventListener('mouseup', this.windowMouseUp);
    window.addEventListener('touchend', this.windowMouseUp);

    if (this.canvas) {
      this.canvas.addEventListener('mousedown', (e) => onStart(e.clientX, e.clientY));
      this.canvas.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
      this.canvas.addEventListener('touchstart', (e) => {
        if (e.touches[0]) onStart(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }, { passive: false });
      this.canvas.addEventListener('touchmove', (e) => {
        if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }, { passive: false });
    }
  }

  getEndpointAt(r, c) {
    return this.pairs.find(p => (p.start.r === r && p.start.c === c) || (p.end.r === r && p.end.c === c)) || null;
  }

  isPairComplete(pairId) {
    const pair = this.pairs.find(p => p.id === pairId);
    const path = this.paths[pairId];
    if (!pair || !path || path.length < 2) return false;
    const first = path[0];
    const last = path[path.length - 1];
    const forward = (first.r === pair.start.r && first.c === pair.start.c && last.r === pair.end.r && last.c === pair.end.c);
    const backward = (first.r === pair.end.r && first.c === pair.end.c && last.r === pair.start.r && last.c === pair.start.c);
    return forward || backward;
  }

  handlePointerStart(cell) {
    const ep = this.getEndpointAt(cell.r, cell.c);
    if (ep) {
      this.activeColor = ep.id;
      this.paths[ep.id] = [{ r: cell.r, c: cell.c }];
      this.isDragging = true;
      if (window.soundEngine?.playClick) window.soundEngine.playClick();
      this.updateHUD();
      return;
    }

    for (const pair of this.pairs) {
      const idx = this.paths[pair.id].findIndex(pt => pt.r === cell.r && pt.c === cell.c);
      if (idx !== -1) {
        this.activeColor = pair.id;
        this.paths[pair.id] = this.paths[pair.id].slice(0, idx + 1);
        this.isDragging = true;
        if (window.soundEngine?.playClick) window.soundEngine.playClick();
        this.updateHUD();
        return;
      }
    }

    if (this.activeColor) {
      this.handlePointerMove(cell);
    }
  }

  handlePointerMove(cell) {
    if (!this.activeColor) return;
    const path = this.paths[this.activeColor];
    if (!path || path.length === 0) return;

    const last = path[path.length - 1];
    if (last.r === cell.r && last.c === cell.c) return;

    if (Math.abs(last.r - cell.r) + Math.abs(last.c - cell.c) !== 1) return;

    if (path.length >= 2) {
      const prev = path[path.length - 2];
      if (prev.r === cell.r && prev.c === cell.c) {
        path.pop();
        this.updateHUD();
        return;
      }
    }

    if (this.isPairComplete(this.activeColor)) return;

    if (path.some(pt => pt.r === cell.r && pt.c === cell.c)) return;

    const ep = this.getEndpointAt(cell.r, cell.c);
    if (ep && ep.id !== this.activeColor) return;

    for (const pair of this.pairs) {
      if (pair.id === this.activeColor) continue;
      const otherPath = this.paths[pair.id];
      const hitIdx = otherPath.findIndex(pt => pt.r === cell.r && pt.c === cell.c);
      if (hitIdx !== -1) {
        this.paths[pair.id] = otherPath.slice(0, hitIdx);
      }
    }

    path.push({ r: cell.r, c: cell.c });
    if (this.isPairComplete(this.activeColor)) {
      if (window.soundEngine?.playRuneTone) window.soundEngine.playRuneTone(2);
      this.isDragging = false;
    } else if (window.soundEngine?.playHover) {
      window.soundEngine.playHover();
    }

    this.updateHUD();
    this.checkWin();
  }

  triggerHint() {
    if (this.isSolved || this.isLockedOut) return;
    const incomplete = this.pairs.find(p => !this.isPairComplete(p.id));
    if (!incomplete) return;

    for (const cell of incomplete.solution) {
      for (const p of this.pairs) {
        if (p.id === incomplete.id) continue;
        const idx = this.paths[p.id].findIndex(pt => pt.r === cell.r && pt.c === cell.c);
        if (idx !== -1) {
          this.paths[p.id] = this.paths[p.id].slice(0, idx);
        }
      }
    }

    this.paths[incomplete.id] = incomplete.solution.map(pt => ({ ...pt }));
    if (window.soundEngine?.playTimeSync) window.soundEngine.playTimeSync();
    window.gameManager?.showFloatingText(`💡 ${incomplete.name.toUpperCase()} WIRE CONNECTED!`, window.innerWidth / 2, window.innerHeight / 2, incomplete.color);
    this.updateHUD();
    this.checkWin();
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (window.gameManager?.isPaused || this.isSolved || this.isLockedOut) return;

      this.timeLeft--;
      const tEl = document.getElementById('wire-timer-val');
      if (tEl) {
        tEl.textContent = `${this.timeLeft}s`;
        tEl.style.color = this.timeLeft <= 15 ? '#ff3b5c' : '#38bdf8';
      }

      if (this.timeLeft <= 0) {
        this.isLockedOut = true;
        this.cleanUp();
        if (this.onFail) this.onFail('Time ran out before all 4 wires were connected!');
      }
    }, 1000);
  }

  updateHUD() {
    const done = this.pairs.filter(p => this.isPairComplete(p.id)).length;
    const countEl = document.getElementById('wire-count-val');
    const scoreEl = document.getElementById('wire-score-val');
    const ind = document.getElementById('game-stage-indicator');

    if (countEl) countEl.textContent = `${done} / ${this.pairs.length}`;
    if (scoreEl) scoreEl.textContent = `+${this.score}`;
    if (ind) ind.textContent = `WIRES ${done} / ${this.pairs.length}`;

    window.gameManager?.updateTelemetry({ accuracy: Math.round((done / this.pairs.length) * 100) });
  }

  checkWin() {
    if (this.isSolved) return;
    if (this.pairs.every(p => this.isPairComplete(p.id))) {
      this.isSolved = true;
      this.cleanUp();
      const bonus = this.timeLeft * 12;
      this.score += 650 + bonus;
      this.updateHUD();

      if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
      window.gameManager?.shakeScreen(280, 'medium');
      window.gameManager?.showFloatingText(`★ ALL WIRES CONNECTED! +${this.score} ★`, window.innerWidth / 2, window.innerHeight / 2, '#00ff9d');

      setTimeout(() => {
        if (this.onComplete) this.onComplete(this.score);
      }, 1100);
    }
  }

  startLoop() {
    const loop = () => {
      this.render();
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const m = this.getGridMetrics();
    if (!m) return;

    ctx.save();
    ctx.fillStyle = 'rgba(13, 21, 52, 0.88)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(m.startX - 8, m.startY - 8, m.boardSize + 16, m.boardSize + 16, 16);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const x = m.startX + c * m.cellSize;
        const y = m.startY + r * m.cellSize;
        const isHover = this.hoverCell && this.hoverCell.r === r && this.hoverCell.c === c;

        ctx.fillStyle = isHover ? 'rgba(56, 189, 248, 0.16)' : 'rgba(20, 30, 70, 0.72)';
        ctx.fillRect(x + 2, y + 2, m.cellSize - 4, m.cellSize - 4);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 2, m.cellSize - 4, m.cellSize - 4);
      }
    }

    for (const pair of this.pairs) {
      const path = this.paths[pair.id];
      if (!path || path.length === 0) continue;

      ctx.save();
      ctx.fillStyle = `${pair.color}22`;
      for (const pt of path) {
        const cx = m.startX + pt.c * m.cellSize;
        const cy = m.startY + pt.r * m.cellSize;
        ctx.fillRect(cx + 3, cy + 3, m.cellSize - 6, m.cellSize - 6);
      }
      ctx.restore();

      if (path.length >= 2) {
        ctx.save();
        ctx.strokeStyle = pair.color;
        ctx.shadowColor = pair.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(10, m.cellSize * 0.24);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        path.forEach((pt, idx) => {
          const px = m.startX + pt.c * m.cellSize + m.cellSize / 2;
          const py = m.startY + pt.r * m.cellSize + m.cellSize / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const pair of this.pairs) {
      const isDone = this.isPairComplete(pair.id);
      for (const pt of [pair.start, pair.end]) {
        const px = m.startX + pt.c * m.cellSize + m.cellSize / 2;
        const py = m.startY + pt.r * m.cellSize + m.cellSize / 2;
        const dotR = m.cellSize * 0.28;

        ctx.save();
        ctx.fillStyle = pair.color;
        ctx.shadowColor = pair.color;
        ctx.shadowBlur = isDone ? 22 : 12;
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isDone ? 3 : 2;
        ctx.stroke();

        if (isDone) {
          ctx.fillStyle = '#0f172a';
          ctx.font = `bold ${Math.round(dotR * 1.1)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', px, py + 1);
        }
        ctx.restore();
      }
    }
  }
}

window.infinityCodebreakerGame = new InfinityCodebreakerGame();
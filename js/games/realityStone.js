/**
 * ============================================================================
 * STAGE 4: REALITY STONE — "SLIDE THE TILES (1 TO 8)"
 * Classic 3x3 Sliding Number Puzzle (Scarlet Witch)
 *
 * How to Play:
 * - Click any tile next to the empty space (or use Arrow keys) to slide it.
 * - Put the numbers 1 to 8 in order from top-left to bottom-right!
 * ============================================================================
 */

class RealityStoneGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;

    this.size = 3;
    this.solvedState = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    this.board = [...this.solvedState];
    this.moves = 0;
    this.timeLeft = 90;
    this.score = 0;
    this.timerInterval = null;
    this.isSolved = false;
    this.isLockedOut = false;
    this.hintIndex = null;
    this.keydownHandler = null;
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.moves = 0;
    this.timeLeft = 90;
    this.score = 0;
    this.isSolved = false;
    this.isLockedOut = false;
    this.hintIndex = null;

    this.scrambleBoard(14);
    this.renderDOM();
    this.setupListeners();
    this.startTimer();

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = 'PUZZLE 1 / 1';

    window.gameManager?.updateHeroCompanion(
      'reality',
      'ready',
      '"WANDA: Click a tile next to the empty space to slide it. Put 1 to 8 in order!"'
    );
    this.updateUI();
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
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
  }

  getNeighbors(idx) {
    const r = Math.floor(idx / this.size);
    const c = idx % this.size;
    const list = [];
    if (r > 0) list.push(idx - this.size);
    if (r < this.size - 1) list.push(idx + this.size);
    if (c > 0) list.push(idx - 1);
    if (c < this.size - 1) list.push(idx + 1);
    return list;
  }

  scrambleBoard(steps = 14) {
    this.board = [...this.solvedState];
    let emptyIdx = 8;
    let prevIdx = -1;

    for (let i = 0; i < steps; i++) {
      const neighbors = this.getNeighbors(emptyIdx).filter(n => n !== prevIdx);
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      this.board[emptyIdx] = this.board[pick];
      this.board[pick] = 0;
      prevIdx = emptyIdx;
      emptyIdx = pick;
    }

    // Ensure at least 4 tiles are out of place
    const correctCount = this.countCorrectTiles();
    if (correctCount > 5) {
      this.scrambleBoard(steps + 2);
    }
  }

  countCorrectTiles() {
    let count = 0;
    for (let i = 0; i < 8; i++) {
      if (this.board[i] === i + 1) count++;
    }
    return count;
  }

  isBoardSolved() {
    for (let i = 0; i < this.solvedState.length; i++) {
      if (this.board[i] !== this.solvedState[i]) return false;
    }
    return true;
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="reality-stage-wrapper">
        <div class="reality-top-bar">
          <div class="reality-hero-badge">
            <img src="assets/images/characters/scarlet_witch.png" alt="Scarlet Witch" class="reality-hero-thumb">
            <div>
              <div class="reality-hero-name">SCARLET WITCH / SLIDE THE TILES (1 TO 8)</div>
              <div class="reality-hero-sub" id="reality-briefing-text">"Click any tile next to the empty space to put numbers 1 to 8 in order!"</div>
            </div>
          </div>

          <div class="mind-metrics-group">
            <div class="reality-metric-box">
              <span class="reality-metric-label">IN PLACE</span>
              <span class="reality-metric-val glow-text-emerald" id="reality-correct-val">0 / 8</span>
            </div>
            <div class="reality-metric-box">
              <span class="reality-metric-label">MOVES</span>
              <span class="reality-metric-val glow-text-cyan" id="reality-moves-val">0</span>
            </div>
            <div class="reality-metric-box">
              <span class="reality-metric-label">TIME LEFT</span>
              <span class="reality-metric-val glow-text-gold" id="reality-timer-val">${this.timeLeft}s</span>
            </div>
            <div class="reality-metric-box">
              <span class="reality-metric-label">SCORE</span>
              <span class="reality-metric-val glow-text-gold" id="reality-score-val">+0</span>
            </div>
            <button id="btn-reality-hint" class="hud-btn-hint" title="Slide the next best tile for you">
              💡 WANDA'S HINT
            </button>
          </div>
        </div>

        <div class="reality-puzzle-area" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; flex:1;">
          <div style="display:flex; align-items:center; gap:28px; flex-wrap:wrap; justify-content:center;">
            <!-- Main Interactive 3x3 Puzzle Board -->
            <div class="glass-panel border-glow-pink" style="padding:18px; border-radius:20px;">
              <div id="slider-puzzle-grid" style="display:grid; grid-template-columns:repeat(3, 92px); grid-template-rows:repeat(3, 92px); gap:10px;">
                ${this.renderBoardHTML()}
              </div>
            </div>

            <!-- Small Goal Preview Card -->
            <div class="glass-panel" style="padding:14px 18px; border-radius:16px; display:flex; flex-direction:column; align-items:center; gap:8px; border-color:rgba(255,255,255,0.16);">
              <span style="font-size:0.75rem; font-weight:800; color:#7dd3fc; letter-spacing:1px;">GOAL ORDER</span>
              <div style="display:grid; grid-template-columns:repeat(3, 34px); gap:4px;">
                ${[1,2,3,4,5,6,7,8,''].map(n => `
                  <div style="width:34px; height:34px; border-radius:6px; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:0.85rem; background:${n ? 'rgba(255,42,109,0.22)' : 'rgba(15,23,42,0.7)'}; border:1px solid ${n ? 'rgba(255,42,109,0.55)' : 'rgba(255,255,255,0.12)'}; color:#f8fafc;">
                    ${n}
                  </div>
                `).join('')}
              </div>
              <span style="font-size:0.74rem; color:#cbd5e1; text-align:center; max-width:130px;">Green tiles are in the right spot!</span>
            </div>
          </div>

        </div>

        <div class="soul-controls-footer">
          <span>✨ HOW TO PLAY:</span> Click any glowing tile next to the empty box (or use Arrow keys) to slide it!
        </div>
      </div>
    `;

    this.bindTileEvents();
  }

  renderBoardHTML() {
    const emptyIdx = this.board.indexOf(0);
    const movableSet = new Set(this.getNeighbors(emptyIdx));

    return this.board.map((val, idx) => {
      if (val === 0) {
        return `
          <div class="slider-tile-empty" style="border-radius:14px; background:rgba(10,15,38,0.65); border:2px dashed rgba(255,255,255,0.18); display:flex; align-items:center; justify-content:center; color:rgba(255,255,255,0.2); font-size:0.75rem;">
            EMPTY
          </div>
        `;
      }

      const isCorrect = val === idx + 1;
      const canMove = movableSet.has(idx);
      const isHinted = this.hintIndex === idx;

      let bg = 'linear-gradient(135deg, rgba(255,42,109,0.35), rgba(168,85,247,0.35))';
      let border = canMove ? '#38bdf8' : 'rgba(255,42,109,0.55)';
      let shadow = canMove ? '0 0 14px rgba(56,189,248,0.35)' : 'none';

      if (isCorrect) {
        bg = 'linear-gradient(135deg, rgba(16,185,129,0.35), rgba(5,150,105,0.4))';
        border = '#10b981';
        shadow = '0 0 14px rgba(16,185,129,0.4)';
      }
      if (isHinted) {
        border = '#ffd700';
        shadow = '0 0 22px rgba(255,215,0,0.85)';
      }

      return `
        <button class="slider-tile-btn" data-idx="${idx}" style="
          border-radius:14px;
          background:${bg};
          border:2.5px solid ${border};
          box-shadow:${shadow};
          color:#ffffff;
          font-family:var(--font-display);
          font-size:2rem;
          font-weight:900;
          cursor:${canMove ? 'pointer' : 'default'};
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          transition:transform 0.12s ease, box-shadow 0.2s ease;
          position:relative;
        ">
          <span>${val}</span>
          ${isCorrect ? '<span style="position:absolute; top:6px; right:8px; font-size:0.72rem; color:#4ade80;">✓</span>' : ''}
        </button>
      `;
    }).join('');
  }

  bindTileEvents() {
    document.querySelectorAll('.slider-tile-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        this.slideTile(idx);
      });
    });
  }

  setupListeners() {
    document.getElementById('btn-reality-hint')?.addEventListener('click', () => this.triggerWandaHint());

    this.keydownHandler = (e) => {
      if (this.isSolved || this.isLockedOut) return;
      const emptyIdx = this.board.indexOf(0);
      const r = Math.floor(emptyIdx / this.size);
      const c = emptyIdx % this.size;
      let targetIdx = -1;

      // Arrow key moves a tile INTO the empty space in that direction
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (r < this.size - 1) targetIdx = emptyIdx + this.size;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        if (r > 0) targetIdx = emptyIdx - this.size;
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (c < this.size - 1) targetIdx = emptyIdx + 1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (c > 0) targetIdx = emptyIdx - 1;
      }

      if (targetIdx !== -1) {
        e.preventDefault();
        this.slideTile(targetIdx);
      }
    };
    window.addEventListener('keydown', this.keydownHandler);
  }

  slideTile(idx) {
    if (this.isSolved || this.isLockedOut) return;
    const emptyIdx = this.board.indexOf(0);
    const neighbors = this.getNeighbors(emptyIdx);
    if (!neighbors.includes(idx)) return;

    this.board[emptyIdx] = this.board[idx];
    this.board[idx] = 0;
    this.moves++;
    this.hintIndex = null;

    if (window.soundEngine?.playMirrorRotate) window.soundEngine.playMirrorRotate();

    const gridEl = document.getElementById('slider-puzzle-grid');
    if (gridEl) {
      gridEl.innerHTML = this.renderBoardHTML();
      this.bindTileEvents();
    }

    this.updateUI();

    if (this.isBoardSolved()) {
      this.onStageCleared();
    }
  }

  /**
   * Fast BFS solver to find the single best next tile to slide
   */
  findNextOptimalTile() {
    const startKey = this.board.join(',');
    const goalKey = this.solvedState.join(',');
    if (startKey === goalKey) return null;

    const queue = [{ state: [...this.board], firstMove: null }];
    const visited = new Set([startKey]);
    let expansions = 0;

    while (queue.length > 0 && expansions < 25000) {
      const curr = queue.shift();
      expansions++;
      const emptyIdx = curr.state.indexOf(0);
      const neighbors = this.getNeighbors(emptyIdx);

      for (const n of neighbors) {
        const next = [...curr.state];
        next[emptyIdx] = next[n];
        next[n] = 0;
        const key = next.join(',');
        if (visited.has(key)) continue;

        const firstMove = curr.firstMove !== null ? curr.firstMove : n;
        if (key === goalKey) return firstMove;

        visited.add(key);
        queue.push({ state: next, firstMove });
      }
    }
    return null;
  }

  triggerWandaHint() {
    if (this.isSolved || this.isLockedOut) return;
    const nextIdx = this.findNextOptimalTile();
    if (nextIdx !== null) {
      if (window.soundEngine?.playHover) window.soundEngine.playHover();
      this.slideTile(nextIdx);
      window.gameManager?.showFloatingText('💡 WANDA MOVED THE BEST TILE!', window.innerWidth / 2, window.innerHeight / 2, '#ffd700');
    }
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (this.isSolved || this.isLockedOut) return;

      this.timeLeft--;
      const tEl = document.getElementById('reality-timer-val');
      if (tEl) {
        tEl.textContent = `${this.timeLeft}s`;
        tEl.style.color = this.timeLeft <= 15 ? '#ff3b5c' : '#ffd700';
      }

      if (this.timeLeft <= 0) {
        this.isLockedOut = true;
        this.cleanUp();
        if (this.onFail) this.onFail('Time ran out! Try solving the 1-to-8 puzzle again.');
      }
    }, 1000);
  }

  updateUI() {
    const correct = this.countCorrectTiles();
    const corrEl = document.getElementById('reality-correct-val');
    const movesEl = document.getElementById('reality-moves-val');
    const scoreEl = document.getElementById('reality-score-val');

    if (corrEl) corrEl.textContent = `${correct} / 8`;
    if (movesEl) movesEl.textContent = `${this.moves}`;
    if (scoreEl) scoreEl.textContent = `+${this.score}`;

    window.gameManager?.updateTelemetry({ accuracy: Math.round((correct / 8) * 100) });
  }

  onStageCleared() {
    this.isSolved = true;
    this.cleanUp();
    const bonus = Math.max(100, this.timeLeft * 12 - this.moves * 4);
    this.score += 700 + bonus;
    this.updateUI();

    if (window.soundEngine?.playAnomalySolved) window.soundEngine.playAnomalySolved();
    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.showFloatingText(`★ PUZZLE SOLVED! +${this.score} ★`, window.innerWidth / 2, window.innerHeight / 2, '#00ff9d');

    setTimeout(() => {
      if (this.onComplete) this.onComplete(this.score);
    }, 1100);
  }
}

window.realityStoneGame = new RealityStoneGame();

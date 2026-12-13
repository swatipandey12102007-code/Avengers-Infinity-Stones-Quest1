/**
 * ============================================================================
 * STAGE 8: SOUL STONE — "VORMIR SYMBOL GRID (4x4 LOGIC PUZZLE)"
 * 4x4 Infinity Logic Grid (10 givens filled, 6 empty boxes)
 * ============================================================================
 */

class SoulStoneGame {
  constructor() {
    this.container = null;
    this.onComplete = null;
    this.onFail = null;
    this.timerInterval = null;
    this.keydownHandler = null;

    this.size = 4;
    this.timeLeft = 90;
    this.score = 0;
    this.isSolved = false;
    this.isLockedOut = false;
    this.selectedCell = null;

    this.symbols = [
      { id: 0, name: 'Blue', icon: '◆', key: '1', color: '#00e5ff' },
      { id: 1, name: 'Gold', icon: '★', key: '2', color: '#ffd700' },
      { id: 2, name: 'Purple', icon: '⬡', key: '3', color: '#c048ff' },
      { id: 3, name: 'Orange', icon: 'Ω', key: '4', color: '#ff8800' }
    ];

    // 3 verified unique-solution 4x4 logic puzzles (10 givens filled, 6 boxes empty)
    this.puzzleBank = [
      {
        solution: [
          [0, 1, 2, 3],
          [2, 3, 0, 1],
          [1, 0, 3, 2],
          [3, 2, 1, 0]
        ],
        givens: [
          [0, -1, 2, 3],
          [2, 3, 0, -1],
          [1, -1, 3, -1],
          [-1, 2, -1, 0]
        ]
      },
      {
        solution: [
          [2, 0, 3, 1],
          [1, 3, 2, 0],
          [0, 2, 1, 3],
          [3, 1, 0, 2]
        ],
        givens: [
          [2, 0, -1, 1],
          [-1, 3, 2, -1],
          [0, 2, 1, -1],
          [3, -1, -1, 2]
        ]
      },
      {
        solution: [
          [3, 1, 0, 2],
          [0, 2, 3, 1],
          [2, 0, 1, 3],
          [1, 3, 2, 0]
        ],
        givens: [
          [3, 1, -1, 2],
          [0, -1, 3, 1],
          [-1, 0, -1, 3],
          [1, -1, 2, -1]
        ]
      }
    ];

    this.activePuzzleIdx = 0;
    this.grid = [];
    this.locked = [];
  }

  start(container, onComplete, onFail) {
    this.container = container;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this.timeLeft = 90;
    this.score = 0;
    this.isSolved = false;
    this.isLockedOut = false;

    this.activePuzzleIdx = Math.floor(Math.random() * this.puzzleBank.length);
    const puz = this.puzzleBank[this.activePuzzleIdx];
    this.grid = puz.givens.map(row => [...row]);
    this.locked = puz.givens.map(row => row.map(v => v !== -1));
    this.selectedCell = this.findFirstEmptyCell();

    this.renderDOM();
    this.setupListeners();
    this.startTimer();
    this.refreshGrid();

    const ind = document.getElementById('game-stage-indicator');
    if (ind) ind.textContent = '4x4 SOUL GRID';

    window.gameManager?.updateHeroCompanion(
      'soul',
      'ready',
      '"CAPTAIN AMERICA: Put all 4 symbols once in every row, column, and 2x2 box!"'
    );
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

  findFirstEmptyCell() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!this.locked[r][c] && this.grid[r][c] === -1) return { r, c };
      }
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!this.locked[r][c]) return { r, c };
      }
    }
    return null;
  }

  renderDOM() {
    this.container.innerHTML = `
      <div class="arcade-stage-fullscreen" id="soul-stage-wrapper">
        <div class="soul-game-top-bar">
          <div class="soul-hero-badge">
            <img src="assets/images/characters/captain_america.png" alt="Captain America" class="soul-hero-thumb">
            <div>
              <div class="soul-hero-name">CAPTAIN AMERICA / VORMIR SYMBOL GRID</div>
              <div class="soul-hero-sub" id="soul-briefing-text">"Fill every row, column, and 2x2 box with all 4 symbols (no repeats)!"</div>
            </div>
          </div>

          <div class="soul-metrics-group">
            <div class="soul-metric-box">
              <span class="soul-metric-label">FILLED</span>
              <span class="soul-status-pill pill-offline" id="soul-filled-pill">10 / 16</span>
            </div>
            <div class="soul-metric-box">
              <span class="soul-metric-label">TIME LEFT</span>
              <span class="soul-metric-val glow-text-cyan" id="soul-timer-val">90s</span>
            </div>
            <div class="soul-metric-box">
              <span class="soul-metric-label">SCORE</span>
              <span class="soul-metric-val glow-text-gold" id="soul-score-val">+0</span>
            </div>
            <button id="btn-soul-hint" class="hud-btn-hint" title="Fill one empty box correctly">
              💡 CAP'S HINT
            </button>
          </div>
        </div>

        <div class="soul-canvas-container" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:12px;">
          <div style="display:flex; align-items:center; justify-content:center; gap:28px; flex-wrap:wrap;">
            <div class="glass-panel" style="padding:16px; border-radius:20px; border:2px solid rgba(255,136,0,0.55); box-shadow:0 0 28px rgba(255,136,0,0.2);">
              <div id="soul-sudoku-grid" style="display:grid; grid-template-columns:repeat(4, 74px); grid-template-rows:repeat(4, 74px); gap:4px;"></div>
            </div>

            <div class="glass-panel" style="padding:18px; border-radius:18px; display:flex; flex-direction:column; gap:12px; min-width:220px; border-color:rgba(255,255,255,0.18);">
              <div style="font-size:0.82rem; font-weight:800; color:#fde047; letter-spacing:1px; text-align:center;">
                PICK A SYMBOL
              </div>
              <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:10px;">
                ${this.symbols.map(s => `
                  <button class="soul-sym-pick-btn" data-sym-id="${s.id}" style="
                    padding:12px 10px;
                    border-radius:12px;
                    background:${s.color}22;
                    border:2px solid ${s.color};
                    color:#ffffff;
                    cursor:pointer;
                    display:flex;
                    flex-direction:column;
                    align-items:center;
                    gap:3px;
                    transition:transform 0.12s ease;
                  ">
                    <span style="font-size:1.5rem; color:${s.color}; line-height:1;">${s.icon}</span>
                    <span style="font-size:0.7rem; font-weight:800;">${s.name.toUpperCase()} [${s.key}]</span>
                  </button>
                `).join('')}
              </div>
              <button id="btn-soul-clear-cell" class="btn-cosmic btn-outline" style="padding:8px 12px; font-size:0.8rem;">
                ✕ CLEAR BOX
              </button>
              <div id="soul-rule-status" style="font-size:0.78rem; color:#cbd5e1; text-align:center; min-height:32px; display:flex; align-items:center; justify-content:center;">
                Click a box, then pick a symbol!
              </div>
            </div>
          </div>
        </div>

        <div class="soul-controls-footer">
          <span>Ω HOW TO PLAY:</span> Each <strong>row</strong>, each <strong>column</strong>, and each <strong>2x2 corner box</strong> must have all 4 symbols without repeating!
        </div>
      </div>
    `;
  }

  setupListeners() {
    document.querySelectorAll('.soul-sym-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const symId = parseInt(btn.getAttribute('data-sym-id'), 10);
        this.placeSymbol(symId);
      });
    });

    document.getElementById('btn-soul-clear-cell')?.addEventListener('click', () => {
      this.placeSymbol(-1);
    });

    document.getElementById('btn-soul-hint')?.addEventListener('click', () => this.triggerCapHint());

    this.keydownHandler = (e) => {
      if (window.gameManager?.isPaused || this.isSolved || this.isLockedOut) return;
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        this.placeSymbol(parseInt(e.key, 10) - 1);
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        this.placeSymbol(-1);
      }
    };
    window.addEventListener('keydown', this.keydownHandler);
  }

  getConflicts() {
    const conflicts = new Set();
    for (let r = 0; r < 4; r++) {
      for (let c1 = 0; c1 < 4; c1++) {
        const v = this.grid[r][c1];
        if (v === -1) continue;
        for (let c2 = c1 + 1; c2 < 4; c2++) {
          if (this.grid[r][c2] === v) {
            conflicts.add(`${r},${c1}`);
            conflicts.add(`${r},${c2}`);
          }
        }
      }
    }
    for (let c = 0; c < 4; c++) {
      for (let r1 = 0; r1 < 4; r1++) {
        const v = this.grid[r1][c];
        if (v === -1) continue;
        for (let r2 = r1 + 1; r2 < 4; r2++) {
          if (this.grid[r2][c] === v) {
            conflicts.add(`${r1},${c}`);
            conflicts.add(`${r2},${c}`);
          }
        }
      }
    }
    for (const br of [0, 2]) {
      for (const bc of [0, 2]) {
        const cells = [
          [br, bc], [br, bc + 1],
          [br + 1, bc], [br + 1, bc + 1]
        ];
        for (let i = 0; i < 4; i++) {
          const [r1, c1] = cells[i];
          const v = this.grid[r1][c1];
          if (v === -1) continue;
          for (let j = i + 1; j < 4; j++) {
            const [r2, c2] = cells[j];
            if (this.grid[r2][c2] === v) {
              conflicts.add(`${r1},${c1}`);
              conflicts.add(`${r2},${c2}`);
            }
          }
        }
      }
    }
    return conflicts;
  }

  placeSymbol(symId) {
    if (window.gameManager?.isPaused || this.isSolved || this.isLockedOut || !this.selectedCell) return;
    const { r, c } = this.selectedCell;
    if (this.locked[r][c]) return;

    this.grid[r][c] = symId;
    if (window.soundEngine?.playClick) window.soundEngine.playClick();

    if (symId !== -1) {
      const nextEmpty = this.findFirstEmptyCell();
      if (nextEmpty) this.selectedCell = nextEmpty;
    }

    this.refreshGrid();
  }

  refreshGrid() {
    const gridEl = document.getElementById('soul-sudoku-grid');
    if (!gridEl) return;

    const conflicts = this.getConflicts();
    let filledCount = 0;
    let html = '';

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = this.grid[r][c];
        if (val !== -1) filledCount++;

        const isLocked = this.locked[r][c];
        const isSelected = this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c;
        const isConflict = conflicts.has(`${r},${c}`);
        const sym = val !== -1 ? this.symbols[val] : null;

        const marginRight = c === 1 ? '8px' : '0px';
        const marginBottom = r === 1 ? '8px' : '0px';

        let border = '2px solid rgba(255,255,255,0.18)';
        let bg = isLocked ? 'rgba(30, 41, 82, 0.92)' : 'rgba(13, 19, 44, 0.85)';
        if (sym && !isConflict) {
          border = `2px solid ${sym.color}90`;
        }
        if (isConflict) {
          border = '2.5px solid #ff3b5c';
          bg = 'rgba(220, 38, 38, 0.25)';
        }
        if (isSelected) {
          border = '3px solid #fde047';
        }

        html += `
          <button class="soul-grid-cell" data-r="${r}" data-c="${c}" style="
            width:74px; height:74px;
            margin-right:${marginRight};
            margin-bottom:${marginBottom};
            border-radius:12px;
            background:${bg};
            border:${border};
            box-shadow:${isSelected ? '0 0 16px rgba(253,224,71,0.5)' : 'none'};
            cursor:${isLocked ? 'default' : 'pointer'};
            display:flex;
            flex-direction:column;
            align-items:center;
            justify-content:center;
            position:relative;
            color:#ffffff;
          ">
            ${sym ? `<span style="font-size:1.75rem; color:${sym.color}; line-height:1;">${sym.icon}</span>` : '<span style="color:rgba(255,255,255,0.2); font-size:1rem;">?</span>'}
            ${isLocked ? '<span style="position:absolute; top:4px; right:6px; font-size:0.6rem; color:#94a3b8;">🔒</span>' : ''}
          </button>
        `;
      }
    }

    gridEl.innerHTML = html;
    gridEl.querySelectorAll('.soul-grid-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        const r = parseInt(cell.getAttribute('data-r'), 10);
        const c = parseInt(cell.getAttribute('data-c'), 10);
        if (!this.locked[r][c]) {
          this.selectedCell = { r, c };
          this.refreshGrid();
        }
      });
    });

    const pill = document.getElementById('soul-filled-pill');
    if (pill) {
      pill.textContent = `${filledCount} / 16`;
      pill.className = `soul-status-pill ${filledCount === 16 && conflicts.size === 0 ? 'pill-online' : 'pill-offline'}`;
    }

    const statusEl = document.getElementById('soul-rule-status');
    if (statusEl) {
      if (conflicts.size > 0) {
        statusEl.textContent = 'Oops! Same symbol twice in a row, column, or 2x2 box!';
        statusEl.style.color = '#ff3b5c';
      } else {
        statusEl.textContent = 'Looking good! Pick a symbol for the yellow box.';
        statusEl.style.color = '#34d399';
      }
    }

    window.gameManager?.updateTelemetry({ accuracy: conflicts.size === 0 ? 100 : 60 });

    if (filledCount === 16 && conflicts.size === 0 && !this.isSolved) {
      this.onPuzzleSolved();
    }
  }

  triggerCapHint() {
    if (window.gameManager?.isPaused || this.isSolved || this.isLockedOut) return;
    const sol = this.puzzleBank[this.activePuzzleIdx].solution;

    const targets = [];
    if (this.selectedCell && !this.locked[this.selectedCell.r][this.selectedCell.c]) {
      targets.push(this.selectedCell);
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!this.locked[r][c] && this.grid[r][c] !== sol[r][c]) {
          targets.push({ r, c });
        }
      }
    }

    if (targets.length > 0) {
      const t = targets[0];
      this.grid[t.r][t.c] = sol[t.r][t.c];
      this.selectedCell = this.findFirstEmptyCell();
      if (window.soundEngine?.playTimeSync) window.soundEngine.playTimeSync();
      window.gameManager?.showFloatingText('💡 1 SYMBOL FILLED!', window.innerWidth / 2, window.innerHeight / 2, '#ff8800');
      this.refreshGrid();
    }
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      const modal = document.getElementById('modal-hero-briefing');
      if (modal && !modal.classList.contains('hidden')) return;
      if (window.gameManager?.isPaused || this.isSolved || this.isLockedOut) return;

      this.timeLeft--;
      const tEl = document.getElementById('soul-timer-val');
      if (tEl) {
        tEl.textContent = `${this.timeLeft}s`;
        tEl.style.color = this.timeLeft <= 15 ? '#ff3b5c' : '#38bdf8';
      }

      if (this.timeLeft <= 0) {
        this.isLockedOut = true;
        this.cleanUp();
        if (this.onFail) this.onFail('Time ran out! Try the 4x4 Soul Grid again.');
      }
    }, 1000);
  }

  onPuzzleSolved() {
    this.isSolved = true;
    this.cleanUp();
    const bonus = this.timeLeft * 15;
    this.score = 750 + bonus;

    const sEl = document.getElementById('soul-score-val');
    if (sEl) sEl.textContent = `+${this.score}`;

    if (window.soundEngine?.playSuccess) window.soundEngine.playSuccess();
    window.gameManager?.shakeScreen(320, 'medium');
    window.gameManager?.showFloatingText(`★ SOUL STONE UNLOCKED! +${this.score} ★`, window.innerWidth / 2, window.innerHeight / 2, '#ff8800');

    setTimeout(() => {
      if (this.onComplete) this.onComplete(this.score);
    }, 1150);
  }
}

window.soulStoneGame = new SoulStoneGame();
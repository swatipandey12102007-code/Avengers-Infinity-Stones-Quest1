/**
 * ============================================================================
 * INFINITY GAUNTLET CHALLENGE - MAIN APPLICATION CONTROLLER (10-STAGE UPGRADE)
 * ============================================================================
 */

class GameManager {
  constructor() {
    this.playerName = 'Avenger';
    this.totalScore = 0;
    this.elapsedSeconds = 0;
    this.timerInterval = null;
    this.currentScreen = 'screen-welcome';
    this.currentGameIndex = 0;
    this.isBossStageActive = false;
    this.isPaused = false;

    this.liveCombo = 1;
    this.liveAccuracy = 100;

    // Exact 10 Unique, Non-Repeating Stages (Reality Stone moved to Stage 9)
    this.stageKeys = [
      'space',        // 1. Space Stone — Space Maze
      'mind',         // 2. Mind Stone — Symbol Memory
      'codebreaker',  // 3. Iron Man — Power Wire Connect
      'ricochet',     // 4. Captain America — Shield Bounce
      'power',        // 5. Power Stone — Hit Cores in Order
      'stormbreaker', // 6. Thor — Connect Power Pipes
      'time',         // 7. Time Stone — Stop Spinning Rings
      'soul',         // 8. Soul Stone — 4x4 Symbol Grid
      'reality',      // 9. Reality Stone — Slide the Tiles (1 to 8)
      'quantum'       // 10. Iron Man — Protect the Tesseract
    ];

    this.stoneKeys = this.stageKeys;

    this.stagesMeta = {
      space: { name: 'Space Stone', short: 'SPACE', color: '#00e5ff', earned: false, score: 0 },
      mind: { name: 'Mind Stone', short: 'MIND', color: '#ffd700', earned: false, score: 0 },
      codebreaker: { name: 'Stark Protocol', short: 'STARK', color: '#38bdf8', earned: false, score: 0 },
      reality: { name: 'Reality Stone', short: 'REALITY', color: '#ff2a6d', earned: false, score: 0 },
      ricochet: { name: 'Cap Protocol', short: 'CAP', color: '#3b82f6', earned: false, score: 0 },
      power: { name: 'Power Stone', short: 'POWER', color: '#c048ff', earned: false, score: 0 },
      stormbreaker: { name: 'Thor Protocol', short: 'THOR', color: '#a855f7', earned: false, score: 0 },
      time: { name: 'Time Stone', short: 'TIME', color: '#00ff9d', earned: false, score: 0 },
      soul: { name: 'Soul Stone', short: 'SOUL', color: '#ff8800', earned: false, score: 0 },
      quantum: { name: 'Quantum Defense', short: 'QUANTUM', color: '#22d3ee', earned: false, score: 0 }
    };

    this.stones = this.stagesMeta;

    this.stars = [];
    this.shootingStars = [];
    this.nebulae = [];
    this.planets = [];
    this.deepAsteroids = [];
    this.spiralGalaxy = { x: 0, y: 0, angle: 0 };
    this.scoutShips = [];
    this.starfieldCanvas = null;
    this.starfieldCtx = null;
    this.starSpeed = 0.65;
    this.targetStarSpeed = 0.65;

    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.targetMouseX = this.mouseX;
    this.targetMouseY = this.mouseY;

    this.init();
  }

  init() {
    this.setupLivingGalaxy();
    this.bindEvents();
    this.renderWelcomeLeaderboard();
    this.syncMuteUI();
    document.body.dataset.stone = 'welcome';
  }

  setupLivingGalaxy() {
    this.starfieldCanvas = document.getElementById('bg-starfield');
    if (!this.starfieldCanvas) return;
    this.starfieldCtx = this.starfieldCanvas.getContext('2d');

    const resize = () => {
      this.starfieldCanvas.width = window.innerWidth;
      this.starfieldCanvas.height = window.innerHeight;
      this.initGalaxyElements();
    };

    window.addEventListener('resize', resize);
    resize();

    window.addEventListener('mousemove', (e) => {
      this.targetMouseX = e.clientX;
      this.targetMouseY = e.clientY;
    });

    const animate = () => {
      this.renderGalaxy();
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  initGalaxyElements() {
    const w = this.starfieldCanvas.width;
    const h = this.starfieldCanvas.height;
    const starCount = Math.floor((w * h) / 1450);
    this.stars = [];

    for (let i = 0; i < starCount; i++) {
      const rand = Math.random();
      const layer = rand < 0.40 ? 0 : rand < 0.72 ? 1 : rand < 0.90 ? 2 : 3;
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        layer,
        size: layer === 0 ? Math.random() * 0.8 + 0.4 : layer === 1 ? Math.random() * 1.4 + 0.7 : layer === 2 ? Math.random() * 2.0 + 1.3 : Math.random() * 3.0 + 2.2,
        baseAlpha: layer === 0 ? 0.5 : layer === 1 ? 0.7 : layer === 2 ? 0.85 : 1.0,
        twinkleSpeed: Math.random() * 0.045 + 0.015,
        twinkleOffset: Math.random() * Math.PI * 2,
        color: ['#ffffff', '#7dd3fc', '#fde047', '#e0e7ff', '#d8b4fe', '#67e8f9'][Math.floor(Math.random() * 6)]
      });
    }

    this.nebulae = [
      { x: w * 0.18, y: h * 0.25, radius: Math.min(w, h) * 0.52, color: 'rgba(56, 189, 248, 0.16)', vx: 0.018, vy: 0.012 },
      { x: w * 0.82, y: h * 0.65, radius: Math.min(w, h) * 0.58, color: 'rgba(168, 85, 247, 0.20)', vx: -0.014, vy: -0.016 },
      { x: w * 0.48, y: h * 0.82, radius: Math.min(w, h) * 0.46, color: 'rgba(251, 191, 36, 0.10)', vx: 0.012, vy: -0.01 }
    ];

    this.planets = [
      {
        x: w * 0.84,
        y: h * 0.22,
        radius: 52,
        ringRadiusX: 112,
        ringRadiusY: 30,
        ringColor: 'rgba(199, 210, 254, 0.55)',
        innerRingRadiusX: 74,
        innerRingRadiusY: 20,
        angle: -0.38
      },
      {
        x: w * 0.11,
        y: h * 0.76,
        radius: 26,
        isMoon: true,
        angle: 0.2
      }
    ];

    this.spiralGalaxy = { x: w * 0.24, y: h * 0.2, radius: 70, angle: 0.4 };
    this.deepAsteroids = [];
    for (let i = 0; i < 8; i++) {
      this.deepAsteroids.push({
        x: Math.random() * w,
        y: h * 0.65 + Math.random() * (h * 0.35),
        radius: Math.random() * 7 + 4,
        speed: Math.random() * 0.22 + 0.12,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.02
      });
    }

    this.shootingStars = [];
    this.scoutShips = [];
  }

  renderGalaxy() {
    const ctx = this.starfieldCtx;
    const w = this.starfieldCanvas.width;
    const h = this.starfieldCanvas.height;
    if (!ctx) return;

    this.starSpeed += (this.targetStarSpeed - this.starSpeed) * 0.05;
    this.mouseX += (this.targetMouseX - this.mouseX) * 0.04;
    this.mouseY += (this.targetMouseY - this.mouseY) * 0.04;
    const parallaxX = (this.mouseX - w / 2);
    const parallaxY = (this.mouseY - h / 2);

    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#0d1326');
    bgGrad.addColorStop(0.5, '#141539');
    bgGrad.addColorStop(1, '#1a103c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const now = performance.now();
    const time = now * 0.002;

    const activeStone = document.body.dataset.stone || 'welcome';
    const sectorTintMap = {
      space: 'rgba(0, 229, 255, 0.14)',
      mind: 'rgba(255, 215, 0, 0.12)',
      codebreaker: 'rgba(56, 189, 248, 0.14)',
      reality: 'rgba(255, 42, 109, 0.14)',
      ricochet: 'rgba(59, 130, 246, 0.15)',
      power: 'rgba(192, 72, 255, 0.16)',
      stormbreaker: 'rgba(168, 85, 247, 0.16)',
      time: 'rgba(0, 255, 157, 0.13)',
      soul: 'rgba(255, 136, 0, 0.14)',
      quantum: 'rgba(34, 211, 238, 0.15)',
      gauntlet: 'rgba(251, 191, 36, 0.16)',
      boss: 'rgba(168, 85, 247, 0.18)',
      welcome: 'rgba(99, 102, 241, 0.14)'
    };
    const currentTint = sectorTintMap[activeStone] || sectorTintMap.welcome;

    for (const neb of this.nebulae) {
      neb.x += neb.vx;
      neb.y += neb.vy;
      const px = neb.x + parallaxX * 0.015;
      const py = neb.y + parallaxY * 0.015;

      const grad = ctx.createRadialGradient(px, py, 20, px, py, neb.radius);
      grad.addColorStop(0, currentTint);
      grad.addColorStop(0.5, neb.color);
      grad.addColorStop(1, 'rgba(26, 16, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, neb.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.spiralGalaxy) {
      const gx = this.spiralGalaxy.x + parallaxX * 0.01;
      const gy = this.spiralGalaxy.y + parallaxY * 0.01;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(this.spiralGalaxy.angle + time * 0.025);

      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      coreGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      coreGrad.addColorStop(0.5, 'rgba(192, 132, 252, 0.35)');
      coreGrad.addColorStop(1, 'rgba(13, 19, 38, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(165, 180, 252, 0.25)';
      ctx.lineWidth = 2.5;
      for (let a = 0; a < 2; a++) {
        ctx.beginPath();
        for (let t = 0; t < 2.6; t += 0.15) {
          const r = t * 18;
          const theta = t * 2.5 + a * Math.PI;
          const x = Math.cos(theta) * r;
          const y = Math.sin(theta) * r * 0.55;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.planets) {
      const px = p.x + parallaxX * (p.isMoon ? 0.025 : 0.035);
      const py = p.y + parallaxY * (p.isMoon ? 0.025 : 0.035);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.angle);

      if (p.isMoon) {
        const moonGrad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, 2, 0, 0, p.radius);
        moonGrad.addColorStop(0, '#cbd5e1');
        moonGrad.addColorStop(0.6, '#64748b');
        moonGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const corona = ctx.createRadialGradient(0, 0, p.radius * 0.8, 0, 0, p.radius * 1.45);
        corona.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
        corona.addColorStop(0.7, 'rgba(56, 189, 248, 0.18)');
        corona.addColorStop(1, 'rgba(13, 19, 38, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(0, 0, p.ringRadiusX, p.ringRadiusY, 0, Math.PI, Math.PI * 2);
        ctx.strokeStyle = p.ringColor;
        ctx.lineWidth = 10;
        ctx.stroke();

        const planetGrad = ctx.createRadialGradient(-p.radius * 0.35, -p.radius * 0.35, 4, 0, 0, p.radius);
        planetGrad.addColorStop(0, '#818cf8');
        planetGrad.addColorStop(0.45, '#4f46e5');
        planetGrad.addColorStop(0.85, '#312e81');
        planetGrad.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = planetGrad;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(0, 0, p.ringRadiusX, p.ringRadiusY, 0, 0, Math.PI);
        ctx.strokeStyle = p.ringColor;
        ctx.lineWidth = 10;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      const layerSpeed = this.starSpeed * ((star.layer + 1) * 0.5);
      star.y -= layerSpeed;
      if (star.y < 0) {
        star.y = h;
        star.x = Math.random() * w;
      }

      const layerParallax = (star.layer + 1) * 0.015;
      const sx = star.x + parallaxX * layerParallax;
      const sy = star.y + parallaxY * layerParallax;

      const alpha = star.baseAlpha + Math.sin(time * star.twinkleSpeed * 10 + star.twinkleOffset) * 0.25;
      ctx.fillStyle = star.color;
      ctx.globalAlpha = Math.max(0.2, Math.min(1, alpha));

      if (this.starSpeed > 2.5) {
        ctx.fillRect(sx, sy, star.size, star.size + this.starSpeed * 3.5);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();

        if (star.layer === 3) {
          ctx.strokeStyle = star.color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(sx - star.size * 3, sy);
          ctx.lineTo(sx + star.size * 3, sy);
          ctx.moveTo(sx, sy - star.size * 3);
          ctx.lineTo(sx, sy + star.size * 3);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1.0;

    if (Math.random() < 0.018 && this.shootingStars.length < 3) {
      this.shootingStars.push({
        x: Math.random() * w * 0.8 + w * 0.1,
        y: Math.random() * h * 0.4,
        length: Math.random() * 90 + 75,
        speed: Math.random() * 10 + 15,
        angle: (Math.PI / 4) + (Math.random() - 0.5) * 0.3,
        life: 1.0
      });
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i];
      ss.x += Math.cos(ss.angle) * ss.speed;
      ss.y += Math.sin(ss.angle) * ss.speed;
      ss.life -= 0.024;

      ctx.save();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = Math.max(0, ss.life);
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(ss.x - Math.cos(ss.angle) * ss.length, ss.y - Math.sin(ss.angle) * ss.length);
      ctx.stroke();
      ctx.restore();

      if (ss.life <= 0) this.shootingStars.splice(i, 1);
    }
  }

  triggerWarpPulse() {
    this.targetStarSpeed = 8.5;
    setTimeout(() => {
      this.targetStarSpeed = 0.65;
    }, 450);
  }

  bindEvents() {
    const btnStart = document.getElementById('btn-start-mission');
    const inputName = document.getElementById('player-name-input');
    const btnHowToPlay = document.getElementById('btn-how-to-play');
    const btnViewScores = document.getElementById('btn-view-all-scores');
    const btnResetWelcome = document.getElementById('btn-reset-board-welcome');

    if (btnStart) {
      btnStart.addEventListener('click', () => {
        window.soundEngine.playClick();
        const entered = inputName ? inputName.value.trim() : '';
        this.startMission(entered);
      });
    }

    document.getElementById('btn-open-missions')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.showScreen('screen-missions');
    });

    document.getElementById('btn-back-from-missions')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.showScreen('screen-welcome');
    });

    document.getElementById('btn-return-menu')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.setPaused(false);
      this.cleanupActiveModule();
      this.hideMissionFailedModal();
      this.showScreen('screen-missions');
    });

    document.querySelectorAll('[data-launch-stage]').forEach(card => {
      card.addEventListener('click', () => {
        window.soundEngine.playClick();
        const stageIdx = parseInt(card.getAttribute('data-launch-stage'), 10);
        if (!Number.isNaN(stageIdx) && stageIdx >= 0 && stageIdx < this.stageKeys.length) {
          if (!this.timerInterval) this.startGlobalTimer();
          this.launchMiniGame(stageIdx);
        }
      });
    });

    if (inputName) {
      inputName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && btnStart) btnStart.click();
      });
    }

    if (btnResetWelcome) {
      btnResetWelcome.addEventListener('click', () => this.confirmResetLeaderboard());
    }

    if (btnHowToPlay) {
      btnHowToPlay.addEventListener('click', () => {
        window.soundEngine.playClick();
        document.getElementById('modal-how-to-play')?.classList.remove('hidden');
      });
    }

    document.getElementById('btn-close-how-to-play')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      document.getElementById('modal-how-to-play')?.classList.add('hidden');
    });

    document.getElementById('btn-close-how-to-play-foot')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      document.getElementById('modal-how-to-play')?.classList.add('hidden');
    });

    document.getElementById('btn-open-leaderboard')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.openLeaderboardModal();
    });

    if (btnViewScores) {
      btnViewScores.addEventListener('click', () => {
        window.soundEngine.playClick();
        this.openLeaderboardModal();
      });
    }

    document.getElementById('btn-close-leaderboard')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      document.getElementById('modal-leaderboard')?.classList.add('hidden');
    });

    document.getElementById('btn-close-leaderboard-foot')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      document.getElementById('modal-leaderboard')?.classList.add('hidden');
    });

    document.getElementById('btn-reset-leaderboard-confirm')?.addEventListener('click', () => {
      this.confirmResetLeaderboard();
    });

    document.getElementById('btn-toggle-sound')?.addEventListener('click', () => {
      const isMuted = window.soundEngine.toggleMute();
      this.syncMuteUI(isMuted);
    });

    document.getElementById('btn-skip-briefing')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.closeBriefingAndStartGame();
    });

    // Pause / Resume Game Controls
    document.getElementById('btn-pause-game')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.togglePause();
    });

    document.getElementById('btn-resume-game')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.setPaused(false);
    });

    document.getElementById('btn-pause-missions')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.setPaused(false);
      this.cleanupActiveModule();
      this.hideMissionFailedModal();
      this.showScreen('screen-missions');
    });

    window.addEventListener('keydown', (e) => {
      if ((e.key === 'p' || e.key === 'P') && document.activeElement?.tagName !== 'INPUT') {
        if (this.currentScreen === 'screen-game' || this.currentScreen === 'screen-gauntlet') {
          this.togglePause();
        }
      }
    });

    document.getElementById('btn-quick-retry')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.setPaused(false);
      this.retryCurrentStage();
    });

    document.getElementById('btn-fail-retry')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.hideMissionFailedModal();
      if (this.isBossStageActive) {
        this.launchGauntletSequence();
      } else {
        this.startActiveMiniGame(this.currentGameIndex);
      }
    });

    document.getElementById('btn-fail-save-exit')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.endRunAndSaveScore();
    });

    document.getElementById('btn-victory-reset')?.addEventListener('click', () => {
      window.soundEngine.playClick();
      this.resetGame();
    });

    this.stageKeys.forEach((key, idx) => {
      const sock = document.getElementById(`socket-${key}`);
      if (sock) {
        sock.style.cursor = 'pointer';
        sock.addEventListener('click', () => {
          if (this.stagesMeta[key].earned || idx === this.currentGameIndex) {
            window.soundEngine.playClick();
            this.hideMissionFailedModal();
            this.launchMiniGame(idx);
          } else {
            window.soundEngine.playError();
            this.showFloatingText('BEAT EARLIER STAGES FIRST!', window.innerWidth / 2, 90, '#ff3b5c');
          }
        });
      }
    });
  }

  confirmResetLeaderboard() {
    window.soundEngine.playError();
    const confirmed = confirm('RESET LEADERBOARD CONFIRMATION:\n\nAre you sure you want to wipe all player scores for this Science Mela laptop?');
    if (confirmed) {
      window.leaderboardManager.resetLeaderboard();
      this.renderWelcomeLeaderboard();
      this.renderModalLeaderboard();
    }
  }

  syncMuteUI(isMuted = window.soundEngine.isMuted()) {
    const iconOn = document.getElementById('icon-sound-on');
    const iconOff = document.getElementById('icon-sound-off');
    if (iconOn && iconOff) {
      if (isMuted) {
        iconOn.classList.add('hidden');
        iconOff.classList.remove('hidden');
      } else {
        iconOn.classList.remove('hidden');
        iconOff.classList.add('hidden');
      }
    }
  }

  renderWelcomeLeaderboard() {
    const container = document.getElementById('top5-list-container');
    if (!container) return;

    const top5 = window.leaderboardManager.getTop5();
    if (top5.length === 0) {
      container.innerHTML = window.leaderboardManager.getEmptyStateHTML();
      return;
    }

    container.innerHTML = top5.map((item, idx) => `
      <div class="top5-item">
        <span class="top5-rank">#${idx + 1}</span>
        <span class="top5-name">${this.escapeHTML(item.name)}</span>
        <span class="top5-score">${item.score}</span>
      </div>
    `).join('');
  }

  openLeaderboardModal() {
    this.renderModalLeaderboard();
    document.getElementById('modal-leaderboard')?.classList.remove('hidden');
  }

  renderModalLeaderboard() {
    const tbody = document.getElementById('modal-leaderboard-tbody');
    if (!tbody) return;

    const scores = window.leaderboardManager.getTop10();
    if (scores.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; padding:28px 16px;">
            ${window.leaderboardManager.getEmptyStateHTML()}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = scores.map((item, idx) => `
      <tr>
        <td style="font-weight:800; color:${idx === 0 ? '#fbbf24' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : 'var(--text-dim)'};">#${idx + 1}</td>
        <td style="font-weight:600;">${this.escapeHTML(item.name)}</td>
        <td style="font-family:var(--font-mono); font-weight:700; color:#38bdf8;">${item.score}</td>
        <td style="font-size:0.75rem; color:#d8b4fe;">${item.rank}</td>
        <td style="text-align:right; font-family:var(--font-mono); color:var(--text-dim);">${window.leaderboardManager.formatTime(item.time)}</td>
      </tr>
    `).join('');
  }

  showScreen(screenId) {
    this.triggerWarpPulse();
    const screens = [
      'screen-welcome',
      'screen-missions',
      'screen-game',
      'screen-gauntlet',
      'screen-victory'
    ];

    screens.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        if (id === screenId) el.classList.remove('hidden');
        else el.classList.add('hidden');
      }
    });

    this.currentScreen = screenId;

    const comp = document.getElementById('hud-hero-companion');
    if (comp) {
      if (screenId === 'screen-game') comp.classList.remove('hidden');
      else comp.classList.add('hidden');
    }

    const hud = document.getElementById('top-hud');
    if (hud) {
      if (screenId === 'screen-welcome' || screenId === 'screen-missions') {
        hud.classList.add('hidden');
        document.body.dataset.stone = 'welcome';
      } else {
        hud.classList.remove('hidden');
      }
    }
  }

  startMission(enteredName) {
    this.playerName = enteredName || 'Cadet Avenger';
    this.totalScore = 0;
    this.elapsedSeconds = 0;
    this.currentGameIndex = 0;
    this.isBossStageActive = false;
    this.isPaused = false;
    this.updateTelemetry({ combo: 1, accuracy: 100 });

    this.stageKeys.forEach(k => {
      this.stagesMeta[k].earned = false;
      this.stagesMeta[k].score = 0;
      const sock = document.getElementById(`socket-${k}`);
      if (sock) sock.classList.remove('socket-earned', 'socket-active');
    });

    const hudName = document.getElementById('hud-player-name');
    const hudAvatar = document.getElementById('hud-avatar-initial');
    if (hudName) hudName.textContent = this.playerName.toUpperCase();
    if (hudAvatar) hudAvatar.textContent = this.playerName.charAt(0).toUpperCase() || 'A';
    this.updateHUDScore(0);
    this.updateHUDTimer(0);

    this.startGlobalTimer();
    this.launchMiniGame(0);
  }

  launchBonusGame(bonusKey) {
    this.activeBonusKey = bonusKey;
    const idx = this.stageKeys.indexOf(bonusKey);
    if (idx !== -1) {
      if (!this.timerInterval) this.startGlobalTimer();
      this.launchMiniGame(idx);
    }
  }

  startGlobalTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.elapsedSeconds = 0;
    this.timerInterval = setInterval(() => {
      if (this.isPaused) return;
      const briefingOpen = !document.getElementById('modal-hero-briefing')?.classList.contains('hidden');
      const failOpen = !document.getElementById('modal-mission-failed')?.classList.contains('hidden');
      if (briefingOpen || failOpen) return;
      this.elapsedSeconds++;
      this.updateHUDTimer(this.elapsedSeconds);
    }, 1000);
  }

  stopGlobalTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  updateHUDTimer(sec) {
    const timerVal = document.getElementById('hud-timer-val');
    if (timerVal) timerVal.textContent = window.leaderboardManager.formatTime(sec);
  }

  updateHUDScore(newTotal) {
    this.totalScore = Math.max(0, newTotal);
    const scoreVal = document.getElementById('hud-score-val');
    if (scoreVal) {
      scoreVal.textContent = this.totalScore.toString().padStart(4, '0');
      scoreVal.classList.remove('score-bump');
      void scoreVal.offsetWidth;
      scoreVal.classList.add('score-bump');
    }
  }

  addScore(points) {
    this.updateHUDScore(this.totalScore + points);
  }

  updateTelemetry({ combo, accuracy, status } = {}) {
    if (typeof combo === 'number') {
      this.liveCombo = Math.max(1, combo);
      const comboEl = document.getElementById('hud-combo-val');
      if (comboEl) comboEl.textContent = `${this.liveCombo}x`;
    }
    if (typeof accuracy === 'number') {
      this.liveAccuracy = Math.max(0, Math.min(100, Math.round(accuracy)));
      const accEl = document.getElementById('hud-accuracy-val');
      if (accEl) accEl.textContent = `${this.liveAccuracy}%`;
    }
    if (status) {
      const msgEl = document.getElementById('companion-message-text');
      if (msgEl) msgEl.textContent = status;
    }
  }

  triggerHitStopFlash(color = 'rgba(56, 189, 248, 0.35)') {
    const flash = document.createElement('div');
    flash.className = 'hit-stop-flash';
    flash.style.background = color;
    document.body.appendChild(flash);
    requestAnimationFrame(() => {
      flash.style.opacity = '0';
    });
    setTimeout(() => flash.remove(), 260);
  }

  spawnParticleBurst(x, y, color = '#38bdf8', count = 14) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'cosmic-burst-particle';
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = color;
      p.style.boxShadow = `0 0 10px ${color}`;
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 35 + Math.random() * 55;
      const tx = Math.cos(ang) * dist;
      const ty = Math.sin(ang) * dist;
      p.animate([
        { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.2)`, opacity: 0 }
      ], { duration: 480 + Math.random() * 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }

  getHeroMissionBriefing(stageKey) {
    const briefings = {
      space: {
        hero: 'TONY STARK / IRON MAN',
        sub: 'STAGE 1 • SPACE STONE: SPACE MAZE',
        color: '#00e5ff',
        image: 'assets/images/characters/ironman.png',
        quote: '"Pick up all the Golden Keys, use portals to jump ahead, and reach the exit before your fuel runs out!"',
        directives: [
          'Move with Arrow keys, WASD, or click a square next to your ship.',
          'Collect all Golden Keys first, then go to the glowing Exit Portal.',
          'Watch out: hitting rocks or running out of fuel makes you retry!'
        ]
      },
      mind: {
        hero: 'DOCTOR STRANGE',
        sub: 'STAGE 2 • MIND STONE: SYMBOL MEMORY',
        color: '#ffd700',
        image: 'assets/images/characters/doctor_strange.png',
        quote: '"Watch the glowing symbols light up, then click them in the exact same order!"',
        directives: [
          'Wait 2 seconds and watch which symbols glow on the circle.',
          'Click the symbols in the exact same order you just saw.',
          'You have 3 lives — losing all 3 makes you retry the stage!'
        ]
      },
      codebreaker: {
        hero: 'TONY STARK / IRON MAN',
        sub: 'STAGE 3 • IRON MAN: POWER WIRE CONNECT',
        color: '#38bdf8',
        image: 'assets/images/characters/ironman.png',
        quote: '"Connect each colored dot to its matching color by dragging a wire. Do not let the wires cross!"',
        directives: [
          'Click and drag from any colored dot to the same colored dot.',
          'Connect all 4 colors (Blue, Gold, Pink, Green) without crossing wires.',
          'Finish before the 90-second timer runs out!'
        ]
      },
      reality: {
        hero: 'WANDA MAXIMOFF / SCARLET WITCH',
        sub: 'STAGE 9 • REALITY STONE: SLIDE THE TILES (1 TO 8)',
        color: '#ff2a6d',
        image: 'assets/images/characters/scarlet_witch.png',
        quote: '"Slide the numbered tiles into the empty space until they are in order from 1 to 8!"',
        directives: [
          'Click any tile next to the empty space (or use Arrow keys) to slide it.',
          'Put numbers 1-2-3 on top, 4-5-6 in the middle, and 7-8 on the bottom.',
          'Green tiles mean they are already in the right spot!'
        ]
      },
      ricochet: {
        hero: 'STEVE ROGERS / CAPTAIN AMERICA',
        sub: 'STAGE 4 • CAPTAIN AMERICA: SHIELD BOUNCE',
        color: '#3b82f6',
        image: 'assets/images/characters/captain_america.png',
        quote: '"Aim carefully and bounce my shield off the walls to hit all 3 red targets in ONE throw!"',
        directives: [
          'Drag in the box or use the slider to aim, then click THROW SHIELD.',
          'Hit all 3 red targets in one single throw — do not touch the red blocker bar!',
          'You get 3 tries to make the shot.'
        ]
      },
      power: {
        hero: 'THOR ODINSON',
        sub: 'STAGE 5 • POWER STONE: HIT CORES IN ORDER',
        color: '#c048ff',
        image: 'assets/images/characters/thor.png',
        quote: '"Click the glowing purple circles in order from 1 → 2 → 3 → 4, and stay away from the red bombs!"',
        directives: [
          'Always click the next number in order (1, then 2, then 3, then 4...).',
          'Do NOT click the moving red bombs or click the wrong number.',
          'You have 3 hearts — finish all 3 waves before time runs out!'
        ]
      },
      stormbreaker: {
        hero: 'THOR ODINSON',
        sub: 'STAGE 6 • THOR: CONNECT POWER PIPES',
        color: '#a855f7',
        image: 'assets/images/characters/thor.png',
        quote: '"Click the pipe tiles to turn them and connect lightning from my hammer to all 3 stations!"',
        directives: [
          'Click any pipe tile on the 6x6 board to turn it 90 degrees.',
          'Connect the blue lightning to MIDGARD, ASGARD, and NIDAVELLIR at the same time.',
          'Finish before the 75-second timer hits zero!'
        ]
      },
      time: {
        hero: 'DOCTOR STRANGE',
        sub: 'STAGE 7 • TIME STONE: STOP THE SPINNING RINGS',
        color: '#00ff9d',
        image: 'assets/images/characters/doctor_strange.png',
        quote: '"Press SPACE or click LOCK RING right when the glowing dot reaches the yellow line at the top!"',
        directives: [
          'Watch the bright spinning ring and press SPACE (or click LOCK RING) at 12 o\'clock.',
          'Lock all 4 rings from outside to inside. Each ring spins a bit differently!',
          'You have 5 tries and 50 seconds to lock all 4 rings.'
        ]
      },
      soul: {
        hero: 'STEVE ROGERS / CAPTAIN AMERICA',
        sub: 'STAGE 8 • SOUL STONE: 4x4 SYMBOL GRID',
        color: '#ff8800',
        image: 'assets/images/characters/captain_america.png',
        quote: '"Fill every empty box so each row, each column, and each 2x2 corner has all 4 symbols once!"',
        directives: [
          'Click an empty box, then pick one of the 4 symbols (or press keys 1, 2, 3, 4).',
          'No row, column, or 2x2 box can have the same symbol twice!',
          'Finish before the 90-second timer runs out.'
        ]
      },
      quantum: {
        hero: 'TONY STARK / IRON MAN',
        sub: 'STAGE 10 • IRON MAN: PROTECT THE TESSERACT',
        color: '#22d3ee',
        image: 'assets/images/characters/ironman.png',
        quote: '"Move left and right to catch 8 Blue Energy Cells, and click or press Space to shoot Red Drones!"',
        directives: [
          'Move Iron Man left and right using your Mouse or Arrow Keys (A / D).',
          'Catch 8 Blue Energy Cells (⚡) to win. Do not let Red Drones hit your shield!',
          'Click or press SPACE to shoot Red Drones before they reach the bottom!'
        ]
      }
    };
    return briefings[stageKey] || briefings.space;
  }

  showHeroMissionBriefing(stageKey, onEngage) {
    const modal = document.getElementById('modal-hero-briefing');
    if (!modal) {
      if (onEngage) onEngage();
      return;
    }

    const briefing = this.getHeroMissionBriefing(stageKey);
    const imgEl = document.getElementById('hero-briefing-img');
    const nameEl = document.getElementById('hero-briefing-name');
    const subEl = document.getElementById('hero-briefing-sub');
    const quoteEl = document.getElementById('hero-briefing-quote');
    const listEl = document.getElementById('hero-directive-list');
    const fillEl = document.getElementById('hero-briefing-timer-fill');
    const btnStart = document.getElementById('btn-hero-briefing-start');
    const cardEl = document.getElementById('hero-briefing-card');

    if (imgEl) imgEl.src = briefing.image;
    if (nameEl) nameEl.textContent = briefing.hero;
    if (subEl) subEl.textContent = briefing.sub;
    if (quoteEl) quoteEl.textContent = briefing.quote;
    if (listEl) listEl.innerHTML = briefing.directives.map(d => `<li>${d}</li>`).join('');
    if (cardEl) {
      cardEl.style.borderColor = briefing.color;
      cardEl.style.boxShadow = `0 20px 60px rgba(0,0,0,0.85), 0 0 40px ${briefing.color}70`;
    }

    document.body.dataset.stone = stageKey;
    modal.classList.remove('hidden');

    if (fillEl) {
      fillEl.style.transition = 'none';
      fillEl.style.width = '100%';
      void fillEl.offsetWidth;
      fillEl.style.transition = 'width 3.6s linear';
      fillEl.style.width = '0%';
    }

    let engaged = false;
    const engageHandler = () => {
      if (engaged) return;
      engaged = true;
      if (this.heroBriefingTimer) clearTimeout(this.heroBriefingTimer);
      modal.classList.add('hidden');
      if (window.soundEngine?.playHover) window.soundEngine.playHover();
      this.triggerWarpPulse();
      if (onEngage) onEngage();
    };

    if (btnStart) btnStart.onclick = engageHandler;

    if (this.heroBriefingTimer) clearTimeout(this.heroBriefingTimer);
    this.heroBriefingTimer = setTimeout(engageHandler, 3800);
  }

  closeBriefingAndStartGame() {
    document.getElementById('screen-briefing')?.classList.add('hidden');
    document.getElementById('modal-hero-briefing')?.classList.add('hidden');
    if (this.heroBriefingTimer) {
      clearTimeout(this.heroBriefingTimer);
      this.heroBriefingTimer = null;
    }
  }

  cleanupActiveModule() {
    if (this.currentActiveModule && typeof this.currentActiveModule.cleanUp === 'function') {
      try {
        this.currentActiveModule.cleanUp();
      } catch (err) {
        console.warn('Error during game cleanup:', err);
      }
    }
    this.currentActiveModule = null;
  }

  launchMiniGame(index) {
    this.cleanupActiveModule();
    this.hideMissionFailedModal();
    this.isBossStageActive = false;
    this.isPaused = false;

    if (index >= this.stageKeys.length) {
      this.launchGauntletSequence();
      return;
    }

    this.currentGameIndex = index;
    const stageKey = this.stageKeys[index];

    this.startActiveMiniGame(index);
    this.showHeroMissionBriefing(stageKey);
  }

  startActiveMiniGame(index) {
    this.cleanupActiveModule();
    this.isBossStageActive = false;
    this.isPaused = false;
    this.currentGameIndex = index;
    const stageKey = this.stageKeys[index];
    this.showScreen('screen-game');

    document.body.dataset.stone = stageKey;
    const screenGame = document.getElementById('screen-game');
    if (screenGame) screenGame.className = `screen-view theme-${stageKey}`;

    const stageCounterEl = document.getElementById('hud-stage-counter');
    if (stageCounterEl) stageCounterEl.textContent = `STAGE ${index + 1}/10`;

    this.updateHeroCompanion(stageKey, 'ready');

    this.stageKeys.forEach((k, idx) => {
      const sock = document.getElementById(`socket-${k}`);
      if (sock) {
        if (idx === index) sock.classList.add('socket-active');
        else sock.classList.remove('socket-active');
      }
    });

    this.updateGameHeader(stageKey, index + 1);

    const container = document.getElementById('game-board-container');
    container.innerHTML = '';

    const module = this.getGameModule(stageKey);
    this.currentActiveModule = module;

    if (module && typeof module.start === 'function') {
      module.start(
        container,
        (scoreEarned) => this.onMiniGameCompleted(stageKey, scoreEarned),
        (failReason) => this.onStageFailed(failReason)
      );
    } else {
      console.error(`Game module for ${stageKey} not found.`);
      this.onStageFailed(`Module ${stageKey} failed to initialize.`);
    }

    requestAnimationFrame(() => {
      if (module && typeof module.resizeCanvas === 'function') {
        module.resizeCanvas();
      }
    });
  }

  onStageFailed(reason = 'Mission objective failed before completion.') {
    this.closeBriefingAndStartGame();
    this.cleanupActiveModule();

    if (window.soundEngine?.playError) window.soundEngine.playError();
    this.shakeScreen(450, 'heavy');
    this.triggerHitStopFlash('rgba(255, 59, 92, 0.45)');

    const modal = document.getElementById('modal-mission-failed');
    const reasonEl = document.getElementById('fail-reason-text');
    const stageEl = document.getElementById('fail-stage-val');
    const scoreEl = document.getElementById('fail-score-val');

    if (reasonEl) reasonEl.textContent = reason;
    if (stageEl) {
      stageEl.textContent = this.isBossStageActive
        ? 'FINAL BOSS SHOWDOWN'
        : `STAGE ${this.currentGameIndex + 1} / 10`;
    }
    if (scoreEl) scoreEl.textContent = this.totalScore.toString().padStart(4, '0');

    if (modal) modal.classList.remove('hidden');
  }

  hideMissionFailedModal() {
    document.getElementById('modal-mission-failed')?.classList.add('hidden');
  }

  endRunAndSaveScore() {
    this.hideMissionFailedModal();
    this.stopGlobalTimer();
    this.cleanupActiveModule();

    const clearedCount = this.stageKeys.filter(k => this.stagesMeta[k].earned).length;
    const achievedRank = clearedCount >= 8 ? 'Avenger Elite' : clearedCount >= 4 ? 'Sector Guardian' : 'Cadet Defender';

    const result = window.leaderboardManager.saveRun({
      name: this.playerName,
      score: this.totalScore,
      stones: clearedCount,
      rank: `${achievedRank} (Stg ${Math.min(10, clearedCount + (this.isBossStageActive ? 0 : 1))}/10)`,
      time: this.elapsedSeconds
    });

    this.resetGame();
    this.showFloatingText(`SCORE SAVED! RANK #${result.rankPosition}`, window.innerWidth / 2, 110, '#fbbf24');
  }

  shakeScreen(duration = 300, intensity = 'medium') {
    const target = document.getElementById('screen-game') || document.getElementById('screen-gauntlet') || document.body;
    const cls = intensity === 'heavy' ? 'shake-heavy' : (intensity === 'light' ? 'shake-light' : 'shake-active');
    target.classList.add(cls);
    setTimeout(() => target.classList.remove(cls), duration);
  }

  showFloatingText(text, x, y, color = '#38bdf8') {
    const el = document.createElement('div');
    el.className = 'floating-score-popup';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 850);
  }

  getHeroCompanionData(stageKey) {
    const heroes = {
      space: { title: 'IRON MAN', color: '#00e5ff', image: 'assets/images/characters/ironman.png', defaultMsg: '"Get all Golden Keys and reach the exit before fuel runs out!"' },
      mind: { title: 'DOCTOR STRANGE', color: '#ffd700', image: 'assets/images/characters/doctor_strange.png', defaultMsg: '"Watch the glowing symbols and click them in the exact order!"' },
      codebreaker: { title: 'IRON MAN', color: '#38bdf8', image: 'assets/images/characters/ironman.png', defaultMsg: '"Drag to connect matching colored dots without crossing wires!"' },
      reality: { title: 'SCARLET WITCH', color: '#ff2a6d', image: 'assets/images/characters/scarlet_witch.png', defaultMsg: '"Click tiles next to the empty box to put 1 to 8 in order!"' },
      ricochet: { title: 'CAPTAIN AMERICA', color: '#3b82f6', image: 'assets/images/characters/captain_america.png', defaultMsg: '"Bounce the shield off walls to hit all 3 targets in 1 throw!"' },
      power: { title: 'THOR', color: '#c048ff', image: 'assets/images/characters/thor.png', defaultMsg: '"Click the purple circles in order: 1 → 2 → 3 → 4!"' },
      stormbreaker: { title: 'THOR', color: '#a855f7', image: 'assets/images/characters/thor.png', defaultMsg: '"Turn the pipes to connect lightning to all 3 stations!"' },
      time: { title: 'DOCTOR STRANGE', color: '#00ff9d', image: 'assets/images/characters/doctor_strange.png', defaultMsg: '"Press SPACE when the glowing dot reaches the top line!"' },
      soul: { title: 'CAPTAIN AMERICA', color: '#ff8800', image: 'assets/images/characters/captain_america.png', defaultMsg: '"Fill every row, column, and 2x2 box with all 4 symbols!"' },
      quantum: { title: 'IRON MAN', color: '#22d3ee', image: 'assets/images/characters/ironman.png', defaultMsg: '"Catch 8 Blue Energy Cells and shoot Red Drones!"' }
    };
    return heroes[stageKey] || heroes.space;
  }

  updateHeroCompanion(stageKey, state = 'ready', customMsg = null) {
    const comp = document.getElementById('hud-hero-companion');
    if (!comp) return;

    const data = this.getHeroCompanionData(stageKey);
    const svgSlot = document.getElementById('companion-svg-slot');
    const titleEl = document.getElementById('companion-hero-title');
    const msgEl = document.getElementById('companion-message-text');
    const avatarBox = document.getElementById('companion-avatar-box');

    if (svgSlot) svgSlot.innerHTML = `<img src="${data.image}" alt="${data.title}" class="hero-companion-img">`;
    if (titleEl) {
      titleEl.textContent = data.title;
      titleEl.style.color = data.color;
    }
    if (msgEl) {
      msgEl.textContent = customMsg || data.defaultMsg;
      this.currentHeroDefaultMsg = data.defaultMsg;
    }
    if (avatarBox) {
      avatarBox.style.borderColor = data.color;
      avatarBox.style.boxShadow = `0 0 20px ${data.color}95`;
    }
    comp.style.borderColor = `${data.color}90`;
    comp.classList.remove('hidden');
  }

  triggerHeroReaction(reactionType = 'score', customMsg = null) {
    const comp = document.getElementById('hud-hero-companion');
    if (!comp || comp.classList.contains('hidden')) return;

    const normType = (reactionType === 'damage') ? 'hurt' : reactionType;
    const cls = `reaction-${normType}`;
    comp.classList.remove('reaction-score', 'reaction-hurt', 'reaction-combo', 'reaction-damage');
    void comp.offsetWidth;
    comp.classList.add(cls);

    if (customMsg) {
      const msgEl = document.getElementById('companion-message-text');
      if (msgEl) {
        msgEl.textContent = customMsg;
        if (this.heroMsgResetTimer) clearTimeout(this.heroMsgResetTimer);
        this.heroMsgResetTimer = setTimeout(() => {
          if (this.currentHeroDefaultMsg) msgEl.textContent = this.currentHeroDefaultMsg;
        }, 2400);
      }
    }

    setTimeout(() => comp.classList.remove(cls), 600);
  }

  togglePause() {
    this.setPaused(!this.isPaused);
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
    const modal = document.getElementById('modal-game-paused');
    const icon = document.getElementById('pause-btn-icon');
    const txt = document.getElementById('pause-btn-text');
    if (modal) {
      if (this.isPaused) modal.classList.remove('hidden');
      else modal.classList.add('hidden');
    }
    if (icon) icon.textContent = this.isPaused ? '▶' : '⏸';
    if (txt) txt.textContent = this.isPaused ? 'RESUME' : 'PAUSE';
  }

  retryCurrentStage() {
    this.setPaused(false);
    this.hideMissionFailedModal();
    if (this.isBossStageActive) {
      this.launchGauntletSequence();
      return;
    }
    this.startActiveMiniGame(this.currentGameIndex);
  }

  updateGameHeader(stageKey, stageNum = 1) {
    const meta = {
      space: { badge: `STAGE ${stageNum}: SPACE STONE`, badgeClass: 'badge-space', concept: 'HERO: IRON MAN', instruction: 'Space Maze: Collect all Golden Keys, use portals, and reach the exit!' },
      mind: { badge: `STAGE ${stageNum}: MIND STONE`, badgeClass: 'badge-mind', concept: 'HERO: DOCTOR STRANGE', instruction: 'Symbol Memory: Watch the glowing symbols and click them in the exact order!' },
      codebreaker: { badge: `STAGE ${stageNum}: IRON MAN`, badgeClass: 'badge-codebreaker', concept: 'HERO: IRON MAN', instruction: 'Power Wire Connect: Drag between matching colored dots without crossing wires!' },
      reality: { badge: `STAGE ${stageNum}: REALITY STONE`, badgeClass: 'badge-reality', concept: 'HERO: SCARLET WITCH', instruction: 'Slide the Tiles: Click tiles next to the empty box to put 1 to 8 in order!' },
      ricochet: { badge: `STAGE ${stageNum}: CAPTAIN AMERICA`, badgeClass: 'badge-ricochet', concept: 'HERO: CAPTAIN AMERICA', instruction: 'Shield Bounce: Hit all 3 red targets in ONE throw! Avoid the red bar!' },
      power: { badge: `STAGE ${stageNum}: POWER STONE`, badgeClass: 'badge-power', concept: 'HERO: THOR', instruction: 'Hit Cores in Order: Click purple circles 1 → 2 → 3 → 4 and avoid red bombs!' },
      stormbreaker: { badge: `STAGE ${stageNum}: THOR`, badgeClass: 'badge-stormbreaker', concept: 'HERO: THOR', instruction: 'Connect Power Pipes: Click tiles to turn pipes and power all 3 stations!' },
      time: { badge: `STAGE ${stageNum}: TIME STONE`, badgeClass: 'badge-time', concept: 'HERO: DOCTOR STRANGE', instruction: 'Stop Spinning Rings: Press SPACE when each glowing dot hits the top line!' },
      soul: { badge: `STAGE ${stageNum}: SOUL STONE`, badgeClass: 'badge-soul', concept: 'HERO: CAPTAIN AMERICA', instruction: '4x4 Symbol Grid: Fill every row, column, and 2x2 box with all 4 symbols!' },
      quantum: { badge: `STAGE ${stageNum}: IRON MAN`, badgeClass: 'badge-quantum', concept: 'HERO: IRON MAN', instruction: 'Protect the Tesseract: Catch 8 Blue Energy Cells & shoot Red Drones!' }
    };

    const info = meta[stageKey];
    if (!info) return;

    const badge = document.getElementById('game-stone-badge');
    const concept = document.getElementById('game-cs-concept');
    const instruct = document.getElementById('game-instructions');

    if (badge) {
      badge.textContent = info.badge;
      badge.className = `stone-badge ${info.badgeClass}`;
    }
    if (concept) concept.textContent = info.concept;
    if (instruct) instruct.textContent = info.instruction;
  }

  getGameModule(stageKey) {
    switch (stageKey) {
      case 'space': return window.spaceStoneGame;
      case 'mind': return window.mindStoneGame;
      case 'codebreaker': return window.infinityCodebreakerGame;
      case 'reality': return window.realityStoneGame;
      case 'ricochet': return window.shieldRicochetGame;
      case 'power': return window.powerStoneGame;
      case 'stormbreaker': return window.stormbreakerGridGame;
      case 'time': return window.timeStoneGame;
      case 'soul': return window.soulStoneGame;
      case 'quantum': return window.quantumBalanceGame;
      default: return null;
    }
  }

  onMiniGameCompleted(stageKey, pointsEarned) {
    window.soundEngine.playSuccess();
    this.stagesMeta[stageKey].earned = true;
    this.stagesMeta[stageKey].score = pointsEarned;
    this.addScore(pointsEarned);
    this.triggerHitStopFlash('rgba(16, 185, 129, 0.35)');
    this.spawnParticleBurst(window.innerWidth / 2, window.innerHeight / 2, this.stagesMeta[stageKey].color, 24);

    const sock = document.getElementById(`socket-${stageKey}`);
    if (sock) {
      sock.classList.remove('socket-active');
      sock.classList.add('socket-earned');
    }

    const container = document.getElementById('game-board-container');
    if (container) {
      const splash = document.createElement('div');
      splash.className = 'stage-clear-overlay';
      const nextText = this.currentGameIndex + 1 < this.stageKeys.length
        ? `Going to Stage ${this.currentGameIndex + 2} / 10...`
        : 'All 10 Stages Cleared! Powering up the Infinity Gauntlet!';
      splash.innerHTML = `
        <div style="font-size:3.5rem;">✨</div>
        <h2 class="title-font glow-text-gold" style="font-size:2rem;">${this.stagesMeta[stageKey].name.toUpperCase()} CLEARED!</h2>
        <p style="color:#38bdf8; font-family:var(--font-mono); font-size:1.35rem; font-weight:800;">+${pointsEarned} POINTS</p>
        <p style="color:var(--text-dim); font-size:0.95rem;">${nextText}</p>
      `;
      container.appendChild(splash);
    }

    setTimeout(() => {
      this.launchMiniGame(this.currentGameIndex + 1);
    }, 1500);
  }

  launchGauntletSequence() {
    this.cleanupActiveModule();
    this.hideMissionFailedModal();
    this.isBossStageActive = true;

    this.showScreen('screen-gauntlet');
    document.body.dataset.stone = 'gauntlet';

    const stageCounterEl = document.getElementById('hud-stage-counter');
    if (stageCounterEl) stageCounterEl.textContent = 'FINAL BOSS';

    if (window.gauntletActivation) {
      window.gauntletActivation.start(
        (bossBonus) => {
          this.isBossStageActive = false;
          this.isPaused = false;
          if (typeof bossBonus === 'number' && bossBonus > 0) this.addScore(bossBonus);
          this.onVictory();
        },
        (failReason) => {
          this.onStageFailed(failReason || 'Thanos Overwhelmed the Avengers!');
        }
      );
    } else {
      setTimeout(() => this.onVictory(), 2500);
    }
  }

  onVictory() {
    this.stopGlobalTimer();
    this.isBossStageActive = false;
    this.isPaused = false;
    window.soundEngine.playVictoryFanfare();
    this.showScreen('screen-victory');
    document.body.dataset.stone = 'victory';

    let rank = 'Cadet Defender';
    if (this.totalScore >= 12000) rank = 'Sorcerer Supreme';
    else if (this.totalScore >= 9000) rank = 'Avenger Prime';
    else if (this.totalScore >= 6000) rank = 'Galactic Guardian';

    const result = window.leaderboardManager.saveRun({
      name: this.playerName,
      score: this.totalScore,
      stones: 10,
      rank: `${rank} (10/10)`,
      time: this.elapsedSeconds
    });

    const rankBadge = document.getElementById('victory-rank-badge');
    const finalScoreEl = document.getElementById('victory-final-score');
    const totalTimeEl = document.getElementById('victory-total-time');

    if (rankBadge) rankBadge.textContent = `★ ${rank.toUpperCase()} ★`;
    if (finalScoreEl) finalScoreEl.textContent = this.totalScore.toString().padStart(4, '0');
    if (totalTimeEl) totalTimeEl.textContent = window.leaderboardManager.formatTime(this.elapsedSeconds);

    const stonesGrid = document.getElementById('victory-stones-grid');
    if (stonesGrid) {
      stonesGrid.innerHTML = this.stageKeys.map(k => `
        <div class="stone-score-chip">
          <span class="stone-score-name">${this.stagesMeta[k].name}</span>
          <span class="stone-score-val" style="color:${this.stagesMeta[k].color};">+${this.stagesMeta[k].score}</span>
        </div>
      `).join('');
    }

    this.renderVictoryLeaderboard(result.entry.timestamp);
    this.renderWelcomeLeaderboard();
  }

  renderVictoryLeaderboard(currentTimestamp) {
    const tbody = document.getElementById('victory-leaderboard-tbody');
    if (!tbody) return;

    const scores = window.leaderboardManager.getTop10();
    tbody.innerHTML = scores.map((item, idx) => {
      const isCurrent = item.timestamp === currentTimestamp;
      return `
        <tr class="${isCurrent ? 'current-run-highlight' : ''}">
          <td style="font-weight:800; color:${idx === 0 ? '#fbbf24' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#fb923c' : 'var(--text-dim)'};">#${idx + 1}</td>
          <td style="font-weight:600; color:${isCurrent ? '#38bdf8' : '#ffffff'};">${this.escapeHTML(item.name)} ${isCurrent ? '★ (YOU)' : ''}</td>
          <td style="font-family:var(--font-mono); font-weight:700; color:#38bdf8;">${item.score}</td>
          <td style="font-size:0.75rem; color:#d8b4fe;">${item.rank}</td>
          <td style="text-align:right; font-family:var(--font-mono); color:var(--text-dim);">${window.leaderboardManager.formatTime(item.time)}</td>
        </tr>
      `;
    }).join('');
  }

  resetGame() {
    this.cleanupActiveModule();
    this.hideMissionFailedModal();
    this.stopGlobalTimer();
    this.isBossStageActive = false;
    this.isPaused = false;
    this.totalScore = 0;
    this.currentGameIndex = 0;
    this.updateHUDScore(0);
    this.showScreen('screen-welcome');
    this.renderWelcomeLeaderboard();
    const input = document.getElementById('player-name-input');
    if (input) {
      input.value = '';
      input.focus();
    }
  }

  escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

function initInfinityApp() {
  if (!window.gameManager) {
    try {
      window.gameManager = new GameManager();
    } catch (e) {
      console.warn('GameManager init deferred:', e);
    }
  }
}

initInfinityApp();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initInfinityApp);
}
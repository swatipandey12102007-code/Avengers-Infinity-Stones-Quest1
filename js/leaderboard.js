/**
 * ============================================================================
 * INFINITY GAUNTLET CHALLENGE - LEADERBOARD MANAGER
 * Real Visitors Only: Zero dummy/seeded scores. Clean empty-state support.
 * ============================================================================
 */

class LeaderboardManager {
  constructor() {
    this.storageKey = 'infinity_gauntlet_leaderboard_real_v2';
    this.cleanLegacyDummyScores();
  }

  cleanLegacyDummyScores() {
    try {
      const legacyKey = 'infinity_gauntlet_leaderboard_v1';
      const legacy = localStorage.getItem(legacyKey);
      if (legacy) {
        if (legacy.includes('Tony Stark') || legacy.includes('Shuri (Wakanda CS)')) {
          localStorage.removeItem(legacyKey);
        }
      }
    } catch (e) {}
  }

  getDefaultScores() {
    return [];
  }

  getScores() {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed.sort((a, b) => b.score - a.score);
        }
      }
    } catch (e) {
      console.warn('LocalStorage error reading leaderboard:', e);
    }
    return [];
  }

  getTop5() {
    return this.getScores().slice(0, 5);
  }

  getTop10() {
    return this.getScores().slice(0, 10);
  }

  hasScores() {
    return this.getScores().length > 0;
  }

  getEmptyStateHTML() {
    return `
      <div class="leaderboard-empty-state">
        <div class="empty-state-badge">★ MISSION STANDBY ★</div>
        <div class="empty-state-text">NO CHAMPIONS YET — BE THE FIRST AVENGER TO CLAIM #1!</div>
        <div class="empty-state-sub">Launch your mission and secure the stones to set the high score.</div>
      </div>
    `;
  }

  saveRun({ name, score, stones = 6, rank = 'Galactic Guardian', time = 180 }) {
    const scores = this.getScores();
    const cleanName = (name && name.trim()) ? name.trim().slice(0, 24) : 'Cadet Avenger';
    const now = new Date();
    const dateStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const newEntry = {
      name: cleanName,
      score: Math.max(0, Math.floor(score)),
      stones: stones,
      rank: rank,
      time: Math.floor(time),
      date: dateStr,
      timestamp: Date.now()
    };

    scores.push(newEntry);
    scores.sort((a, b) => b.score - a.score);

    const trimmed = scores.slice(0, 30);
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(trimmed));
    } catch (e) {
      console.warn('Failed to save score to localStorage:', e);
    }

    const rankPos = scores.findIndex(item => item.timestamp === newEntry.timestamp) + 1;
    return {
      rankPosition: rankPos > 0 ? rankPos : scores.length,
      isTop10: rankPos <= 10,
      entry: newEntry
    };
  }

  resetLeaderboard() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify([]));
    } catch (e) {
      console.warn('Failed to reset leaderboard:', e);
    }
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

window.leaderboardManager = new LeaderboardManager();
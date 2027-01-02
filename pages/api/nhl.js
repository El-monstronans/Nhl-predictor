export default async function handler(req, res) {
  const BASE = ['https://api-web', 'nhle', 'com/v1'].join('.');
  const dateParam = req.query.date || 'now';
  const selectedGameId = req.query.gameId ? Number(req.query.gameId) : null;

  const poissonAtLeast = (lambda, k) => {
    if (lambda <= 0) return 0;
    let sum = 0;
    let term = Math.exp(-lambda);
    for (let i = 0; i < k; i++) {
      sum += term;
      term = (term * lambda) / (i + 1);
    }
    return Math.max(0, Math.min(0.99, 1 - sum));
  };

  const toiToSeconds = (toiStr) => {
    if (!toiStr || typeof toiStr !== 'string') return 0;
    const parts = toiStr.split(':').map(Number);
    if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) return 0;
    return parts[0] * 60 + parts[1];
  };

  const secondsToToi = (sec) => {
    const abs = Math.round(Math.abs(sec));
    const m = Math.floor(abs / 60);
    const s = abs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const safeFetchJson = async (url) => {
    try {
      const r = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0',
        },
      });
      if (!r.ok) return null;
      const text = await r.text();
      if (!text || text.trim().startsWith('<')) return null;
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  const parisToday = new Date().toLocaleDateString('en-CA', {
    timeZone: 'Europe/Paris',
  });
  const resolvedDate = dateParam === 'now' ? parisToday : dateParam;

  const [ry, rm, rd] = resolvedDate.split('-').map(Number);
  const yesterdayDate = new Date(Date.UTC(ry, rm - 1, rd - 1))
    .toISOString()
    .slice(0, 10);

  try {
    const [schedData, yesterdayData, standData, ptsData, goalsData, assistsData, shotsData] =
      await Promise.all([
        safeFetchJson(`${BASE}/schedule/${resolvedDate}`),
        safeFetchJson(`${BASE}/schedule/${yesterdayDate}`),
        safeFetchJson(`${BASE}/standings/now`),
        safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=points&limit=35`),
        safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=goals&limit=35`),
        safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=assists&limit=35`),
        safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=shotsOnGoal&limit=35`),
      ]);

    const b2bTeams = new Set();
    const yDayObj = (yesterdayData?.gameWeek || []).find((d) => d.date === yesterdayDate);
    for (const yg of yDayObj?.games || []) {
      if (yg.homeTeam?.abbrev) b2bTeams.add(yg.homeTeam.abbrev);
      if (yg.awayTeam?.abbrev) b2bTeams.add(yg.awayTeam.abbrev);
    }

    const formatLeaderList = (arr) =>
      (arr || []).map((item, idx) => {
        const firstName = item.firstName?.default || '';
        const lastName = item.lastName?.default || '';
        const posCode = item.position || 'C';
        return {
          rank: idx + 1,
          id: item.id,
          name: `${firstName} ${lastName}`.trim(),
          lastName,
          number: item.sweaterNumber || '',
          team: item.teamAbbrev || '',
          teamName: item.teamName?.default || item.teamAbbrev || '',
          position: posCode === 'D' ? 'Défenseur' : 'Attaquant',
          posCode,
          value: Number(item.value || 0),
          streaks: { points: 0, goals: 0, assists: 0, shots: 0 },
        };
      });

    const leaders = {
      points: formatLeaderList(ptsData?.points),
      goals: formatLeaderList(goalsData?.goals),
      assists: formatLeaderList(assistsData?.assists),
      shots: formatLeaderList(shotsData?.shotsOnGoal || shotsData?.shots),
    };

    const topIds = new Set();
    for (const cat of ['points', 'goals', 'assists', 'shots']) {
      for (const item of leaders[cat].slice(0, 12)) {
        topIds.add(item.id);
      }
    }

    const logsCache = new Map();
    await Promise.all(
      Array.from(topIds).map(async (pid) => {
        const logData = await safeFetchJson(`${BASE}/player/${pid}/game-log/now`);
        if (logData?.gameLog && logData.gameLog.length > 0) {
          logsCache.set(pid, logData.gameLog);
        }
      })
    );

    const calcStreak = (logs, key) => {
      let s = 0;
      for (const g of logs || []) {
        const val = key === 'shots' ? (g.shots ?? g.sog ?? 0) : (g[key] || 0);
        if (val >= 1) s++;
        else break;
      }
      return s;
    };

    for (const cat of ['points', 'goals', 'assists', 'shots']) {
      for (const item of leaders[cat]) {
        const logs = logsCache.get(item.id);
        if (logs) {
          item.streaks = {
            points: calcStreak(logs, 'points'),
            goals: calcStreak(logs, 'goals'),
            assists: calcStreak(logs, 'assists'),
            shots: calcStreak(logs, 'shots'),
          };
        }
      }
    }

    if (!schedData) {
      return res.status(502).json({ error: 'API NHL temporairement indisponible.' });
    }

    const gameWeek = (schedData.gameWeek || []).map((d) => ({
      date: d.date,
      numberOfGames: d.numberOfGames || (d.games ? d.games.length : 0),
    }));

    const targetDate = resolvedDate;
    const dayObj =
      (schedData.gameWeek || []).find((d) => d.date === targetDate) ||
      schedData.gameWeek?.[0];
    const rawGames = dayObj?.games || [];

    const teamsGA = {};
    const teamsGF = {};
    const teamSplits = {};
    const teamListGA = [];
    let totalGA = 0;

    for (const t of standData?.standings || []) {
      const abbrev = t.teamAbbrev?.default;
      if (abbrev && t.gamesPlayed > 0) {
        const gaPerGame = Number((t.goalAgainst / t.gamesPlayed).toFixed(2));
        const gfPerGame = Number((t.goalFor / t.gamesPlayed).toFixed(2));
        const homeGp = (t.homeWins || 0) + (t.homeLosses || 0) + (t.homeOtLosses || 0) || 1;
        const roadGp = (t.roadWins || 0) + (t.roadLosses || 0) + (t.roadOtLosses || 0) || 1;

        teamsGA[abbrev] = gaPerGame;
        teamsGF[abbrev] = gfPerGame;
        teamSplits[abbrev] = {
          record: `${t.wins}-${t.losses}-${t.otLosses}`,
          homeRecord: `${t.homeWins}-${t.homeLosses}-${t.homeOtLosses}`,
          roadRecord: `${t.roadWins}-${t.roadLosses}-${t.roadOtLosses}`,
          homeGFG: Number(((t.homeGoalsFor ?? t.goalFor) / homeGp).toFixed(2)),
          homeGAG: Number(((t.homeGoalsAgainst ?? t.goalAgainst) / homeGp).toFixed(2)),
          roadGFG: Number(((t.roadGoalsFor ?? t.goalFor) / roadGp).toFixed(2)),
          roadGAG: Number(((t.roadGoalsAgainst ?? t.goalAgainst) / roadGp).toFixed(2)),
        };
        teamListGA.push({ abbrev, gaPerGame });
        totalGA += gaPerGame;
      }
    }

    teamListGA.sort((a, b) => a.gaPerGame - b.gaPerGame);
    const teamsGARank = {};
    teamListGA.forEach((item, idx) => {
      teamsGARank[item.abbrev] = idx + 1;
    });

    const countTeams = teamListGA.length;
    const leagueAvgGA = countTeams > 0 ? totalGA / countTeams : 3.05;

    const allTeamAbbrevs = new Set();
    for (const g of rawGames) {
      if (g.homeTeam?.abbrev) allTeamAbbrevs.add(g.homeTeam.abbrev);
      if (g.awayTeam?.abbrev) allTeamAbbrevs.add(g.awayTeam.abbrev);
    }

    const clubStatsCache = {};
    await Promise.all(
      Array.from(allTeamAbbrevs).map(async (abbrev) => {
        const cData = await safeFetchJson(`${BASE}/club-stats/${abbrev}/now`);
        if (cData) clubStatsCache[abbrev] = cData;
      })
    );

        const buildGoalieInfo = (abbrev, isB2B) => {
      const goalies = [...(clubStatsCache[abbrev]?.goalies || [])]
        .filter((gl) => (gl.gamesPlayed || 0) > 0)
        .sort(
          (a, b) =>
            (b.gamesStarted || b.gamesPlayed || 0) - (a.gamesStarted || a.gamesPlayed || 0)
        );
      if (!goalies.length) {
        return { name: 'À confirmer', savePctg: 0.903, gaa: 2.95, role: 'Titulaire', isBackup: false };
      }
      const isBackup = isB2B && goalies.length > 1;
      const g = isBackup ? goalies[1] : goalies[0];
      return {
        name: `${g.firstName?.default || ''} ${g.lastName?.default || ''}`.trim(),
        savePctg: Number((g.savePctg || 0.903).toFixed(3)),
        gaa: Number((g.goalsAgainstAverage || 2.95).toFixed(2)),
        gamesPlayed: g.gamesPlayed || 0,
        wins: g.wins || 0,
        role: isBackup ? 'Remplaçant (B2B)' : 'Titulaire probable',
        isBackup,
      };
    };

    const buildTop3Uniform = (abbrev) => {
      const skaters = [...(clubStatsCache[abbrev]?.skaters || [])]
        .filter((s) => (s.gamesPlayed || 0) > 0)
        .sort((a, b) => (b.points || 0) - (a.points || 0) || (b.goals || 0) - (a.goals || 0))
        .slice(0, 3);
      return skaters.map((s) => {
        const gp = s.gamesPlayed || 1;
        return {
          id: s.playerId,
          name: `${s.firstName?.default || ''} ${s.lastName?.default || ''}`.trim(),
          position: s.positionCode || 'C',
          goals: s.goals || 0,
          assists: s.assists || 0,
          points: s.points || 0,
          shotsPerGame: Number(((s.shots || 0) / gp).toFixed(2)),
        };
      });
    };

    const games = rawGames.map((g) => {
      const home = g.homeTeam?.abbrev;
      const away = g.awayTeam?.abbrev;
      const homeB2B = b2bTeams.has(home);
      const awayB2B = b2bTeams.has(away);

      const homeGoalie = buildGoalieInfo(home, homeB2B);
      const awayGoalie = buildGoalieInfo(away, awayB2B);

      const hSplit = teamSplits[home] || {};
      const aSplit = teamSplits[away] || {};

      const homeGF = hSplit.homeGFG || teamsGF[home] || 3.05;
      const awayGF = aSplit.roadGFG || teamsGF[away] || 3.05;
      const homeGA = hSplit.homeGAG || teamsGA[home] || leagueAvgGA;
      const awayGA = aSplit.roadGAG || teamsGA[away] || leagueAvgGA;

      const awayGoalieFactor = (1 - awayGoalie.savePctg) / (1 - 0.903);
      const homeGoalieFactor = (1 - homeGoalie.savePctg) / (1 - 0.903);
      const homeFatigue = homeB2B ? 0.95 : 1.0;
      const awayFatigue = awayB2B ? 0.91 : 1.0;

      const expHome = Math.max(
        1.35,
        Math.min(5.2, ((homeGF + awayGA) / 2) * 1.05 * (0.7 + 0.3 * awayGoalieFactor) * homeFatigue)
      );
      const expAway = Math.max(
        1.35,
        Math.min(5.2, ((awayGF + homeGA) / 2) * 0.95 * (0.7 + 0.3 * homeGoalieFactor) * awayFatigue)
      );

      let pHome = 0;
      let pDraw = 0;
      let pAway = 0;
      let pHomePL = 0;
      let pAwayPL = 0;
      const exactScores = [];
      const fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];

      for (let i = 0; i <= 8; i++) {
        const pi = (Math.pow(expHome, i) * Math.exp(-expHome)) / fact[i];
        for (let j = 0; j <= 8; j++) {
          const pj = (Math.pow(expAway, j) * Math.exp(-expAway)) / fact[j];
          const p = pi * pj;
          if (i > j) pHome += p;
          else if (i === j) pDraw += p;
          else pAway += p;

          if (i - j >= 2) pHomePL += p;
          if (j - i >= 2) pAwayPL += p;
          exactScores.push({ score: `${i}-${j}`, prob: p });
        }
      }

      exactScores.sort((a, b) => b.prob - a.prob);
      const sumP = pHome + pDraw + pAway || 1;
      const nHome60 = pHome / sumP;
      const nDraw60 = pDraw / sumP;
      const nAway60 = pAway / sumP;

      const otShareHome = expHome / (expHome + expAway);
      const pHomeML = nHome60 + nDraw60 * otShareHome;
      const pAwayML = nAway60 + nDraw60 * (1 - otShareHome);

      const favSide = pHomeML >= pAwayML ? 'HOME' : 'AWAY';
      const favTeam = favSide === 'HOME' ? home : away;
      const favProb = Math.round(Math.max(pHomeML, pAwayML) * 100);
      const favB2B = favSide === 'HOME' ? homeB2B : awayB2B;
      const dogB2B = favSide === 'HOME' ? awayB2B : homeB2B;
      const favGoalie = favSide === 'HOME' ? homeGoalie : awayGoalie;
      const dogGoalie = favSide === 'HOME' ? awayGoalie : homeGoalie;
      const svDiff = Number((favGoalie.savePctg - dogGoalie.savePctg).toFixed(3));

      const warnings = [];
      const strengths = [];
      let score = 0;

      if (favProb >= 60) {
        score += 2;
        strengths.push(`Favori net (${favProb}% ≥ 60%)`);
      } else if (favProb < 58) {
        score -= 2;
        warnings.push(`Équilibre / Pile ou face (${favProb}% < 58%)`);
      }

      if (favB2B && favSide === 'AWAY') {
        score -= 2;
        warnings.push(`${favTeam} en Back-to-Back à l'extérieur`);
      } else if (favB2B) {
        score -= 1;
        warnings.push(`${favTeam} en Back-to-Back à domicile`);
      } else if (dogB2B) {
        score += 1;
        strengths.push(`Adversaire en Back-to-Back`);
      }

      if (favGoalie.savePctg >= 0.91 && dogGoalie.savePctg <= 0.895) {
        score += 2;
        strengths.push(`Duel gardiens favorable (${favGoalie.savePctg.toFixed(3)} vs ${dogGoalie.savePctg.toFixed(3)})`);
      } else if (svDiff >= 0.012) {
        score += 1;
        strengths.push(`Avantage SV% gardien (+${svDiff.toFixed(3)})`);
      } else if (favGoalie.savePctg < 0.895) {
        score -= 1;
        warnings.push(`Gardien favori sous .895 SV% (${favGoalie.savePctg.toFixed(3)})`);
      }

      const isReliable = favProb >= 60 && !(favB2B && favSide === 'AWAY') && score >= 2;

      const odds = {
        home: Number((1 / nHome60).toFixed(2)),
        draw: Number((1 / nDraw60).toFixed(2)),
        away: Number((1 / nAway60).toFixed(2)),
      };

      return {
        id: g.id,
        startTimeUTC: g.startTimeUTC,
        venue: g.venue?.default || '',
        gameState: g.gameState,
        odds,
        analysis: {
          isReliable,
          reliabilityScore: score,
          favSide,
          favTeam,
          favProb,
          strengths,
          warnings,
          xGHome: Number(expHome.toFixed(2)),
          xGAway: Number(expAway.toFixed(2)),
          periods: [
            { label: 'P1', home: Number((expHome * 0.29).toFixed(2)), away: Number((expAway * 0.29).toFixed(2)) },
            { label: 'P2', home: Number((expHome * 0.35).toFixed(2)), away: Number((expAway * 0.35).toFixed(2)) },
            { label: 'P3', home: Number((expHome * 0.36).toFixed(2)), away: Number((expAway * 0.36).toFixed(2)) },
          ],
          topScores: exactScores.slice(0, 4).map((s) => ({
            score: s.score,
            prob: Number((s.prob * 100).toFixed(1)),
          })),
          markets: {
            probHome60: Math.round(nHome60 * 100),
            probDraw60: Math.round(nDraw60 * 100),
            probAway60: Math.round(nAway60 * 100),
            homeML: Number((1 / pHomeML).toFixed(2)),
            awayML: Number((1 / pAwayML).toFixed(2)),
            probHomeML: Math.round(pHomeML * 100),
            probAwayML: Math.round(pAwayML * 100),
            homePL: Number((1 / Math.max(0.02, pHomePL)).toFixed(2)),
            awayPL: Number((1 / Math.max(0.02, pAwayPL)).toFixed(2)),
            probHomePL: Math.round(pHomePL * 100),
            probAwayPL: Math.round(pAwayPL * 100),
          },
          homeSplits: hSplit,
          awaySplits: aSplit,
          homeB2B,
          awayB2B,
          homeGoalie,
          awayGoalie,
          homeTop3: buildTop3Uniform(home),
          awayTop3: buildTop3Uniform(away),
        },
        home: {
          abbrev: home,
          name:
            `${g.homeTeam?.placeName?.default || ''} ${g.homeTeam?.commonName?.default || ''}`.trim() ||
            home,
          score: g.homeTeam?.score ?? null,
          sog: g.homeTeam?.sog ?? null,
          gaPerGame: Number((teamsGA[home] || leagueAvgGA).toFixed(2)),
          gaRank: teamsGARank[home] || 16,
        },
        away: {
          abbrev: away,
          name:
            `${g.awayTeam?.placeName?.default || ''} ${g.awayTeam?.commonName?.default || ''}`.trim() ||
            away,
          score: g.awayTeam?.score ?? null,
          sog: g.awayTeam?.sog ?? null,
          gaPerGame: Number((teamsGA[away] || leagueAvgGA).toFixed(2)),
          gaRank: teamsGARank[away] || 16,
        },
      };
    });

    if (games.length === 0) {
      return res.status(200).json({
        date: dayObj?.date || targetDate,
        gameWeek,
        games: [],
        players: [],
        leaders,
      });
    }

    const teamMatchMap = {};
    for (const g of games) {
      teamMatchMap[g.home.abbrev] = {
        gameId: g.id,
        opponent: g.away.abbrev,
        teamFullName: g.home.name,
        isHome: true,
      };
      teamMatchMap[g.away.abbrev] = {
        gameId: g.id,
        opponent: g.home.abbrev,
        teamFullName: g.away.name,
        isHome: false,
      };
    }

    const activeGame = games.find((g) => g.id === selectedGameId) || games[0];
    const homeStats = clubStatsCache[activeGame.home.abbrev];
    const awayStats = clubStatsCache[activeGame.away.abbrev];

    const pickTopSkaters = (clubObj, teamAbbrev, count) => {
      const skaters = clubObj?.skaters || [];
      return skaters
        .filter((s) => (s.gamesPlayed || 0) > 0)
        .sort((a, b) => (b.points || 0) - (a.points || 0) || (b.shots || 0) - (a.shots || 0))
        .slice(0, count)
        .map((s) => ({
          id: s.playerId,
          teamAbbrev,
          firstName: s.firstName,
          lastName: s.lastName,
          sweaterNumber: s.sweaterNumber,
          position: s.positionCode,
        }));
    };

    const homeTop = pickTopSkaters(homeStats, activeGame.home.abbrev, 11);
    const awayTop = pickTopSkaters(awayStats, activeGame.away.abbrev, 11);

    const mergedMap = new Map();
    for (const p of [...homeTop, ...awayTop]) {
      mergedMap.set(p.id, p);
    }

    let extraCount = 0;
    for (const p of ptsData?.points || []) {
      if (
        teamMatchMap[p.teamAbbrev] &&
        teamMatchMap[p.teamAbbrev].gameId !== activeGame.id &&
        !mergedMap.has(p.id) &&
        extraCount < 8
      ) {
        mergedMap.set(p.id, p);
        extraCount++;
      }
    }

    const targets = Array.from(mergedMap.values());

    const detailedPlayers = await Promise.all(
      targets.map(async (p) => {
        try {
          const pData = await safeFetchJson(`${BASE}/player/${p.id}/landing`);
          if (!pData) return null;

          let allLogs = logsCache.get(p.id);
          if (!allLogs) {
            const seasonId = String(pData.featuredStats?.season || '20262027');
            const logData = await safeFetchJson(
              `${BASE}/player/${p.id}/game-log/${seasonId}/2`
            );
            allLogs =
              logData?.gameLog && logData.gameLog.length > 0
                ? logData.gameLog
                : pData.last5Games || [];
          }

          const m = teamMatchMap[p.teamAbbrev];
          const season = pData.featuredStats?.regularSeason?.subSeason || {};
          const gp = season.gamesPlayed || 1;

          const last10Logs = allLogs.slice(0, 10);
          const last5Logs = allLogs.slice(0, 5);
          const last4Logs = allLogs.slice(0, 4);

          const todayLog = allLogs.find((g) => Number(g.gameId) === Number(m.gameId));
          const gameActual = todayLog
            ? {
                points: todayLog.points || 0,
                goals: todayLog.goals || 0,
                assists: todayLog.assists || 0,
                shots: todayLog.shots || 0,
              }
            : null;

          const seasonAvgToiSec = toiToSeconds(season.avgToi);
          const recentToiSecs = last5Logs
            .map((g) => toiToSeconds(g.toi))
            .filter((s) => s > 0);
          const recentAvgToiSec =
            recentToiSecs.length > 0
              ? recentToiSecs.reduce((a, b) => a + b, 0) / recentToiSecs.length
              : seasonAvgToiSec;

          const toiDiffSec =
            seasonAvgToiSec > 0 && recentAvgToiSec > 0
              ? Math.round(recentAvgToiSec - seasonAvgToiSec)
              : 0;

          let toiDiff = null;
          if (Math.abs(toiDiffSec) >= 20) {
            const sign = toiDiffSec > 0 ? '+' : '-';
            toiDiff = `${sign}${secondsToToi(toiDiffSec)}`;
          }

          const seasonPpPts = season.powerPlayPoints || 0;
          const recentPpPts = last4Logs.reduce(
            (acc, g) => acc + (g.powerPlayPoints || 0),
            0
          );
          const ppScore =
            seasonPpPts / gp +
            recentPpPts * 0.35 +
            (recentAvgToiSec / 1200) * 0.12;

          const estPpSec =
            ppScore > 0.08
              ? Math.min(255, Math.max(45, Math.round(55 + ppScore * 205)))
              : Math.max(25, Math.round((recentAvgToiSec / 1200) * 55));

          const recentPpScore =
            (last5Logs.length > 0 ? recentPpPts / last5Logs.length : seasonPpPts / gp) * 1.4 +
            (recentAvgToiSec / 1200) * 0.12;
          const estRecentPpSec =
            recentPpScore > 0.08
              ? Math.min(270, Math.max(40, Math.round(55 + recentPpScore * 205)))
              : estPpSec;

          const oppGA = teamsGA[m.opponent] || leagueAvgGA;
          const oppFactor = oppGA / leagueAvgGA;
          const homeFactor = m.isHome ? 1.04 : 0.97;

          const buildStatModel = (key, seasonTotal) => {
            const seasonAvg = (seasonTotal || 0) / gp;
            const seasonChrono = allLogs
              .slice()
              .reverse()
              .map((g) => g[key] || 0);
            const last10Chrono = last10Logs
              .slice()
              .reverse()
              .map((g) => g[key] || 0);
            const last5Recent = last5Logs.map((g) => g[key] || 0);

            const last10Avg =
              last10Chrono.length > 0
                ? last10Chrono.reduce((a, b) => a + b, 0) / last10Chrono.length
                : seasonAvg;

            const last5Avg =
              last5Recent.length > 0
                ? last5Recent.reduce((a, b) => a + b, 0) / last5Recent.length
                : seasonAvg;

            const lambdaSeason = Math.max(
              0.05,
              seasonAvg * oppFactor * homeFactor
            );
            const lambdaCombined = Math.max(
              0.05,
                    (0.35 * seasonAvg + 0.65 * last10Avg) * oppFactor * homeFactor

            );
            const lambdaForm = Math.max(
              0.05,
              last5Avg * oppFactor * homeFactor
            );

            const seasonHitPct =
              allLogs.length > 0
                ? Math.round(
                    (allLogs.filter((g) => (g[key] || 0) >= 1).length /
                      allLogs.length) *
                      100
                  )
                : Math.round(poissonAtLeast(seasonAvg, 1) * 100);

            let streak = 0;
            for (const g of allLogs) {
              if ((g[key] || 0) >= 1) streak++;
              else break;
            }

            const makeProbs = (lam) => ({
              1: Math.round(poissonAtLeast(lam, 1) * 100),
              2: Math.round(poissonAtLeast(lam, 2) * 100),
              3: Math.round(poissonAtLeast(lam, 3) * 100),
              4: Math.round(poissonAtLeast(lam, 4) * 100),
            });

            return {
              seasonTotal: Number(seasonTotal || 0),
              seasonAvg: Number(seasonAvg.toFixed(2)),
              avg10: Number(last10Avg.toFixed(2)),
              proj: Number(lambdaCombined.toFixed(2)),
              projSeason: Number(lambdaSeason.toFixed(2)),
              projForm: Number(lambdaForm.toFixed(2)),
              seasonLogs: seasonChrono,
              last10: last10Chrono,
              seasonHitPct,
              streak,
              probs: makeProbs(lambdaCombined),
              probsSeason: makeProbs(lambdaSeason),
              probsForm: makeProbs(lambdaForm),
            };
          };

          const posCode = p.position || pData.position || 'C';
          const lastName = p.lastName?.default || pData.lastName?.default || '';
          const firstName = p.firstName?.default || pData.firstName?.default || '';

          return {
            id: p.id,
            number: p.sweaterNumber || pData.sweaterNumber || '',
            name: `${firstName} ${lastName}`.trim(),
            lastName,
            position: posCode === 'D' ? 'Défenseur' : 'Attaquant',
            posCode,
            team: p.teamAbbrev,
            teamName: m.teamFullName || p.teamAbbrev,
            opponent: m.opponent,
            isHome: m.isHome,
            gameId: m.gameId,
            gamesPlayed: season.gamesPlayed || allLogs.length || 0,
            gameActual,       
            lastGameDate: allLogs?.[0]?.gameDate || null,
            
            avgPpSec: estPpSec,
            avgPpFormatted: secondsToToi(estPpSec),
            recentPpFormatted: secondsToToi(estRecentPpSec),
            toiSeason:
              seasonAvgToiSec > 0
                ? secondsToToi(seasonAvgToiSec)
                : season.avgToi || '16:30',
            toi5:
              recentAvgToiSec > 0
                ? secondsToToi(recentAvgToiSec)
                : season.avgToi || '16:30',
            toiSeconds: Math.round(recentAvgToiSec),
            toiFormatted:
              recentAvgToiSec > 0
                ? secondsToToi(recentAvgToiSec)
                : season.avgToi || '16:30',
            toiDiff,
            toiDiffSec,
            stats: {
              points: buildStatModel('points', season.points),
              goals: buildStatModel('goals', season.goals),
              assists: buildStatModel('assists', season.assists),
              shots: buildStatModel('shots', season.shots),
            },
          };
        } catch {
          return null;
        }
      })
    );

    const validPlayers = detailedPlayers.filter(Boolean);

    for (const cat of ['points', 'goals', 'assists', 'shots']) {
      for (const item of leaders[cat]) {
        const vp = validPlayers.find((x) => x.id === item.id);
        if (vp?.stats?.[cat]?.streak) {
          item.streaks[cat] = vp.stats[cat].streak;
        }
      }
    }

    const byTeam = {};
    for (const pl of validPlayers) {
      if (!byTeam[pl.team]) byTeam[pl.team] = [];
      byTeam[pl.team].push(pl);
    }
    for (const team of Object.keys(byTeam)) {
      byTeam[team].sort((a, b) => b.avgPpSec - a.avgPpSec);
      byTeam[team].forEach((pl, idx) => {
        if (idx < 5) pl.ppUnit = 'PP1';
        else if (idx < 10) pl.ppUnit = 'PP2';
        else pl.ppUnit = null;
      });
    }
    const targetRefMs = new Date(`${dayObj?.date || targetDate}T12:00:00Z`).getTime();
    const missingByTeam = {};
    const activePlayers = [];

    for (const pl of validPlayers) {
      const seasonPpg = pl.gamesPlayed > 0 ? (pl.stats?.points?.seasonAvg || 0) : 0;
      const lastDateStr = pl.last5?.[0]?.date || pl.lastGameDate || null;
      let daysSinceLast = 0;
      if (lastDateStr) {
        const lastMs = new Date(`${lastDateStr}T12:00:00Z`).getTime();
        if (!Number.isNaN(lastMs)) {
          daysSinceLast = Math.round((targetRefMs - lastMs) / 86400000);
        }
      }
      const isStar = seasonPpg >= 0.72 && pl.gamesPlayed >= 10;
      const isOut = !pl.gameActual && daysSinceLast >= 5;

      if (isStar && isOut) {
        if (!missingByTeam[pl.team]) missingByTeam[pl.team] = [];
        missingByTeam[pl.team].push({
          name: pl.name,
          ppg: Number(seasonPpg.toFixed(2)),
        });
      } else {
        activePlayers.push(pl);
      }
    }

    for (const g of games) {
      const hMiss = missingByTeam[g.home.abbrev] || [];
      const aMiss = missingByTeam[g.away.abbrev] || [];
      if (!g.analysis?.markets) continue;

      g.analysis.homeMissing = hMiss;
      g.analysis.awayMissing = aMiss;

      if (hMiss.length > 0 || aMiss.length > 0) {
        const penaltyHome = Math.min(18, hMiss.length * 6);
        const penaltyAway = Math.min(18, aMiss.length * 6);
        const netShift = penaltyAway - penaltyHome;

        let pH = Math.min(88, Math.max(12, g.analysis.markets.probHomeML + netShift));
        let pA = 100 - pH;

        g.analysis.markets.probHomeML = pH;
        g.analysis.markets.probAwayML = pA;
        g.analysis.markets.homeML = Number((100 / pH).toFixed(2));
        g.analysis.markets.awayML = Number((100 / pA).toFixed(2));

        const newFavSide = pH >= pA ? 'HOME' : 'AWAY';
        g.analysis.favSide = newFavSide;
        g.analysis.favTeam = newFavSide === 'HOME' ? g.home.abbrev : g.away.abbrev;
        g.analysis.favProb = Math.max(pH, pA);

        if (hMiss.length > 0) {
          g.analysis.warnings.unshift(
            `🚨 Absents majeurs ${g.home.abbrev} : ${hMiss.map((m) => m.name).join(', ')} (-${penaltyHome}%)`
          );
        }
        if (aMiss.length > 0) {
          g.analysis.warnings.unshift(
            `🚨 Absents majeurs ${g.away.abbrev} : ${aMiss.map((m) => m.name).join(', ')} (-${penaltyAway}%)`
          );
        }

        const favMiss = newFavSide === 'HOME' ? hMiss : aMiss;
        if (favMiss.length > 0 || g.analysis.favProb < 60) {
          g.analysis.isReliable = false;
        }
      }
    }

    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.status(200).json({
      date: dayObj?.date || targetDate,
      checkedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Paris',
      }),
      gameWeek,
      games,
            players: activePlayers,

      leaders,
    });
  } catch (error) {
    res.status(500).json({
      error: `Erreur NHL : ${error?.message || 'inconnue'}`,
    });
  }
}

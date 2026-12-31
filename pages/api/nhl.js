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

  try {
    const [schedData, standData, ptsData, goalsData, assistsData, shotsData] = await Promise.all([
      safeFetchJson(`${BASE}/schedule/${resolvedDate}`),
      safeFetchJson(`${BASE}/standings/now`),
      safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=points&limit=35`),
      safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=goals&limit=35`),
      safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=assists&limit=35`),
      safeFetchJson(`${BASE}/skater-stats-leaders/current?categories=shotsOnGoal&limit=35`),
    ]);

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
          headshot: item.headshot || null,
          streaks: { points: 0, goals: 0, assists: 0, shots: 0 },
        };
      });

    const leaders = {
      points: formatLeaderList(ptsData?.points),
      goals: formatLeaderList(goalsData?.goals),
      assists: formatLeaderList(assistsData?.assists),
      shots: formatLeaderList(shotsData?.shotsOnGoal || shotsData?.shots),
    };

    const topLeaderIds = new Set();
    for (const cat of ['points', 'goals', 'assists', 'shots']) {
      for (const item of leaders[cat].slice(0, 20)) {
        topLeaderIds.add(item.id);
      }
    }

    const leaderLandingMap = new Map();
    const leaderLogsMap = new Map();

    await Promise.all(
      Array.from(topLeaderIds).map(async (pid) => {
        const pData = await safeFetchJson(`${BASE}/player/${pid}/landing`);
        if (!pData) return;
        leaderLandingMap.set(pid, pData);
        const seasonId = String(pData.featuredStats?.season || '20262027');
        const logData = await safeFetchJson(`${BASE}/player/${pid}/game-log/${seasonId}/2`);
        const logs =
          logData?.gameLog && logData.gameLog.length > 0
            ? logData.gameLog
            : pData.last5Games || [];
        leaderLogsMap.set(pid, logs);
      })
    );

    const computeStreakFromLogs = (logs, key) => {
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
        const logs = leaderLogsMap.get(item.id);
        if (logs && logs.length > 0) {
          item.streaks = {
            points: computeStreakFromLogs(logs, 'points'),
            goals: computeStreakFromLogs(logs, 'goals'),
            assists: computeStreakFromLogs(logs, 'assists'),
            shots: computeStreakFromLogs(logs, 'shots'),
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
    const teamListGA = [];
    let totalGA = 0;

    for (const t of standData?.standings || []) {
      const abbrev = t.teamAbbrev?.default;
      if (abbrev && t.gamesPlayed > 0) {
        const gaPerGame = Number((t.goalAgainst / t.gamesPlayed).toFixed(2));
        const gfPerGame = Number((t.goalFor / t.gamesPlayed).toFixed(2));
        teamsGA[abbrev] = gaPerGame;
        teamsGF[abbrev] = gfPerGame;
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

    const games = rawGames.map((g) => {
      const home = g.homeTeam?.abbrev;
      const away = g.awayTeam?.abbrev;

      const homeGF = teamsGF[home] || 3.05;
      const awayGF = teamsGF[away] || 3.05;
      const homeGA = teamsGA[home] || leagueAvgGA;
      const awayGA = teamsGA[away] || leagueAvgGA;

      const expHome = ((homeGF + awayGA) / 2) * 1.05;
      const expAway = ((awayGF + homeGA) / 2) * 0.96;

      let pHome = 0;
      let pDraw = 0;
      let pAway = 0;
      const fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
      for (let i = 0; i <= 8; i++) {
        const pi = (Math.pow(expHome, i) * Math.exp(-expHome)) / fact[i];
        for (let j = 0; j <= 8; j++) {
          const pj = (Math.pow(expAway, j) * Math.exp(-expAway)) / fact[j];
          if (i > j) pHome += pi * pj;
          else if (i === j) pDraw += pi * pj;
          else pAway += pi * pj;
        }
      }
      const sumP = pHome + pDraw + pAway || 1;
      const odds = {
        home: Number((1 / (pHome / sumP)).toFixed(2)),
        draw: Number((1 / (pDraw / sumP)).toFixed(2)),
        away: Number((1 / (pAway / sumP)).toFixed(2)),
      };

      return {
        id: g.id,
        startTimeUTC: g.startTimeUTC,
        gameState: g.gameState,
        odds,
        home: {
          abbrev: home,
          name:
            `${g.homeTeam?.placeName?.default || ''} ${g.homeTeam?.commonName?.default || ''}`.trim() ||
            home,
          score: g.homeTeam?.score ?? null,
          sog: g.homeTeam?.sog ?? null,
          gaPerGame: Number(homeGA.toFixed(2)),
          gaRank: teamsGARank[home] || 16,
        },
        away: {
          abbrev: away,
          name:
            `${g.awayTeam?.placeName?.default || ''} ${g.awayTeam?.commonName?.default || ''}`.trim() ||
            away,
          score: g.awayTeam?.score ?? null,
          sog: g.awayTeam?.sog ?? null,
          gaPerGame: Number(awayGA.toFixed(2)),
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

    const [homeStats, awayStats] = await Promise.all([
      safeFetchJson(`${BASE}/club-stats/${activeGame.home.abbrev}/now`),
      safeFetchJson(`${BASE}/club-stats/${activeGame.away.abbrev}/now`),
    ]);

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
          const pData = leaderLandingMap.get(p.id) || (await safeFetchJson(`${BASE}/player/${p.id}/landing`));
          if (!pData) return null;

          const seasonId = String(pData.featuredStats?.season || '20262027');
          let allLogs = leaderLogsMap.get(p.id);
          if (!allLogs) {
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
              (0.6 * seasonAvg + 0.4 * last5Avg) * oppFactor * homeFactor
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

    res.status(200).json({
      date: dayObj?.date || targetDate,
      checkedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Paris',
      }),
      gameWeek,
      games,
      players: validPlayers,
      leaders,
    });
  } catch (error) {
    res.status(500).json({
      error: `Erreur NHL : ${error?.message || 'inconnue'}`,
    });
  }
}

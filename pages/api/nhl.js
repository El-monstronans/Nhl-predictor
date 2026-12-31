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

  const toiToSec = (toiStr) => {
    if (!toiStr || typeof toiStr !== 'string') return 0;
    const [m, s] = toiStr.split(':').map(Number);
    return (m || 0) * 60 + (s || 0);
  };

  try {
    const schedRes = await fetch(`${BASE}/schedule/${dateParam}`);
    const schedData = await schedRes.json();
    const gameWeek = (schedData.gameWeek || []).map((d) => ({
      date: d.date,
      numberOfGames: d.numberOfGames || (d.games ? d.games.length : 0),
    }));

    const targetDate =
      dateParam === 'now'
        ? schedData.gameWeek?.[0]?.date
        : dateParam;

    const dayObj =
      (schedData.gameWeek || []).find((d) => d.date === targetDate) ||
      schedData.gameWeek?.[0];
    const rawGames = dayObj?.games || [];

    const standRes = await fetch(`${BASE}/standings/now`);
    const standData = await standRes.json();
    const teamsGA = {};
    let totalGA = 0;
    let countTeams = 0;

    for (const t of standData.standings || []) {
      const abbrev = t.teamAbbrev?.default;
      if (abbrev && t.gamesPlayed > 0) {
        const gaPerGame = Number((t.goalAgainst / t.gamesPlayed).toFixed(2));
        teamsGA[abbrev] = gaPerGame;
        totalGA += gaPerGame;
        countTeams++;
      }
    }
    const leagueAvgGA = countTeams > 0 ? totalGA / countTeams : 3.05;

    const games = rawGames.map((g) => {
      const home = g.homeTeam?.abbrev;
      const away = g.awayTeam?.abbrev;
      return {
        id: g.id,
        startTimeUTC: g.startTimeUTC,
        gameState: g.gameState,
        home: {
          abbrev: home,
          name: `${g.homeTeam?.placeName?.default || ''} ${g.homeTeam?.commonName?.default || ''}`.trim() || home,
          score: g.homeTeam?.score ?? null,
          gaPerGame: teamsGA[home] || Number(leagueAvgGA.toFixed(2)),
        },
        away: {
          abbrev: away,
          name: `${g.awayTeam?.placeName?.default || ''} ${g.awayTeam?.commonName?.default || ''}`.trim() || away,
          score: g.awayTeam?.score ?? null,
          gaPerGame: teamsGA[away] || Number(leagueAvgGA.toFixed(2)),
        },
      };
    });

    if (games.length === 0) {
      return res.status(200).json({ date: dayObj?.date || targetDate, gameWeek, games: [], players: [] });
    }

    const teamMatchMap = {};
    for (const g of games) {
      teamMatchMap[g.home.abbrev] = { gameId: g.id, opponent: g.away.abbrev, isHome: true };
      teamMatchMap[g.away.abbrev] = { gameId: g.id, opponent: g.home.abbrev, isHome: false };
    }

    const playingTeams = Object.keys(teamMatchMap);
    const clubStatsResults = await Promise.all(
      playingTeams.map(async (abbrev) => {
        try {
          const r = await fetch(`${BASE}/club-stats/${abbrev}/now`);
          const j = await r.json();
          return { abbrev, skaters: j.skaters || [] };
        } catch {
          return { abbrev, skaters: [] };
        }
      })
    );

    const allSkaters = [];
    for (const { abbrev, skaters } of clubStatsResults) {
      const m = teamMatchMap[abbrev];
      for (const s of skaters) {
        if ((s.gamesPlayed || 0) >= 3) {
          allSkaters.push({
            id: s.playerId,
            name: `${s.firstName?.default || ''} ${s.lastName?.default || ''}`.trim(),
            position: s.positionCode === 'D' ? 'Défenseur' : 'Attaquant',
            posCode: s.positionCode,
            team: abbrev,
            opponent: m.opponent,
            isHome: m.isHome,
            gameId: m.gameId,
            gp: s.gamesPlayed || 1,
            points: s.points || 0,
            goals: s.goals || 0,
            assists: s.assists || 0,
            shots: s.shots || 0,
            avgToiSec: s.avgTimeOnIcePerGame || 0,
          });
        }
      }
    }

    const activeGameId = selectedGameId || games[0].id;
    const matchPlayers = allSkaters
      .filter((p) => p.gameId === activeGameId)
      .sort((a, b) => b.points / b.gp - a.points / a.gp)
      .slice(0, 26);

    const topDayPlayers = allSkaters
      .filter((p) => p.gameId !== activeGameId)
      .sort((a, b) => b.points / b.gp - a.points / a.gp)
      .slice(0, 18);

    const selectedSkaters = [...matchPlayers, ...topDayPlayers];

    const detailedPlayers = await Promise.all(
      selectedSkaters.map(async (p) => {
        try {
          const [logRes, infoRes] = await Promise.all([
            fetch(`${BASE}/player/${p.id}/game-log/now`),
            fetch(`${BASE}/player/${p.id}/landing`),
          ]);
          const logJson = await logRes.json();
          const infoJson = await infoRes.json();

          const gameLog = logJson.gameLog || [];
          const last10 = gameLog.slice(0, 10).reverse();
          const oppGA = teamsGA[p.opponent] || leagueAvgGA;
          const oppFactor = oppGA / leagueAvgGA;
          const homeFactor = p.isHome ? 1.04 : 0.97;

          const buildStatModel = (key, seasonTotal) => {
            const seasonAvg = seasonTotal / p.gp;
            const last10Vals = last10.map((g) => g[key] || 0);
            const last5Vals = last10Vals.slice(-5);
            const last5Avg =
              last5Vals.length > 0
                ? last5Vals.reduce((a, b) => a + b, 0) / last5Vals.length
                : seasonAvg;

            const lambda = Math.max(0.05, (0.6 * seasonAvg + 0.4 * last5Avg) * oppFactor * homeFactor);

            const seasonHitCount = gameLog.filter((g) => (g[key] || 0) >= 1).length;
            const seasonHitPct =
              gameLog.length > 0 ? Math.round((seasonHitCount / gameLog.length) * 100) : 0;

            let streak = 0;
            for (let i = 0; i < gameLog.length; i++) {
              if ((gameLog[i][key] || 0) >= 1) streak++;
              else break;
            }

            const probs = {
              1: Math.round(poissonAtLeast(lambda, 1) * 100),
              2: Math.round(poissonAtLeast(lambda, 2) * 100),
              3: Math.round(poissonAtLeast(lambda, 3) * 100),
              4: Math.round(poissonAtLeast(lambda, 4) * 100),
            };

            return {
              proj: Number(lambda.toFixed(2)),
              last10: last10Vals,
              seasonHitPct,
              streak,
              probs,
            };
          };

          const recentToi = gameLog.slice(0, 5).map((g) => toiToSec(g.toi)).filter((x) => x > 0);
          const avgRecentToi =
            recentToi.length > 0
              ? recentToi.reduce((a, b) => a + b, 0) / recentToi.length
              : p.avgToiSec;
          const toiDiffSec = Math.round(avgRecentToi - p.avgToiSec);
          const fmtMin = (sec) => {
            const abs = Math.abs(Math.round(sec));
            const m = Math.floor(abs / 60);
            const s = String(abs % 60).padStart(2, '0');
            return `${m}:${s}`;
          };

          return {
            id: p.id,
            number: infoJson.sweaterNumber || '',
            name: p.name,
            position: p.position,
            posCode: p.posCode,
            team: p.team,
            opponent: p.opponent,
            isHome: p.isHome,
            gameId: p.gameId,
            toiFormatted: fmtMin(p.avgToiSec),
            toiDiff: toiDiffSec >= 45 ? `+${fmtMin(toiDiffSec)}` : null,
            stats: {
              points: buildStatModel('points', p.points),
              goals: buildStatModel('goals', p.goals),
              assists: buildStatModel('assists', p.assists),
              shots: buildStatModel('shots', p.shots),
            },
          };
        } catch {
          return null;
        }
      })
    );

    res.status(200).json({
      date: dayObj?.date || targetDate,
      gameWeek,
      games,
      players: detailedPlayers.filter(Boolean),
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors du chargement des statistiques NHL.' });
  }
}

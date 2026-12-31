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

  try {
    const schedRes = await fetch(`${BASE}/schedule/${dateParam}`);
    const schedData = await schedRes.json();

    const gameWeek = (schedData.gameWeek || []).map((d) => ({
      date: d.date,
      numberOfGames: d.numberOfGames || (d.games ? d.games.length : 0),
    }));

    const targetDate =
      dateParam === 'now' ? schedData.gameWeek?.[0]?.date : dateParam;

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
          name:
            `${g.homeTeam?.placeName?.default || ''} ${g.homeTeam?.commonName?.default || ''}`.trim() ||
            home,
          score: g.homeTeam?.score ?? null,
          gaPerGame: teamsGA[home] || Number(leagueAvgGA.toFixed(2)),
        },
        away: {
          abbrev: away,
          name:
            `${g.awayTeam?.placeName?.default || ''} ${g.awayTeam?.commonName?.default || ''}`.trim() ||
            away,
          score: g.awayTeam?.score ?? null,
          gaPerGame: teamsGA[away] || Number(leagueAvgGA.toFixed(2)),
        },
      };
    });

    if (games.length === 0) {
      return res.status(200).json({
        date: dayObj?.date || targetDate,
        gameWeek,
        games: [],
        players: [],
      });
    }

    const teamMatchMap = {};
    for (const g of games) {
      teamMatchMap[g.home.abbrev] = {
        gameId: g.id,
        opponent: g.away.abbrev,
        isHome: true,
      };
      teamMatchMap[g.away.abbrev] = {
        gameId: g.id,
        opponent: g.home.abbrev,
        isHome: false,
      };
    }

    const [ptsRes, goalsRes] = await Promise.all([
      fetch(`${BASE}/skater-stats-leaders/current?categories=points&limit=100`),
      fetch(`${BASE}/skater-stats-leaders/current?categories=goals&limit=60`),
    ]);
    const ptsData = await ptsRes.json();
    const goalsData = await goalsRes.json();

    const mergedMap = new Map();
    for (const p of [...(ptsData.points || []), ...(goalsData.goals || [])]) {
      if (teamMatchMap[p.teamAbbrev] && !mergedMap.has(p.id)) {
        mergedMap.set(p.id, p);
      }
    }

    const activeGameId = selectedGameId || games[0].id;
    const allPlaying = Array.from(mergedMap.values());

    const matchPlayers = allPlaying
      .filter((p) => teamMatchMap[p.teamAbbrev].gameId === activeGameId)
      .slice(0, 22);
    const otherPlayers = allPlaying
      .filter((p) => teamMatchMap[p.teamAbbrev].gameId !== activeGameId)
      .slice(0, 14);

    const targets = [...matchPlayers, ...otherPlayers];

    const detailedPlayers = await Promise.all(
      targets.map(async (p) => {
        try {
          const pRes = await fetch(`${BASE}/player/${p.id}/landing`);
          const pData = await pRes.json();

          const m = teamMatchMap[p.teamAbbrev];
          const season = pData.featuredStats?.regularSeason?.subSeason || {};
          const gp = season.gamesPlayed || 1;
          const last5 = (pData.last5Games || []).slice().reverse();
          const oppGA = teamsGA[m.opponent] || leagueAvgGA;
          const oppFactor = oppGA / leagueAvgGA;
          const homeFactor = m.isHome ? 1.04 : 0.97;

          const buildStatModel = (key, seasonTotal) => {
            const seasonAvg = (seasonTotal || 0) / gp;
            const lastVals = last5.map((g) => g[key] || 0);
            const lastAvg =
              lastVals.length > 0
                ? lastVals.reduce((a, b) => a + b, 0) / lastVals.length
                : seasonAvg;

            const lambda = Math.max(
              0.05,
              (0.6 * seasonAvg + 0.4 * lastAvg) * oppFactor * homeFactor
            );

            const seasonEstPct = Math.round(poissonAtLeast(seasonAvg, 1) * 100);

            let streak = 0;
            for (const g of pData.last5Games || []) {
              if ((g[key] || 0) >= 1) streak++;
              else break;
            }

            return {
              proj: Number(lambda.toFixed(2)),
              last10: lastVals,
              seasonHitPct: seasonEstPct,
              streak,
              probs: {
                1: Math.round(poissonAtLeast(lambda, 1) * 100),
                2: Math.round(poissonAtLeast(lambda, 2) * 100),
                3: Math.round(poissonAtLeast(lambda, 3) * 100),
                4: Math.round(poissonAtLeast(lambda, 4) * 100),
              },
            };
          };

          const posCode = p.position || pData.position || 'C';

          return {
            id: p.id,
            number: p.sweaterNumber || pData.sweaterNumber || '',
            name: `${p.firstName?.default || ''} ${p.lastName?.default || ''}`.trim(),
            position: posCode === 'D' ? 'Défenseur' : 'Attaquant',
            posCode,
            team: p.teamAbbrev,
            opponent: m.opponent,
            isHome: m.isHome,
            gameId: m.gameId,
            toiFormatted: pData.last5Games?.[0]?.toi || '18:30',
            toiDiff: null,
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

    res.status(200).json({
      date: dayObj?.date || targetDate,
      gameWeek,
      games,
      players: detailedPlayers.filter(Boolean),
    });
  } catch (error) {
    res.status(500).json({
      error: `Erreur NHL : ${error?.message || 'inconnue'}`,
    });
  }
}

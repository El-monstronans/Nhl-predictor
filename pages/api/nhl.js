export default async function handler(req, res) {
  try {
    // 1. Récupérer les matchs NHL du jour
    const schedRes = await fetch('https://nhle.com');
    const schedData = await schedRes.json();
    const today = schedData.gameWeek?.[0];
    const games = today?.games || [];

    if (games.length === 0) {
      return res.status(200).json({ date: today?.date || "Aujourd'hui", players: [] });
    }

    // 2. Récupérer le classement pour connaître les buts encaissés par équipe
    const standRes = await fetch('https://nhle.com');
    const standData = await standRes.json();
    const teamsGA = {};
    let totalGA = 0;
    let countTeams = 0;

    for (const t of standData.standings || []) {
      const abbrev = t.teamAbbrev?.default;
      if (abbrev && t.gamesPlayed > 0) {
        const gaPerGame = t.goalAgainst / t.gamesPlayed;
        teamsGA[abbrev] = gaPerGame;
        totalGA += gaPerGame;
        countTeams++;
      }
    }
    const leagueAvgGA = countTeams > 0 ? totalGA / countTeams : 3.0;

    // 3. Récupérer les meilleurs pointeurs actuels de la ligue
    const statsRes = await fetch('https://nhle.com');
    const statsData = await statsRes.json();
    const leaders = statsData.points || [];

    // 4. Associer chaque équipe qui joue aujourd'hui à son adversaire
    const matchups = {};
    for (const g of games) {
      const home = g.homeTeam?.abbrev;
      const away = g.awayTeam?.abbrev;
      if (home && away) {
        matchups[home] = { opponent: away, isHome: true };
        matchups[away] = { opponent: home, isHome: false };
      }
    }

    // 5. Filtrer les joueurs qui jouent ce soir et calculer leur probabilité
    const activeLeaders = leaders.filter(p => matchups[p.teamAbbrev]).slice(0, 30);

    const results = await Promise.all(
      activeLeaders.map(async (player) => {
        try {
          const pRes = await fetch(`https://nhle.com{player.id}/landing`);
          const pData = await pRes.json();

          const seasonStats = pData.featuredStats?.regularSeason?.subSeason || {};
          const gp = seasonStats.gamesPlayed || 1;
          const pts = seasonStats.points || 0;
          const seasonAvg = pts / gp;

          // Moyenne sur les 5 derniers matchs
          const last5 = (pData.last5Games || []).slice(0, 5);
          const last5Pts = last5.reduce((sum, g) => sum + (g.points || 0), 0);
          const last5Avg = last5.length > 0 ? last5Pts / last5.length : seasonAvg;

          // Taux lambda pondéré (60% saison, 40% forme récente)
          let lambda = 0.6 * seasonAvg + 0.4 * last5Avg;

          // Ajustement selon la défense de l'adversaire du soir
          const match = matchups[player.teamAbbrev];
          const oppGA = teamsGA[match.opponent] || leagueAvgGA;
          lambda = lambda * (oppGA / leagueAvgGA);

          // Probabilité de faire au moins 1 point (Loi de Poisson)
          const probability = Math.round((1 - Math.exp(-lambda)) * 100);

          return {
            id: player.id,
            name: `${player.firstName?.default || ''} ${player.lastName?.default || ''}`.trim(),
            team: player.teamAbbrev,
            opponent: match.opponent,
            isHome: match.isHome,
            headshot: player.headshot,
            seasonPts: pts,
            gp,
            last5Pts,
            probability: Math.min(probability, 99)
          };
        } catch {
          return null;
        }
      })
    );

    const validPlayers = results
      .filter(Boolean)
      .sort((a, b) => b.probability - a.probability);

    res.status(200).json({
      date: today.date,
      players: validPlayers
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors du chargement des données NHL' });
  }
}

export default async function handler(req, res) {
  try {
                    const host = ['api', 'web'].join('-') + '.nhle.com';
    const standingsRes = await fetch(['https:/', host, 'v1', 'standings', 'now'].join('/'));



    const standingsData = await standingsRes.json();
    const teamStats = {};
    (standingsData.standings || []).forEach((t) => {
      const abbr = t.teamAbbrev?.default;
      if (!abbr) return;
      const l10Gp = (t.l10Wins || 0) + (t.l10Losses || 0) + (t.l10OtLosses || 0) || 10;
      teamStats[abbr] = {
        seasonPct: t.pointPctg || 0.5,
        l10Pct: (t.l10Points || 0) / (l10Gp * 2),
      };
    });

    const today = new Date();
    const dates = [];
    for (let i = 1; i <= 5; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    let won = 0;
    let total = 0;
    const recentPicks = [];

            const schedRes = await fetch(['https:/', host, 'v1', 'schedule', dateStr].join('/'));


                const schedRes = await fetch(['https:/', 'nhle.com', 'v1', 'schedule', dateStr].join('/'));


            const schedRes = await fetch('https://nhle.com' + dateStr);

      const schedData = await schedRes.json();
      const dayBlock = (schedData.gameWeek || []).find((w) => w.date === dateStr);
      const games = dayBlock?.games || [];

      for (const g of games) {
        if (g.gameState !== 'FINAL' && g.gameState !== 'OFF') continue;
        const home = g.homeTeam?.abbrev;
        const away = g.awayTeam?.abbrev;
        const hStats = teamStats[home];
        const aStats = teamStats[away];
        if (!hStats || !aStats) continue;

        const hScore = 0.65 * hStats.l10Pct + 0.35 * hStats.seasonPct + 0.04;
        const aScore = 0.65 * aStats.l10Pct + 0.35 * aStats.seasonPct;
        const diff = Math.abs(hScore - aScore);

        if (diff >= 0.11) {
          const fav = hScore > aScore ? home : away;
          const winner = (g.homeTeam?.score || 0) > (g.awayTeam?.score || 0) ? home : away;
          const isWin = fav === winner;
          total++;
          if (isWin) won++;
          if (recentPicks.length < 8) {
            recentPicks.push({
              date: dateStr.slice(5),
              match: `${away}@${home}`,
              pick: fav,
              score: `${g.awayTeam?.score}-${g.homeTeam?.score}`,
              win: isWin,
            });
          }
        }
      }
    }

    const rate = total > 0 ? Math.round((won / total) * 100) : 0;
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    res.status(200).json({ won, total, rate, recentPicks });
  } catch (e) {
    res.status(200).json({ won: 0, total: 0, rate: 0, recentPicks: [] });
  }
}

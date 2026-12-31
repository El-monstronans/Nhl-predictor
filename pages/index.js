import { useState, useEffect } from 'react';

function CircleGauge({ pct, fairOdds }) {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  const color = pct >= 65 ? '#22c55e' : pct >= 45 ? '#38bdf8' : '#eab308';

  return (
    <div style={{ position: 'relative', width: 66, height: 66, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="66" height="66" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="33" cy="33" r={radius} stroke="#1e293b" strokeWidth="5" fill="transparent" />
        <circle
          cx="33"
          cy="33"
          r={radius}
          stroke={color}
          strokeWidth="5"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center', lineHeight: 1.1 }}>
        <div style={{ fontSize: 15, fontWeight: '800', color: '#f8fafc' }}>{pct}%</div>
        {fairOdds && <div style={{ fontSize: 9, color: '#94a3b8' }}>juste {fairOdds}</div>}
      </div>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState({ date: '', gameWeek: [], games: [], players: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedDate, setSelectedDate] = useState('now');
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [mainTab, setMainTab] = useState('matchs');
  const [statType, setStatType] = useState('points');
  const [threshold, setThreshold] = useState(1);
  const [teamSide, setTeamSide] = useState('all');
  const [posFilter, setPosFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('prob');
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('nhl_favs') || '[]');
      setFavorites(saved);
    } catch {}
  }, []);

  const toggleFav = (id) => {
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem('nhl_favs', JSON.stringify(next));
    } catch {}
  };

  const fetchNhl = async (dateStr = selectedDate, gameId = selectedGameId) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (dateStr) params.set('date', dateStr);
      if (gameId) params.set('gameId', String(gameId));
      const res = await fetch(`/api/nhl?${params.toString()}`);
      const json = await res.json();
      if (json.error) {
        setError(json.error);
      } else {
        setData(json);
        if (!gameId && json.games?.length > 0) {
          setSelectedGameId(json.games[0].id);
        }
      }
    } catch {
      setError('Impossible de charger les données NHL.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchNhl('now', null);
  }, []);

  const handleSelectDate = (d) => {
    setSelectedDate(d);
    setSelectedGameId(null);
    setTeamSide('all');
    fetchNhl(d, null);
  };

  const handleSelectGame = (gId) => {
    setSelectedGameId(gId);
    setTeamSide('all');
    fetchNhl(selectedDate, gId);
  };

  const formatParisTime = (utc) => {
    if (!utc) return '';
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Europe/Paris',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(utc));
    } catch {
      return '';
    }
  };

  const formatDayPill = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T12:00:00Z`);
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' })
      .format(d)
      .toUpperCase();
  };

  const currentGame = data.games.find((g) => g.id === selectedGameId) || data.games[0];

  const getPlayerScore = (p) => p.stats?.[statType]?.probs?.[threshold] || 0;
  const getLast5Hits = (p) => {
    const arr = (p.stats?.[statType]?.last10 || []).slice(-5);
    return arr.filter((v) => v >= threshold).length;
  };
  const getLast10Hits = (p) => {
    const arr = (p.stats?.[statType]?.last10 || []).slice(0, 10);
    return arr.filter((v) => v >= threshold).length;
  };

  const topCarousel = [...data.players]
    .sort((a, b) => getPlayerScore(b) - getPlayerScore(a))
    .slice(0, 8);

  let displayedPlayers = [...data.players];

  if (search.trim()) {
    const q = search.toLowerCase();
    displayedPlayers = displayedPlayers.filter(
      (p) => p.name.toLowerCase().includes(q) || p.team.toLowerCase().includes(q)
    );
  } else if (mainTab === 'favoris') {
    displayedPlayers = displayedPlayers.filter((p) => favorites.includes(p.id));
  } else if (mainTab === 'matchs' && currentGame) {
    displayedPlayers = displayedPlayers.filter((p) => p.gameId === currentGame.id);
    if (teamSide === 'home') displayedPlayers = displayedPlayers.filter((p) => p.isHome);
    if (teamSide === 'away') displayedPlayers = displayedPlayers.filter((p) => !p.isHome);
  }

  if (posFilter === 'D') {
    displayedPlayers = displayedPlayers.filter((p) => p.posCode === 'D');
  } else if (posFilter === 'F') {
    displayedPlayers = displayedPlayers.filter((p) => p.posCode !== 'D');
  }

  displayedPlayers.sort((a, b) => {
    if (sortBy === 'form') return getLast10Hits(b) - getLast10Hits(a) || getPlayerScore(b) - getPlayerScore(a);
    return getPlayerScore(b) - getPlayerScore(a);
  });

  const statLabels = {
    points: 'décisif',
    goals: 'buteur',
    assists: 'passeur',
    shots: 'tirs',
  };

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', backgroundColor: '#071019', color: '#f8fafc', minHeight: '100vh', maxWidth: 600, margin: '0 auto', padding: '14px 14px 40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#0f2336', border: '1px solid #1e3a5f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
            🏒
          </div>
          <div>
            <div style={{ fontWeight: '800', fontSize: 17 }}>Décisifs <span style={{ color: '#38bdf8' }}>NHL</span></div>
            <div style={{ fontSize: 11, color: '#4ade80' }}>● API officielle en direct</div>
          </div>
        </div>
        <input
          type="text"
          placeholder="Chercher un joueur..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 155, padding: '8px 12px', borderRadius: 20, border: '1px solid #1e293b', background: '#0e1b29', color: '#f8fafc', fontSize: 13 }}
        />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, borderBottom: '1px solid #162436', paddingBottom: 10 }}>
        {[
          { id: 'matchs', label: 'Matchs' },
          { id: 'top', label: 'Top du jour' },
          { id: 'favoris', label: `Favoris (${favorites.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setMainTab(t.id)}
            style={{
              padding: '7px 14px',
              borderRadius: 10,
              border: 'none',
              fontWeight: '700',
              fontSize: 13,
              cursor: 'pointer',
              background: mainTab === t.id ? '#0c2d48' : 'transparent',
              color: mainTab === t.id ? '#38bdf8' : '#94a3b8',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 12, paddingBottom: 2 }}>
        {[
          { id: 'shots', label: 'Tirs cadrés' },
          { id: 'points', label: 'Décisif' },
          { id: 'goals', label: 'Buteur' },
          { id: 'assists', label: 'Passeur' },
        ].map((c) => (
          <button
            key={c.id}
            onClick={() => setStatType(c.id)}
            style={{
              padding: '7px 14px',
              borderRadius: 20,
              border: statType === c.id ? '1px solid #38bdf8' : '1px solid #1e293b',
              background: statType === c.id ? '#38bdf8' : '#0e1b29',
              color: statType === c.id ? '#04121f' : '#cbd5e1',
              fontWeight: '700',
              fontSize: 13,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {data.gameWeek.length > 0 && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 14, paddingBottom: 4 }}>
          {data.gameWeek.slice(0, 6).map((d) => {
            const active = d.date === data.date;
            return (
              <button
                key={d.date}
                onClick={() => handleSelectDate(d.date)}
                style={{
                  minWidth: 78,
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: active ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                  background: active ? '#0c2338' : '#0e1b29',
                  color: '#f8fafc',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: '800', color: active ? '#38bdf8' : '#e2e8f0' }}>
                  {formatDayPill(d.date)}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{d.numberOfGames} matchs</div>
              </button>
            );
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', background: '#0e1b29', borderRadius: 12, padding: 4, border: '1px solid #1e293b', marginBottom: 10 }}>
        {[1, 2, 3, 4].map((num) => (
          <button
            key={num}
            onClick={() => setThreshold(num)}
            style={{
              padding: '8px 0',
              borderRadius: 9,
              border: 'none',
              fontWeight: '800',
              fontSize: 14,
              cursor: 'pointer',
              background: threshold === num ? '#38bdf8' : 'transparent',
              color: threshold === num ? '#04121f' : '#94a3b8',
            }}
          >
            {num}+
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
        <select
          value={posFilter}
          onChange={(e) => setPosFilter(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: 10, background: '#0e1b29', color: '#f8fafc', border: '1px solid #1e293b', fontSize: 13 }}
        >
          <option value="ALL">Poste : Tous</option>
          <option value="F">Attaquants</option>
          <option value="D">Défenseurs</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: 10, background: '#0e1b29', color: '#f8fafc', border: '1px solid #1e293b', fontSize: 13 }}
        >
          <option value="prob">Tri : probabilité</option>
          <option value="form">Tri : forme 10 der.</option>
        </select>
      </div>

      {!loading && topCarousel.length > 0 && (
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginBottom: 14, paddingBottom: 4 }}>
          {topCarousel.map((p) => {
            const pct = getPlayerScore(p);
            return (
              <div
                key={`top-${p.id}`}
                onClick={() => {
                  setMainTab('matchs');
                  handleSelectGame(p.gameId);
                }}
                style={{ minWidth: 235, background: '#0e1b29', border: '1px solid #1e293b', borderRadius: 14, padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', border: '2px solid #22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: 12, color: '#38bdf8' }}>
                    {p.number || p.team}
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      {p.team} {p.isHome ? 'vs' : '@'} {p.opponent} • {statLabels[statType]}
                    </div>
                  </div>
                </div>
                <div style={{ fontWeight: '800', fontSize: 17, color: '#f8fafc' }}>{pct} %</div>
              </div>
            );
          })}
        </div>
      )}

      {mainTab === 'matchs' && !search && data.games.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 12, paddingBottom: 4 }}>
            {data.games.map((g) => {
              const active = currentGame && g.id === currentGame.id;
              return (
                <button
                  key={g.id}
                  onClick={() => handleSelectGame(g.id)}
                  style={{
                    minWidth: 145,
                    padding: '10px 12px',
                    borderRadius: 14,
                    border: active ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                    background: active ? '#0c2338' : '#0e1b29',
                    color: '#f8fafc',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: '800', fontSize: 14 }}>
                    {g.home.abbrev} - {g.away.abbrev}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                    {formatParisTime(g.startTimeUTC)} (Paris)
                  </div>
                </button>
              );
            })}
          </div>

          {currentGame && (
            <div style={{ background: 'linear-gradient(135deg, #0b1e33 0%, #0e1b29 50%, #10262b 100%)', border: '1px solid #1e293b', borderRadius: 16, padding: 14, marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ textAlign: 'center', width: '36%' }}>
                  <div style={{ fontWeight: '800', fontSize: 16, color: '#38bdf8' }}>{currentGame.home.abbrev}</div>
                  <div style={{ fontSize: 12, fontWeight: '700', marginTop: 2 }}>{currentGame.home.name}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>Domicile</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: '800' }}>{formatParisTime(currentGame.startTimeUTC)}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>heure de Paris</div>
                </div>
                <div style={{ textAlign: 'center', width: '36%' }}>
                  <div style={{ fontWeight: '800', fontSize: 16, color: '#34d399' }}>{currentGame.away.abbrev}</div>
                  <div style={{ fontSize: 12, fontWeight: '700', marginTop: 2 }}>{currentGame.away.name}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>Extérieur</div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #1e293b', paddingTop: 10 }}>
                <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>
                  Buts concédés par match cette saison
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: '800', fontSize: 14 }}>{currentGame.home.gaPerGame}</span>
                  <div style={{ flex: 1, height: 6, background: '#1e293b', borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                    <div
                      style={{
                        width: `${(currentGame.home.gaPerGame / (currentGame.home.gaPerGame + currentGame.away.gaPerGame)) * 100}%`,
                        background: '#38bdf8',
                      }}
                    />
                    <div style={{ flex: 1, background: '#34d399' }} />
                  </div>
                  <span style={{ fontWeight: '800', fontSize: 14 }}>{currentGame.away.gaPerGame}</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginTop: 12 }}>
                {[
                  { id: 'all', label: 'Tous' },
                  { id: 'home', label: `${currentGame.home.abbrev} Domicile` },
                  { id: 'away', label: `${currentGame.away.abbrev} Extérieur` },
                ].map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => setTeamSide(btn.id)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: 10,
                      border: teamSide === btn.id ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                      background: teamSide === btn.id ? '#0c2d48' : '#09131e',
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {loading && <p style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Analyse des statistiques NHL en cours...</p>}
      {error && <p style={{ textAlign: 'center', color: '#f87171', padding: 20 }}>{error}</p>}

      {!loading && !error && displayedPlayers.length === 0 && (
        <p style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Aucun joueur à afficher pour cette sélection.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {displayedPlayers.map((p) => {
          const model = p.stats?.[statType] || { proj: 0, last10: [], seasonHitPct: 0, streak: 0, probs: {} };
          const pct = model.probs[threshold] || 0;
          const fairOdds = pct > 0 ? (100 / pct).toFixed(2) : null;
          const isFav = favorites.includes(p.id);
          const hits5 = getLast5Hits(p);
          const hits10 = getLast10Hits(p);

          return (
            <div key={p.id} style={{ background: '#0e1b29', border: '1px solid #1e293b', borderRadius: 16, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, flex: 1 }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid #22c55e', background: '#09131e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: 13, color: '#38bdf8', flexShrink: 0 }}>
                    {p.number || p.team}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: '800', fontSize: 16 }}>{p.name}</span>
                      <button
                        onClick={() => toggleFav(p.id)}
                        style={{ background: 'none', border: 'none', color: isFav ? '#facc15' : '#64748b', fontSize: 18, cursor: 'pointer', padding: 0 }}
                      >
                        {isFav ? '★' : '☆'}
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                      {p.position} • {p.team} {p.isHome ? 'vs' : '@'} {p.opponent} • proj. {model.proj} {statLabels[statType]} • {p.toiFormatted} de jeu
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {model.streak >= 2 && (
                        <span style={{ background: '#2a1612', border: '1px solid #ea580c', color: '#fb923c', fontSize: 11, fontWeight: '700', padding: '2px 8px', borderRadius: 8 }}>
                          🔥 {model.streak} de suite
                        </span>
                      )}
                      {p.toiDiff && (
                        <span style={{ background: '#0d2b1d', border: '1px solid #16a34a', color: '#4ade80', fontSize: 11, fontWeight: '700', padding: '2px 8px', borderRadius: 8 }}>
                          ↑ temps de jeu {p.toiDiff}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <CircleGauge pct={pct} fairOdds={fairOdds} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4, marginTop: 12 }}>
                {model.last10.map((val, idx) => {
                  const hit = val >= threshold;
                  return (
                    <div
                      key={idx}
                      style={{
                        textAlign: 'center',
                        padding: '5px 0',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: '800',
                        background: hit ? '#14532d' : '#291519',
                        color: hit ? '#4ade80' : '#f87171',
                        border: hit ? '1px solid #166534' : '1px solid #451a21',
                      }}
                    >
                      {val}
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, fontSize: 12 }}>
                <div>
                  <strong style={{ color: '#f8fafc' }}>{hits5}/5</strong> <span style={{ color: '#94a3b8' }}>5 der.</span>
                </div>
                <div>
                  <strong style={{ color: '#f8fafc' }}>{hits10}/{model.last10.length || 10}</strong> <span style={{ color: '#94a3b8' }}>10 der.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <strong style={{ color: '#f8fafc' }}>{model.seasonHitPct} %</strong> <span style={{ color: '#94a3b8' }}>saison</span>
                  <div style={{ width: 42, height: 5, background: '#1e293b', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${model.seasonHitPct}%`, height: '100%', background: '#38bdf8' }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';

export default function Home() {
  const [data, setData] = useState({ date: '', players: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/nhl');
      const json = await res.json();
      if (json.error) setError(json.error);
      else setData(json);
    } catch {
      setError('Impossible de contacter le serveur.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = data.players.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.team.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 650, margin: '0 auto', padding: 16, backgroundColor: '#0f172a', minHeight: '100vh', color: '#f8fafc' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>NHL Predictor</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Probabilite d etre decisif ({data.date || 'Chargement...'})
          </p>
        </div>
        <button
          onClick={loadData}
          style={{ background: '#2563eb', color: 'white', border: 'none', padding: '8px 14px', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer' }}
        >
          Actualiser
        </button>
      </header>

      <input
        type="text"
        placeholder="Rechercher un joueur ou une equipe (ex: McDavid, EDM)..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 8, border: '1px solid #334155', background: '#1e293b', color: 'white', marginBottom: 16, fontSize: 15 }}
      />

      {loading && <p style={{ textAlign: 'center', color: '#94a3b8' }}>Analyse des matchs NHL en cours...</p>}
      {error && <p style={{ color: '#f87171', textAlign: 'center' }}>{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <p style={{ textAlign: 'center', color: '#94a3b8' }}>Aucun joueur trouve ou pas de match NHL aujourd hui.</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.map((p, index) => (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#1e293b', padding: 12, borderRadius: 10, border: '1px solid #334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontWeight: 'bold', color: '#64748b', width: 22 }}>#{index + 1}</span>
              <div>
                <div style={{ fontWeight: 'bold', fontSize: 16 }}>{p.name}</div>
                <div style={{ fontSize: 13, color: '#94a3b8' }}>
                  {p.team} {p.isHome ? 'vs' : '@'} {p.opponent} - {p.seasonPts} pts ({p.gp} MJ) - 5 derniers : {p.last5Pts} pts
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 20, fontWeight: 'bold', color: p.probability >= 70 ? '#4ade80' : p.probability >= 55 ? '#facc15' : '#f8fafc' }}>
                {p.probability}%
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>prob. point</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


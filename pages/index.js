import React, { useState, useEffect, useMemo, useRef } from 'react';
import Head from 'next/head';

const TEAM_COLORS = {
  ANA: { primary: '#F47A38', secondary: '#B9975B' },
  BOS: { primary: '#FFB81C', secondary: '#111111' },
  BUF: { primary: '#003087', secondary: '#FFB81C' },
  CGY: { primary: '#D2001C', secondary: '#F1BE48' },
  CAR: { primary: '#CE1126', secondary: '#111111' },
  CHI: { primary: '#CF0A2C', secondary: '#111111' },
  COL: { primary: '#6F263D', secondary: '#236192' },
  CBJ: { primary: '#002654', secondary: '#CE1126' },
  DAL: { primary: '#006847', secondary: '#8F8F8C' },
  DET: { primary: '#CE1126', secondary: '#FFFFFF' },
  EDM: { primary: '#041E42', secondary: '#FF4C00' },
  FLA: { primary: '#C8102E', secondary: '#B9975B' },
  LAK: { primary: '#111111', secondary: '#A2AAAD' },
  MIN: { primary: '#154734', secondary: '#A6192E' },
  MTL: { primary: '#AF1E2D', secondary: '#192168' },
  NSH: { primary: '#FFB81C', secondary: '#041E42' },
  NJD: { primary: '#CE1126', secondary: '#111111' },
  NYI: { primary: '#00539B', secondary: '#F47D30' },
  NYR: { primary: '#0038A8', secondary: '#CE1126' },
  OTT: { primary: '#DA1A32', secondary: '#B79257' },
  PHI: { primary: '#F74902', secondary: '#111111' },
  PIT: { primary: '#FCB514', secondary: '#111111' },
  SJS: { primary: '#006D75', secondary: '#EA7200' },
  SEA: { primary: '#001628', secondary: '#99D9D9' },
  STL: { primary: '#002F87', secondary: '#FCB514' },
  TBL: { primary: '#002868', secondary: '#FFFFFF' },
  TOR: { primary: '#00205B', secondary: '#FFFFFF' },
  UTA: { primary: '#69B3E7', secondary: '#111111' },
  VAN: { primary: '#00205B', secondary: '#00843D' },
  VGK: { primary: '#B4975A', secondary: '#333F42' },
  WSH: { primary: '#C8102E', secondary: '#041E42' },
  WPG: { primary: '#041E42', secondary: '#004C97' },
};

function TeamCrest({ abbrev, size = 34 }) {
  const colors = TEAM_COLORS[abbrev] || { primary: '#1e293b', secondary: '#38bdf8' };
  return (
    <div style={{ width: size, height: size, borderRadius: Math.round(size * 0.28), background: colors.primary, border: '1px solid rgba(255,255,255,0.16)', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <div style={{ position: 'absolute', right: -6, bottom: -6, width: '60%', height: '60%', background: colors.secondary, transform: 'rotate(-35deg)', opacity: 0.9 }} />
      <span style={{ position: 'relative', zIndex: 1, color: '#ffffff', fontWeight: 900, fontSize: Math.round(size * 0.31), letterSpacing: '-0.02em', textShadow: '0 1px 2px rgba(0,0,0,0.65)' }}>{abbrev}</span>
    </div>
  );
}

function JerseyBadge({ number, team, prob }) {
  const colors = TEAM_COLORS[team] || { primary: '#1e293b', secondary: '#94a3b8' };
  const ringColor = prob >= 65 ? '#22c55e' : prob >= 50 ? '#3b82f6' : '#64748b';
  return (
    <div style={{ width: 54, height: 54, borderRadius: '50%', border: `2.5px solid ${ringColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1220', flexShrink: 0 }}>
      <svg width="38" height="38" viewBox="0 0 64 64">
        <path d="M18 10 L25 7 Q32 12 39 7 L46 10 L58 21 L51 30 L45 25 L45 55 L19 55 L19 25 L13 30 L6 21 Z" fill={colors.primary} stroke={colors.secondary} strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="19" y1="49" x2="45" y2="49" stroke={colors.secondary} strokeWidth="2.5" />
        <text x="32" y="38" textAnchor="middle" fill="#ffffff" fontSize="17" fontWeight="800" fontFamily="system-ui, sans-serif">{number || '•'}</text>
      </svg>
    </div>
  );
}

function ProbCircle({ prob }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (prob / 100) * circumference;
  const fairOdd = prob > 0 ? (100 / prob).toFixed(2) : '—';
  const strokeColor = prob >= 65 ? '#22c55e' : prob >= 50 ? '#3b82f6' : '#60a5fa';
  return (
    <div style={{ position: 'relative', width: 68, height: 68, flexShrink: 0 }}>
      <svg width="68" height="68" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="34" cy="34" r={radius} fill="none" stroke="#1e293b" strokeWidth="4.5" />
        <circle cx="34" cy="34" r={radius} fill="none" stroke={strokeColor} strokeWidth="4.5" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1.1 }}>
        <span style={{ fontSize: 15, fontWeight: 800, color: '#f8fafc' }}>{prob}%</span>
        <span style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>juste {fairOdd}</span>
      </div>
    </div>
  );
}

function PlayerDetailModal({ player, statType, threshold, modelMode, isFav, onToggleFav, onClose }) {
  if (!player) return null;

  const st = player.stats?.[statType] || {};
  const metaMap = {
    points: { plural: 'points', singular: 'point' },
    goals: { plural: 'buts', singular: 'but' },
    assists: { plural: 'passes', singular: 'passe' },
    shots: { plural: 'tirs cadrés', singular: 'tir cadré' },
  };
  const meta = metaMap[statType] || metaMap.points;

  const projVal = modelMode === 'season' ? st.projSeason : modelMode === 'form' ? st.projForm : st.proj;
  const probsObj = modelMode === 'season' ? st.probsSeason : modelMode === 'form' ? st.probsForm : st.probs;

  const values = (st.seasonLogs && st.seasonLogs.length > 0 ? st.seasonLogs : st.last10 || []).map(Number);
  const last5Vals = values.slice(-5);

  const rolling5 = values.map((_, idx) => {
    const slice = values.slice(Math.max(0, idx - 4), idx + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });

  const width = 340;
  const height = 135;
  const padL = 18, padR = 10, padT = 12, padB = 18;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxVal = Math.max(4, threshold, ...values);

  const getY = (v) => padT + chartH - (v / maxVal) * chartH;
  const barStep = values.length > 0 ? chartW / values.length : chartW;
  const barW = Math.max(2, Math.min(8, barStep * 0.62));

  const linePoints = rolling5
    .map((v, i) => `${(padL + i * barStep + barStep / 2).toFixed(1)},${getY(v).toFixed(1)}`)
    .join(' ');

  const getProbBadgeStyle = (p) => {
    if (p >= 60) return { background: '#164e33', color: '#4ade80' };
    if (p >= 25) return { background: '#423615', color: '#facc15' };
    return { background: '#451a1a', color: '#f87171' };
  };

  const actualVal = player.gameActual ? (player.gameActual[statType] ?? 0) : null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        backgroundColor: 'rgba(4, 8, 16, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '540px', maxHeight: '90vh',
          overflowY: 'auto', backgroundColor: '#0e1624',
          borderTopLeftRadius: '22px', borderTopRightRadius: '22px',
          borderTop: '1px solid #1e293b', padding: '18px 16px 32px',
          color: '#f8fafc', boxShadow: '0 -10px 30px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <JerseyBadge number={player.number} team={player.team} prob={probsObj?.[threshold] || 70} />
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, letterSpacing: '-0.3px' }}>{player.name}</h2>
              <div style={{ fontSize: '12.5px', color: '#94a3b8', marginTop: '2px' }}>
                {player.position} · {player.teamName || player.team}
              </div>
              {player.gameActual && (
                <div style={{ fontSize: '12.5px', color: '#cbd5e1', marginTop: '2px' }}>
                  · ce match : {actualVal} {actualVal > 1 ? meta.plural : meta.singular} vs {player.opponent}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => onToggleFav(player.id)}
              style={{ background: 'none', border: 'none', color: isFav ? '#facc15' : '#94a3b8', fontSize: '22px', cursor: 'pointer', padding: '4px' }}
              aria-label="Favori"
            >
              {isFav ? '★' : '☆'}
            </button>
            <button
              onClick={onClose}
              style={{
                width: '34px', height: '34px', borderRadius: '50%',
                backgroundColor: '#182234', border: '1px solid #283548',
                color: '#94a3b8', fontSize: '16px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '18px' }}>
          {[
            { label: 'Projection (avant match)', val: Number(projVal || 0).toFixed(2) },
            { label: 'Moyenne saison', val: Number(st.seasonAvg || 0).toFixed(2) },
            { label: 'Moyenne 10 der.', val: Number(st.avg10 || 0).toFixed(2) },
            { label: 'Matchs joués', val: player.gamesPlayed || values.length || '-' },
            { label: 'Temps de jeu saison', val: player.toiSeason || player.toiFormatted || '-' },
            { label: 'Temps de jeu 5 der.', val: player.toi5 || player.toiFormatted || '-' },
            { label: 'Temps de jeu prévu', val: player.toiFormatted || '-' },
            { label: 'Power play / match', val: player.avgPpFormatted || '-' },
            { label: 'PP derniers matchs', val: player.recentPpFormatted || player.avgPpFormatted || '-' },
          ].map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: '#131c2b',
                border: '1px solid #1e293b',
                borderRadius: '12px',
                padding: '12px 14px',
              }}
            >
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>{item.label}</div>
              <div style={{ fontSize: '21px', fontWeight: 800, color: '#f8fafc' }}>{item.val}</div>
            </div>
          ))}
        </div>

        {values.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
              {[0, 1, 2, 3, 4].map((tick) => (
                <text key={tick} x={4} y={getY(tick) + 3} fill="#64748b" fontSize="8">{tick}</text>
              ))}

              {values.map((v, i) => {
                const hit = v >= threshold;
                const x = padL + i * barStep + (barStep - barW) / 2;
                const y = getY(v);
                const h = Math.max(2, padT + chartH - y);
                return (
                  <rect key={i} x={x} y={y} width={barW} height={h} rx={1.5} fill={hit ? '#22c55e' : '#334155'} />
                );
              })}

              <line x1={padL} y1={getY(threshold)} x2={width - padR} y2={getY(threshold)} stroke="#4ade80" strokeWidth="1" strokeDasharray="3,3" />
              <text x={width - padR - 2} y={getY(threshold) - 4} fill="#4ade80" fontSize="8" textAnchor="end">ligne {threshold}+</text>

              <polyline fill="none" stroke="#a855f7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" points={linePoints} />

              <text x={padL} y={height - 3} fill="#64748b" fontSize="8">début de saison</text>
              <text x={width - padR} y={height - 3} fill="#64748b" fontSize="8" textAnchor="end">dernier match</text>
            </svg>

            <p style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.4', margin: '6px 0 0' }}>
              Barres : {meta.plural} par match (vert = ligne {threshold}+ atteinte) · courbe violette : moyenne sur 5 matchs
            </p>
          </div>
        )}

        {player.gameActual && (
          <div style={{
            backgroundColor: '#131c2b',
            border: '1px solid #1e293b',
            borderRadius: '12px',
            padding: '12px 14px',
            textAlign: 'center',
            fontSize: '13px',
            color: '#94a3b8',
            lineHeight: '1.45',
            marginBottom: '18px',
          }}>
            Projection calculée avec les données actuelles du joueur, qui incluent déjà ce match.
          </div>
        )}

        <div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '0.8fr 1.1fr 1fr 1fr 1fr',
            fontSize: '11px',
            fontWeight: 700,
            color: '#64748b',
            padding: '0 6px 8px',
            borderBottom: '1px solid #1e293b',
            textAlign: 'center',
          }}>
            <span style={{ textAlign: 'left' }}>LIGNE</span>
            <span>PROBA</span>
            <span>JUSTE</span>
            <span>5 DER.</span>
            <span style={{ textAlign: 'right' }}>SAISON</span>
          </div>

          {[1, 2, 3, 4].map((l) => {
            const prob = Math.round(probsObj?.[l] ?? 0);
            const fairOdds = prob > 0 ? (100 / prob).toFixed(2) : '—';
            const hits5 = last5Vals.filter((v) => v >= l).length;
            const seasonHitPct = values.length > 0
              ? Math.round((values.filter((v) => v >= l).length / values.length) * 100)
              : 0;

            return (
              <div
                key={l}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '0.8fr 1.1fr 1fr 1fr 1fr',
                  alignItems: 'center',
                  padding: '11px 6px',
                  borderBottom: l < 4 ? '1px solid #162032' : 'none',
                  fontSize: '14px',
                  textAlign: 'center',
                }}
              >
                <span style={{ textAlign: 'left', fontWeight: 700, color: '#e2e8f0' }}>{l}+</span>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <span style={{
                    ...getProbBadgeStyle(prob),
                    padding: '3px 10px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '13px',
                    minWidth: '52px',
                  }}>
                    {prob} %
                  </span>
                </div>
                <span style={{ color: '#cbd5e1', fontWeight: 600 }}>{fairOdds}</span>
                <span style={{ color: '#cbd5e1', fontWeight: 600 }}>{hits5}/{last5Vals.length || 5}</span>
                <span style={{ textAlign: 'right', color: '#cbd5e1', fontWeight: 600 }}>{seasonHitPct} %</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingGame, setRefreshingGame] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })
  );
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [mainTab, setMainTab] = useState('matchs');
  const [statType, setStatType] = useState('points');
  const [threshold, setThreshold] = useState(1);
  const [posFilter, setPosFilter] = useState('ALL');
  const [leaderSort, setLeaderSort] = useState('streak');
  const [modelMode, setModelMode] = useState('combined');
  const [sortBy, setSortBy] = useState('prob');
  const [favorites, setFavorites] = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const miniCarouselRef = useRef(null);
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const touchCurrentX = useRef(null);
  const [swipeDelta, setSwipeDelta] = useState(0);

    
    const [reliableOnly, setReliableOnly] = useState(false);
  const [showPreMatchSheet, setShowPreMatchSheet] = useState(true);
  
  const [trackRecord, setTrackRecord] = useState(null);
  const [showTrackDetails, setShowTrackDetails] = useState(false);

  useEffect(() => {
    fetch('/api/track-record')
      .then((r) => r.json())
      .then((d) => { if (d && d.total > 0) setTrackRecord(d); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('nhl_favs') || '[]');
      if (Array.isArray(saved)) setFavorites(saved);
    } catch {}
  }, []);

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('nhl_favs', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const dateTabs = useMemo(() => {
    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
    const [y, m, d] = todayStr.split('-').map(Number);
    const baseUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const gameCountMap = {};
    for (const item of data?.gameWeek || []) {
      gameCountMap[item.date] = item.numberOfGames;
    }
    const tabs = [];
    for (let offset = -3; offset <= 3; offset++) {
      const dt = new Date(baseUtc.getTime() + offset * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const dayShort = dt.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '').toUpperCase();
      const dayNum = dt.getUTCDate();
      const fullLabel = dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
      tabs.push({
        iso,
        isToday: offset === 0,
        isPast: offset < 0,
        topLabel: offset === 0 ? 'AUJ.' : `${dayShort} ${dayNum}`,
        subLabel: offset < 0 ? 'résultats' : offset === 0 ? '• en cours' : gameCountMap[iso] !== undefined ? `${gameCountMap[iso]} m` : 'matchs',
        fullLabel,
      });
    }
    return tabs;
  }, [data?.gameWeek]);

  const activeDateStr = useMemo(() => {
    if (selectedDate && selectedDate !== 'now') return selectedDate;
    return data?.date || dateTabs.find((t) => t.isToday)?.iso;
  }, [selectedDate, data?.date, dateTabs]);

  const activeDateTab = useMemo(() => dateTabs.find((t) => t.iso === activeDateStr) || dateTabs[3], [dateTabs, activeDateStr]);

  const fetchData = async (dateStr = selectedDate, gameId = null, silent = false) => {
    if (silent) setRefreshingGame(true);
    else setLoading(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams();
      if (dateStr) params.set('date', dateStr);
      if (gameId) params.set('gameId', String(gameId));
      params.set('_t', String(Date.now()));
      const res = await fetch(`/api/nhl?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erreur serveur');
      setData(json);
      if (!gameId && json.games?.length > 0) setSelectedGameId(json.games[0].id);
    } catch (e) {
      setErrorMsg(e.message || 'Impossible de charger les données NHL.');
    } finally {
      setLoading(false);
      setRefreshingGame(false);
    }
  };

  useEffect(() => {
    fetchData(selectedDate, null, false);
  }, [selectedDate]);

    const displayedGames = useMemo(() => {
    if (!data?.games?.length) return [];
    const base = reliableOnly
      ? data.games.filter((g) => g.analysis?.isReliable)
      : [...data.games];
    return base.sort(
      (a, b) =>
        (b.analysis?.reliabilityScore || 0) - (a.analysis?.reliabilityScore || 0) ||
        (b.analysis?.favProb || 0) - (a.analysis?.favProb || 0)
    );
  }, [data?.games, reliableOnly]);

  const activeGame = useMemo(() => {
    if (!displayedGames.length) return null;
    return displayedGames.find((g) => g.id === selectedGameId) || displayedGames[0];
  }, [displayedGames, selectedGameId]);

    const activeGameIndex = useMemo(() => {
    if (!displayedGames.length || !activeGame) return 0;
    const idx = displayedGames.findIndex((g) => g.id === activeGame.id);
    return idx >= 0 ? idx : 0;
  }, [displayedGames, activeGame]);

  useEffect(() => {
    if (!miniCarouselRef.current || !displayedGames.length || !activeGame) return;
    const idx = displayedGames.findIndex((g) => g.id === activeGame.id);
    if (idx >= 0 && miniCarouselRef.current.children[idx]) {
      miniCarouselRef.current.children[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeGame?.id, displayedGames]);

  const handleSelectGame = (gameId) => {
    if (gameId === selectedGameId) return;
    setSelectedGameId(gameId);
    setTeamFilter('ALL');
    fetchData(selectedDate, gameId, true);
  };

  const selectGameByOffset = (dir) => {
    if (!displayedGames.length || !activeGame) return;
    const idx = displayedGames.findIndex((g) => g.id === activeGame.id);
    const nextIdx = (idx + dir + displayedGames.length) % displayedGames.length;
    handleSelectGame(displayedGames[nextIdx].id);
  };


  const handleTouchStart = (e) => {
    if (!e.touches || !e.touches[0]) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchCurrentX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    if (touchStartX.current === null || !e.touches || !e.touches[0]) return;
    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    touchCurrentX.current = x;
    const dx = x - touchStartX.current;
    const dy = y - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy)) {
      setSwipeDelta(Math.max(-90, Math.min(90, dx * 0.45)));
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const dx = touchCurrentX.current - touchStartX.current;
    touchStartX.current = null;
    touchStartY.current = null;
    setSwipeDelta(0);
    if (Math.abs(dx) >= 30) {
      if (dx < 0) selectGameByOffset(1);
      else selectGameByOffset(-1);
    }
  };

  const formatParisTime = (utcStr) => {
    if (!utcStr) return 'À venir';
    try {
      return new Date(utcStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
    } catch { return 'À venir'; }
  };

  const getGameStatusLabel = (g) => {
    if (!g) return '';
    if (g.gameState === 'FINAL' || g.gameState === 'OFF') return 'Terminé';
    if (g.gameState === 'LIVE' || g.gameState === 'CRIT') return 'En direct';
    return formatParisTime(g.startTimeUTC);
  };

  const statLabels = { points: 'points', goals: 'buts', assists: 'passes', shots: 'tirs' };
  const finishedCount = useMemo(() => (data?.games || []).filter((g) => g.gameState === 'FINAL' || g.gameState === 'OFF').length, [data]);

  const filteredPlayers = useMemo(() => {
    if (!data?.players) return [];
    let list = [...data.players];
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.team.toLowerCase().includes(q));
    } else if (mainTab === 'matchs' && activeGame) {
      list = list.filter((p) => p.gameId === activeGame.id);
      if (teamFilter !== 'ALL') list = list.filter((p) => p.team === teamFilter);
    } else if (mainTab === 'favs') {
      list = list.filter((p) => favorites.includes(p.id));
    }
    if (posFilter === 'F') list = list.filter((p) => p.posCode !== 'D');
    else if (posFilter === 'D') list = list.filter((p) => p.posCode === 'D');

    const getProb = (p) => {
      const st = p.stats?.[statType];
      if (!st) return 0;
      if (modelMode === 'season') return st.probsSeason?.[threshold] || 0;
      if (modelMode === 'form') return st.probsForm?.[threshold] || 0;
      return st.probs?.[threshold] || 0;
    };
    const getForm10Hits = (p) => (p.stats?.[statType]?.last10 || []).filter((v) => v >= threshold).length;

    list.sort((a, b) => {
      if (mainTab === 'toi' || sortBy === 'toi') return (b.toiSeconds || 0) - (a.toiSeconds || 0);
      if (sortBy === 'form10') return getForm10Hits(b) - getForm10Hits(a) || getProb(b) - getProb(a);
      return getProb(b) - getProb(a);
    });
    return list;
  }, [data, searchQuery, mainTab, activeGame, teamFilter, favorites, posFilter, statType, modelMode, threshold, sortBy]);

  const filteredLeaders = useMemo(() => {
    const rawList = data?.leaders?.[statType] || [];
    let list = rawList.map((item) => {
      const matchedPlayer = (data?.players || []).find((pl) => pl.id === item.id);
      const streak = matchedPlayer?.stats?.[statType]?.streak || item.streaks?.[statType] || 0;
      return { ...item, matchedPlayer, streak };
    });

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.team.toLowerCase().includes(q));
    }
    if (posFilter === 'F') list = list.filter((p) => p.posCode !== 'D');
    else if (posFilter === 'D') list = list.filter((p) => p.posCode === 'D');

    if (leaderSort === 'streak') {
      list.sort((a, b) => {
        const aHas = a.streak >= 2 ? a.streak : 0;
        const bHas = b.streak >= 2 ? b.streak : 0;
        if (bHas !== aHas) return bHas - aHas;
        return b.value - a.value;
      });
    } else {
      list.sort((a, b) => b.value - a.value);
    }

    return list;
  }, [data?.leaders, data?.players, statType, searchQuery, posFilter, leaderSort]);

   const activeHighlights = useMemo(() => {
    if (!activeGame || !data?.players) return null;
    const gamePlayers = data.players.filter((p) => p.gameId === activeGame.id);
    if (!gamePlayers.length) return null;
    const hasActual = gamePlayers.some((p) => p.gameActual !== null);
    if (hasActual) {
      const qualifiers = gamePlayers.filter((p) => (p.gameActual?.[statType] || 0) >= threshold);
      const best = [...gamePlayers].sort((a, b) => (b.gameActual?.[statType] || 0) - (a.gameActual?.[statType] || 0))[0];
      const bestVal = best?.gameActual?.[statType] || 0;
      return {
        countText: `${qualifiers.length} joueurs à ${threshold}+ ${statLabels[statType]}`,
        bestText: bestVal > 0 ? `Meilleur total : ${best.name} (${bestVal})` : null,
      };
    }
    const likely = gamePlayers.filter((p) => {
      const st = p.stats?.[statType];
      const pr = modelMode === 'season' ? st?.probsSeason?.[threshold] || 0 : modelMode === 'form' ? st?.probsForm?.[threshold] || 0 : st?.probs?.[threshold] || 0;
      return pr >= 50;
    });
    const topProj = [...gamePlayers].sort((a, b) => (b.stats?.[statType]?.proj || 0) - (a.stats?.[statType]?.proj || 0))[0];
    return {
      countText: `${likely.length} joueurs à ≥50% (${threshold}+ ${statLabels[statType]})`,
      bestText: topProj ? `Meilleure proj. : ${topProj.name} (${topProj.stats?.[statType]?.proj})` : null,
    };
  }, [activeGame, data, statType, threshold, modelMode]);

  const teamOverview = useMemo(() => {
    if (mainTab !== 'matchs' || !activeGame || !data?.players) return null;
    const targetTeamAbbrev = teamFilter !== 'ALL' ? teamFilter : activeGame.home.abbrev;
    const isHome = targetTeamAbbrev === activeGame.home.abbrev;
    const teamInfo = isHome ? activeGame.home : activeGame.away;
    const oppInfo = isHome ? activeGame.away : activeGame.home;
    const teamPlayers = data.players.filter((p) => p.team === targetTeamAbbrev).sort((a, b) => (b.avgPpSec || 0) - (a.avgPpSec || 0));
    if (!teamPlayers.length) return null;
    const pp1 = teamPlayers.slice(0, 5);
    const pp2 = teamPlayers.slice(5, 10);
    const avgSec = (arr) => {
      if (!arr.length) return '0:00';
      const s = Math.round(arr.reduce((acc, x) => acc + (x.avgPpSec || 0), 0) / arr.length);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    return { teamInfo, oppInfo, isHome, pp1, pp2, pp1Avg: avgSec(pp1), pp2Avg: avgSec(pp2) };
  }, [mainTab, activeGame, teamFilter, data]);

  const formatOrdinalFr = (n) => (n === 1 ? '1er/32' : `${n}e/32`);
  const dayHeadingText = activeDateTab?.isToday ? 'Matchs du jour' : activeDateTab?.isPast ? `Résultats du ${activeDateTab.fullLabel}` : `Matchs du ${activeDateTab?.fullLabel || ''}`;

  const homeColor = TEAM_COLORS[activeGame?.home?.abbrev]?.primary || '#1e293b';
  const awayColor = TEAM_COLORS[activeGame?.away?.abbrev]?.primary || '#0f172a';

  const leaderCategoryLabel = {
    points: 'Points (Saison)',
    goals: 'Buts (Saison)',
    assists: 'Passes (Saison)',
    shots: 'Tirs cadrés (Saison)',
  };

  return (
    <div style={{ minHeight: '100vh', overflowX: 'hidden', background: '#080e1a', color: '#f1f5f9', fontFamily: 'system-ui, sans-serif', paddingBottom: 40 }}>
      <Head>
        <title>Décisifs NHL — Matchs, Probabilités &amp; Power Play</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
            <link rel="manifest" href="/manifest.json" />
          <meta name="theme-color" content="#080e1a" />

      </Head>

      <div style={{ maxWidth: 540, margin: '0 auto', padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: '#0f172a', border: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="22" height="22" viewBox="0 0 32 32">
                <ellipse cx="16" cy="12" rx="11" ry="4.5" fill="#38bdf8" />
                <path d="M5 12 v8 c0 2.5 4.9 4.5 11 4.5 s11-2 11-4.5 v-8" fill="#0284c7" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.15 }}>Décisifs <span style={{ color: '#38bdf8' }}>NHL</span></div>
              <div style={{ fontSize: 11, color: '#4ade80', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <span>●</span><span>Stats en direct</span>
              </div>
            </div>
          </div>

          <div style={{ position: 'relative', flex: 1, maxWidth: 205 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: '#64748b' }}>🔍</span>
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Chercher un joueur..." style={{ width: '100%', boxSizing: 'border-box', background: '#0f172a', border: '1px solid #1e293b', borderRadius: 11, padding: '8px 10px 8px 30px', color: '#f8fafc', fontSize: 12.5, outline: 'none' }} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 6, marginBottom: 8, scrollbarWidth: 'none' }}>
          {[
            { id: 'matchs', label: 'Matchs' },
            { id: 'top', label: 'Top du jour' },
            { id: 'leaders', label: 'Classement' },
            { id: 'toi', label: 'Temps de jeu' },
            { id: 'favs', label: `Favoris (${favorites.length})` },
          ].map((tab) => {
            const active = mainTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setMainTab(tab.id)} style={{ padding: '8px 13px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', whiteSpace: 'nowrap', background: active ? '#1e293b' : 'transparent', color: active ? '#f8fafc' : '#94a3b8', borderBottom: active ? '2px solid #38bdf8' : '2px solid transparent' }}>
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, background: '#0f172a', padding: 4, borderRadius: 12, border: '1px solid #1e293b', marginBottom: 10 }}>
          {[
            { id: 'shots', label: 'Tirs cadrés' },
            { id: 'points', label: 'Décisif' },
            { id: 'goals', label: 'Buteur' },
            { id: 'assists', label: 'Passeur' },
          ].map((s) => {
            const active = statType === s.id;
            return (
              <button key={s.id} onClick={() => setStatType(s.id)} style={{ padding: '8px 4px', borderRadius: 9, border: 'none', background: active ? 'linear-gradient(135deg, #38bdf8, #0284c7)' : 'transparent', color: active ? '#04121d' : '#94a3b8', fontWeight: 800, fontSize: 12.5, cursor: 'pointer' }}>
                {s.label}
              </button>
            );
          })}
        </div>

        {mainTab === 'leaders' ? (
          <div>
            <div style={{ marginBottom: 10, paddingLeft: 2 }}>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#f8fafc' }}>🏆 Classement NHL — {leaderCategoryLabel[statType]}</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                {leaderSort === 'streak' ? 'Séries en cours en premier (de la plus longue à la plus courte)' : 'Trié du plus grand total au plus petit'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
              <select value={leaderSort} onChange={(e) => setLeaderSort(e.target.value)} style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 10px', fontSize: 12.5, fontWeight: 700 }}>
                <option value="streak">Tri : Série 🔥</option>
                <option value="total">Tri : Total saison</option>
              </select>
              <select value={posFilter} onChange={(e) => setPosFilter(e.target.value)} style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 10px', fontSize: 12.5, fontWeight: 600 }}>
                <option value="ALL">Tous les postes</option>
                <option value="F">Attaquants</option>
                <option value="D">Défenseurs</option>
              </select>
            </div>

            {loading && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 13.5 }}>Chargement du classement NHL...</div>}

            {!loading && filteredLeaders.map((item, idx) => {
              const isFav = favorites.includes(item.id);
              const matchedPlayer = item.matchedPlayer;
              const streakCount = item.streak || 0;
              const displayRank = idx + 1;
              const medalColor = displayRank === 1 ? '#facc15' : displayRank === 2 ? '#cbd5e1' : displayRank === 3 ? '#fb923c' : '#64748b';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (matchedPlayer) setSelectedPlayer(matchedPlayer);
                  }}
                  style={{
                    background: '#0f172a',
                    border: streakCount >= 2 ? '1px solid rgba(249,115,22,0.38)' : '1px solid #1e293b',
                    borderRadius: 16,
                    padding: '12px',
                    marginBottom: 10,
                    display: 'grid',
                    gridTemplateColumns: '28px 54px 1fr 28px 60px',
                    alignItems: 'center',
                    gap: 8,
                    cursor: matchedPlayer ? 'pointer' : 'default',
                  }}
                >
                  <div style={{ textAlign: 'center', fontWeight: 900, fontSize: 14, color: medalColor }}>
                    #{displayRank}
                  </div>

                  <JerseyBadge number={item.number} team={item.team} prob={streakCount >= 2 ? 75 : 55} />

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14.5, color: '#f8fafc', lineHeight: 1.25 }}>
                      {item.name}
                      {matchedPlayer && <span style={{ color: '#38bdf8', marginLeft: 4 }}>›</span>}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                      <strong style={{ color: '#cbd5e1' }}>{item.team}</strong> • {item.position}{item.number ? ` • #${item.number}` : ''}
                    </div>
                    {streakCount >= 2 && (
                      <div style={{ marginTop: 5 }}>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: 'rgba(249,115,22,0.14)', border: '1px solid rgba(249,115,22,0.35)', color: '#fb923c' }}>
                          🔥 {streakCount} de suite
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(item.id);
                    }}
                    style={{ background: 'transparent', border: 'none', fontSize: 19, color: isFav ? '#facc15' : '#64748b', cursor: 'pointer', padding: 0, textAlign: 'center' }}
                  >
                    {isFav ? '★' : '☆'}
                  </button>

                  <div style={{
                    background: 'rgba(56,189,248,0.12)',
                    border: '1px solid rgba(56,189,248,0.35)',
                    borderRadius: 12,
                    padding: '6px 6px',
                    textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 17, fontWeight: 900, color: '#38bdf8', lineHeight: 1.1 }}>{item.value}</div>
                    <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>{statLabels[statType]}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (

                   <>
            <div style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 6, marginBottom: 10, scrollbarWidth: 'none' }}>
              {dateTabs.map((dt) => {
                const isSel = dt.iso === activeDateStr;
                return (
                  <button key={dt.iso} onClick={() => { setSelectedDate(dt.iso); setSelectedGameId(null); setTeamFilter('ALL'); }} style={{ padding: '8px 13px', borderRadius: 12, border: isSel ? '1.5px solid #38bdf8' : '1px solid #1e293b', background: isSel ? '#111c33' : '#0f172a', color: '#f8fafc', cursor: 'pointer', flexShrink: 0, textAlign: 'center', minWidth: 82 }}>
                    <div style={{ fontWeight: 800, fontSize: 12.5, color: dt.isToday ? '#38bdf8' : '#f8fafc' }}>{dt.topLabel}</div>
                    <div style={{ fontSize: 11, marginTop: 2, color: dt.isToday ? '#f87171' : '#94a3b8', fontWeight: dt.isToday ? 700 : 500 }}>{dt.subLabel}</div>
                  </button>
                );
              })}
            </div>

            <div style={{ marginBottom: 10, paddingLeft: 2 }}>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#f8fafc' }}>{dayHeadingText}</div>
              {data?.games && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{data.games.length} matchs • {finishedCount} terminés • heure de Paris</div>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, background: '#0f172a', padding: 4, borderRadius: 12, border: '1px solid #1e293b', marginBottom: 8 }}>
              {[1, 2, 3, 4].map((num) => {
                const active = threshold === num;
                return (
                  <button key={num} onClick={() => setThreshold(num)} style={{ padding: '8px 0', borderRadius: 9, border: 'none', fontWeight: 800, fontSize: 13.5, cursor: 'pointer', background: active ? 'linear-gradient(135deg, #38bdf8, #0284c7)' : 'transparent', color: active ? '#04121d' : '#94a3b8' }}>
                    {num}+
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr 1.15fr', gap: 6, marginBottom: 12 }}>
              <select value={posFilter} onChange={(e) => setPosFilter(e.target.value)} style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 8px', fontSize: 12.5, fontWeight: 600 }}>
                <option value="ALL">Tous</option>
                <option value="F">Attaquants</option>
                <option value="D">Défenseurs</option>
              </select>
              <select value={modelMode} onChange={(e) => setModelMode(e.target.value)} style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 8px', fontSize: 12.5, fontWeight: 600 }}>
                <option value="combined">Mod. combiné</option>
                <option value="season">Mod. saison</option>
                <option value="form">Mod. forme</option>
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 8px', fontSize: 12.5, fontWeight: 600 }}>
                <option value="prob">Tri : proba</option>
                <option value="form10">Tri : forme 10</option>
                <option value="toi">Tri : tps jeu</option>
              </select>
            </div>


                            {mainTab === 'matchs' && !searchQuery && data?.games?.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                  <button
                    onClick={() => setReliableOnly((v) => !v)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 12px',
                      borderRadius: 10,
                      border: reliableOnly ? '1.5px solid #22c55e' : '1px solid #1e293b',
                      background: reliableOnly ? 'rgba(34,197,94,0.16)' : '#0f172a',
                      color: reliableOnly ? '#4ade80' : '#cbd5e1',
                      fontWeight: 800,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <span>{reliableOnly ? '✅' : '🎯'}</span>
                    <span>
                      Affiches fiables ({data.games.filter((g) => g.analysis?.isReliable).length}/{data.games.length})
                    </span>
                  </button>
                  <span style={{ fontSize: 11, color: '#64748b' }}>Triées par fiabilité (4 critères)</span>
                </div>
          {trackRecord && (
            <div style={{ marginTop: 8 }}>
              <button
                onClick={() => setShowTrackDetails(!showTrackDetails)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  background: 'rgba(15, 23, 42, 0.9)',
                  color: '#f8fafc',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>📊 Bilan réel (5 derniers jours) : <strong style={{ color: '#4ade80' }}>{trackRecord.won}/{trackRecord.total} ({trackRecord.rate}%)</strong></span>
                <span style={{ color: '#38bdf8' }}>{showTrackDetails ? '▲' : '▼ Détails'}</span>
              </button>
              {showTrackDetails && trackRecord.recentPicks?.length > 0 && (
                <div style={{ marginTop: 6, padding: '8px 10px', borderRadius: 10, background: '#0f172a', border: '1px solid #1e293b', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {trackRecord.recentPicks.map((p, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: 11,
                        padding: '4px 8px',
                        borderRadius: 8,
                        background: p.win ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: p.win ? '#4ade80' : '#f87171',
                        border: `1px solid ${p.win ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                      }}
                    >
                      {p.win ? '✅' : '❌'} {p.date} · {p.match} (Pick {p.pick} · {p.score})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

                {displayedGames.length === 0 ? (
                  <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 14, padding: 14, textAlign: 'center', fontSize: 12.5, color: '#94a3b8' }}>
                    Aucune affiche ne valide les 4 critères stricts ce soir.{' '}
                    <button onClick={() => setReliableOnly(false)} style={{ background: 'none', border: 'none', color: '#38bdf8', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
                      Voir tous les matchs
                    </button>
                  </div>
                ) : (
                  <div style={{ position: 'relative' }}>
                    <button onClick={() => selectGameByOffset(-1)} style={{ position: 'absolute', left: -4, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: 'rgba(15,23,42,0.94)', border: '1px solid #334155', color: '#f8fafc', fontWeight: 800, cursor: 'pointer' }}>‹</button>
                    <div ref={miniCarouselRef} style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 28px', scrollbarWidth: 'none' }}>
                      {displayedGames.map((g) => {
                        const isSel = activeGame?.id === g.id;
                        const hasScore = g.home.score !== null && g.away.score !== null;
                        const rel = g.analysis?.isReliable;
                        return (
                          <button key={g.id} onClick={() => handleSelectGame(g.id)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 14, border: isSel ? '1.5px solid #38bdf8' : rel ? '1px solid rgba(34,197,94,0.38)' : '1px solid #1e293b', background: isSel ? '#111c33' : '#0f172a', color: '#f8fafc', cursor: 'pointer', flexShrink: 0, textAlign: 'left' }}>
                            <TeamCrest abbrev={g.home.abbrev} size={30} />
                            <div>
                              <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap' }}>{hasScore ? `${g.home.abbrev} ${g.home.score} – ${g.away.score} ${g.away.abbrev}` : `${g.home.abbrev} vs ${g.away.abbrev}`}</div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, marginTop: 2 }}>
                                <span style={{ color: '#94a3b8' }}>{getGameStatusLabel(g)}</span>
                                {g.analysis && (
                                  <span style={{ padding: '1px 5px', borderRadius: 6, fontWeight: 800, background: rel ? 'rgba(34,197,94,0.16)' : 'rgba(245,158,11,0.14)', color: rel ? '#4ade80' : '#fbbf24' }}>
                                    {rel ? `✅ ${g.analysis.favTeam} ${g.analysis.favProb}%` : `⚠️ ${g.analysis.favProb}%`}
                                  </span>
                                )}
                              </div>
                            </div>
                            <TeamCrest abbrev={g.away.abbrev} size={30} />
                          </button>
                        );
                      })}
                    </div>
                    <button onClick={() => selectGameByOffset(1)} style={{ position: 'absolute', right: -4, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: 'rgba(15,23,42,0.94)', border: '1px solid #334155', color: '#f8fafc', fontWeight: 800, cursor: 'pointer' }}>›</button>
                  </div>
                )}
              </div>
            )}

              

            {mainTab === 'matchs' && !searchQuery && activeGame && (
              <div style={{ marginBottom: 14 }}>
                <div
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchEnd}
                  style={{
                    background: `linear-gradient(90deg, ${homeColor}44 0%, #0f172a 50%, ${awayColor}44 100%)`,
                    border: '1px solid #1e293b',
                    borderRadius: 18,
                    padding: 16,
                    touchAction: 'pan-y',
                    transform: `translateX(${swipeDelta}px)`,
                    transition: swipeDelta === 0 ? 'transform 0.2s ease-out' : 'none',
                    userSelect: 'none',
                  }}
                >
                  {data.games.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, fontSize: 11.5, color: '#94a3b8' }}>
                      <span>Match {activeGameIndex + 1} / {data.games.length}</span>
                      <span>⇄ Glisser pour changer</span>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 8, textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <TeamCrest abbrev={activeGame.home.abbrev} size={48} />
                      <div style={{ fontWeight: 800, fontSize: 14, marginTop: 8, lineHeight: 1.2 }}>{activeGame.home.name}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Domicile</div>
                    </div>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 28, letterSpacing: '0.03em' }}>{activeGame.home.score !== null && activeGame.away.score !== null ? `${activeGame.home.score} – ${activeGame.away.score}` : formatParisTime(activeGame.startTimeUTC)}</div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{getGameStatusLabel(activeGame)}</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <TeamCrest abbrev={activeGame.away.abbrev} size={48} />
                      <div style={{ fontWeight: 800, fontSize: 14, marginTop: 8, lineHeight: 1.2 }}>{activeGame.away.name}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>Extérieur</div>
                    </div>
                  </div>

                  {activeGame.odds && (
                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ textAlign: 'center', fontSize: 11.5, color: '#94a3b8', marginBottom: 8 }}>Cotes 1N2 • 60 minutes • avant match</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                        <div style={{ background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '8px 6px', textAlign: 'center' }}>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{activeGame.odds.home < activeGame.odds.away ? '★ ' : ''}{activeGame.home.abbrev}</div>
                          <div style={{ fontWeight: 800, fontSize: 15, color: '#f8fafc', marginTop: 2 }}>{activeGame.odds.home.toFixed(2)}</div>
                        </div>
                        <div style={{ background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '8px 6px', textAlign: 'center' }}>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>Nul</div>
                          <div style={{ fontWeight: 800, fontSize: 15, color: '#f8fafc', marginTop: 2 }}>{activeGame.odds.draw.toFixed(2)}</div>
                        </div>
                        <div style={{ background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '8px 6px', textAlign: 'center' }}>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{activeGame.odds.away < activeGame.odds.home ? '★ ' : ''}{activeGame.away.abbrev}</div>
                          <div style={{ fontWeight: 800, fontSize: 15, color: '#f8fafc', marginTop: 2 }}>{activeGame.odds.away.toFixed(2)}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeGame.home.sog !== null && activeGame.away.sog !== null && (
                    <div style={{ marginTop: 14 }}>
                      <div style={{ textAlign: 'center', fontSize: 11.5, color: '#94a3b8', marginBottom: 6 }}>Tirs cadrés du match</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontWeight: 800, fontSize: 14 }}>{activeGame.home.sog}</span>
                        <div style={{ flex: 1, height: 6, borderRadius: 999, background: '#1e293b', overflow: 'hidden', display: 'flex' }}>
                          <div style={{ width: `${(activeGame.home.sog / Math.max(1, activeGame.home.sog + activeGame.away.sog)) * 100}%`, background: '#38bdf8' }} />
                          <div style={{ flex: 1, background: '#f59e0b' }} />
                        </div>
                        <span style={{ fontWeight: 800, fontSize: 14 }}>{activeGame.away.sog}</span>
                      </div>
                    </div>
                  )}

                  {activeHighlights && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 14 }}>
                      <div style={{ width: 'fit-content', background: 'rgba(15,23,42,0.8)', border: '1px solid #1e293b', borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700, color: '#e2e8f0' }}>{activeHighlights.countText}</div>
                      {activeHighlights.bestText && <div style={{ width: 'fit-content', background: 'rgba(15,23,42,0.8)', border: '1px solid #1e293b', borderRadius: 999, padding: '5px 12px', fontSize: 12, color: '#cbd5e1' }}>{activeHighlights.bestText}</div>}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 14 }}>
                    <button onClick={() => setTeamFilter(teamFilter === activeGame.home.abbrev ? 'ALL' : activeGame.home.abbrev)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 12px', borderRadius: 12, border: teamFilter === activeGame.home.abbrev ? '1.5px solid #38bdf8' : '1px solid #334155', background: teamFilter === activeGame.home.abbrev ? 'rgba(56,189,248,0.16)' : 'rgba(15,23,42,0.85)', color: '#f8fafc', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>
                      <TeamCrest abbrev={activeGame.home.abbrev} size={24} /><span>Domicile</span>
                    </button>
                    <button onClick={() => setTeamFilter(teamFilter === activeGame.away.abbrev ? 'ALL' : activeGame.away.abbrev)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 12px', borderRadius: 12, border: teamFilter === activeGame.away.abbrev ? '1.5px solid #38bdf8' : '1px solid #334155', background: teamFilter === activeGame.away.abbrev ? 'rgba(56,189,248,0.16)' : 'rgba(15,23,42,0.85)', color: '#f8fafc', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>
                      <TeamCrest abbrev={activeGame.away.abbrev} size={24} /><span>Extérieur</span>
                    </button>
                  </div>
                                      {activeGame.analysis && (
                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                      <button
                        onClick={() => setShowPreMatchSheet((v) => !v)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: activeGame.analysis.isReliable ? 'rgba(34,197,94,0.14)' : 'rgba(245,158,11,0.12)',
                          border: activeGame.analysis.isReliable ? '1px solid rgba(34,197,94,0.4)' : '1px solid rgba(245,158,11,0.35)',
                          borderRadius: 12,
                          padding: '9px 12px',
                          color: '#f8fafc',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
                          <span style={{ fontSize: 15 }}>{activeGame.analysis.isReliable ? '✅' : '⚠️'}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 12.5, color: activeGame.analysis.isReliable ? '#4ade80' : '#fbbf24' }}>
                              {activeGame.analysis.isReliable
                                ? `Affiche Fiable : ${activeGame.analysis.favTeam} (${activeGame.analysis.favProb}%)`
                                : `Match Piège / Vigilance (${activeGame.analysis.favTeam} ${activeGame.analysis.favProb}%)`}
                            </div>
                            <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                              Fiche d'analyse 5 étapes • xG {activeGame.analysis.xGHome} – {activeGame.analysis.xGAway}
                            </div>
                          </div>
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#94a3b8' }}>{showPreMatchSheet ? '▲' : '▼'}</span>
                      </button>

                      {showPreMatchSheet && (
                        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {(activeGame.analysis.strengths?.length > 0 || activeGame.analysis.warnings?.length > 0) && (
                            <div style={{ background: 'rgba(15,23,42,0.82)', border: '1px solid #1e293b', borderRadius: 12, padding: '9px 11px', fontSize: 11.5 }}>
                              {activeGame.analysis.strengths?.map((s, i) => (
                                <div key={`st-${i}`} style={{ color: '#4ade80', marginBottom: 3 }}>✓ {s}</div>
                              ))}
                              {activeGame.analysis.warnings?.map((w, i) => (
                                <div key={`wn-${i}`} style={{ color: '#fbbf24', marginBottom: 3 }}>⚠ {w}</div>
                              ))}
                            </div>
                          )}

                          <div style={{ background: 'rgba(15,23,42,0.82)', border: '1px solid #1e293b', borderRadius: 12, padding: '10px 11px' }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', marginBottom: 6 }}>ÉTAPE 2 & 3 • BILANS DOM/EXT, GARDIENS & FATIGUE B2B</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11.5 }}>
                              <div style={{ background: '#0b1220', borderRadius: 9, padding: 8, border: '1px solid #1e293b' }}>
                                <div style={{ fontWeight: 800, color: '#f8fafc', display: 'flex', justifyContent: 'space-between' }}>
                                  <span>{activeGame.home.abbrev} (Dom.)</span>
                                  {activeGame.analysis.homeB2B && <span style={{ color: '#f87171', fontSize: 10 }}>B2B</span>}
                                </div>
                                <div style={{ color: '#94a3b8', marginTop: 3 }}>Bilan Dom : <strong style={{ color: '#e2e8f0' }}>{activeGame.analysis.homeSplits?.homeRecord || '-'}</strong></div>
                                <div style={{ color: '#94a3b8' }}>GF/G : <strong style={{ color: '#4ade80' }}>{activeGame.analysis.homeSplits?.homeGFG}</strong> • GA/G : <strong style={{ color: '#f87171' }}>{activeGame.analysis.homeSplits?.homeGAG}</strong></div>
                                <div style={{ marginTop: 5, paddingTop: 5, borderTop: '1px solid #1e293b', color: '#cbd5e1' }}>
                                  🥅 <strong>{activeGame.analysis.homeGoalie?.name}</strong>
                                  <div style={{ fontSize: 10.5, color: '#38bdf8' }}>
                                    {activeGame.analysis.homeGoalie?.savePctg?.toFixed(3)} SV% • {activeGame.analysis.homeGoalie?.gaa} GAA
                                  </div>
                                </div>
                              </div>

                              <div style={{ background: '#0b1220', borderRadius: 9, padding: 8, border: '1px solid #1e293b' }}>
                                <div style={{ fontWeight: 800, color: '#f8fafc', display: 'flex', justifyContent: 'space-between' }}>
                                  <span>{activeGame.away.abbrev} (Ext.)</span>
                                  {activeGame.analysis.awayB2B && <span style={{ color: '#f87171', fontSize: 10 }}>B2B</span>}
                                </div>
                                <div style={{ color: '#94a3b8', marginTop: 3 }}>Bilan Ext : <strong style={{ color: '#e2e8f0' }}>{activeGame.analysis.awaySplits?.roadRecord || '-'}</strong></div>
                                <div style={{ color: '#94a3b8' }}>GF/G : <strong style={{ color: '#4ade80' }}>{activeGame.analysis.awaySplits?.roadGFG}</strong> • GA/G : <strong style={{ color: '#f87171' }}>{activeGame.analysis.awaySplits?.roadGAG}</strong></div>
                                <div style={{ marginTop: 5, paddingTop: 5, borderTop: '1px solid #1e293b', color: '#cbd5e1' }}>
                                  🥅 <strong>{activeGame.analysis.awayGoalie?.name}</strong>
                                  <div style={{ fontSize: 10.5, color: '#38bdf8' }}>
                                    {activeGame.analysis.awayGoalie?.savePctg?.toFixed(3)} SV% • {activeGame.analysis.awayGoalie?.gaa} GAA
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div style={{ background: 'rgba(15,23,42,0.82)', border: '1px solid #1e293b', borderRadius: 12, padding: '10px 11px' }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', marginBottom: 6 }}>ÉTAPE 4 • COTES JUSTES (MONEYLINE OT & PUCK LINE ±1.5)</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11.5 }}>
                              <div style={{ background: '#0b1220', borderRadius: 9, padding: 8, border: '1px solid #1e293b' }}>
                                <div style={{ color: '#94a3b8', fontSize: 10.5 }}>Moneyline (OT/SO inclus)</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                                  <span>{activeGame.home.abbrev} ({activeGame.analysis.markets?.probHomeML}%)</span>
                                  <strong style={{ color: '#f8fafc' }}>{activeGame.analysis.markets?.homeML?.toFixed(2)}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                                  <span>{activeGame.away.abbrev} ({activeGame.analysis.markets?.probAwayML}%)</span>
                                  <strong style={{ color: '#f8fafc' }}>{activeGame.analysis.markets?.awayML?.toFixed(2)}</strong>
                                </div>
                              </div>

                              <div style={{ background: '#0b1220', borderRadius: 9, padding: 8, border: '1px solid #1e293b' }}>
                                <div style={{ color: '#94a3b8', fontSize: 10.5 }}>Puck Line (-1.5 buts)</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                                  <span>{activeGame.home.abbrev} -1.5 ({activeGame.analysis.markets?.probHomePL}%)</span>
                                  <strong style={{ color: '#f8fafc' }}>{activeGame.analysis.markets?.homePL?.toFixed(2)}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                                  <span>{activeGame.away.abbrev} -1.5 ({activeGame.analysis.markets?.probAwayPL}%)</span>
                                  <strong style={{ color: '#f8fafc' }}>{activeGame.analysis.markets?.awayPL?.toFixed(2)}</strong>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div style={{ background: 'rgba(15,23,42,0.82)', border: '1px solid #1e293b', borderRadius: 12, padding: '10px 11px' }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', marginBottom: 6 }}>ÉTAPE 5 • PROJECTIONS xG PAR PÉRIODE & SCORES PROBABLES</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, textAlign: 'center', fontSize: 11, marginBottom: 8 }}>
                              {activeGame.analysis.periods?.map((p) => (
                                <div key={p.label} style={{ background: '#0b1220', borderRadius: 8, padding: '6px 4px', border: '1px solid #1e293b' }}>
                                  <div style={{ color: '#94a3b8', fontWeight: 700 }}>{p.label}</div>
                                  <div style={{ color: '#f8fafc', fontWeight: 800, marginTop: 2 }}>{p.home} – {p.away}</div>
                                </div>
                              ))}
                              <div style={{ background: 'rgba(56,189,248,0.14)', borderRadius: 8, padding: '6px 4px', border: '1px solid rgba(56,189,248,0.35)' }}>
                                <div style={{ color: '#38bdf8', fontWeight: 800 }}>Total xG</div>
                                <div style={{ color: '#f8fafc', fontWeight: 900, marginTop: 2 }}>{activeGame.analysis.xGHome} – {activeGame.analysis.xGAway}</div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {activeGame.analysis.topScores?.map((sc) => (
                                <span key={sc.score} style={{ background: '#0b1220', border: '1px solid #1e293b', borderRadius: 8, padding: '4px 8px', fontSize: 11, color: '#e2e8f0' }}>
                                  Score <strong>{sc.score}</strong> ({sc.prob}%)
                                </span>
                              ))}
                            </div>
                          </div>

                          <div style={{ background: 'rgba(15,23,42,0.82)', border: '1px solid #1e293b', borderRadius: 12, padding: '10px 11px' }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: '#38bdf8', marginBottom: 6 }}>TOP 3 POINTEURS ACTIFS (BUTS | PASSES | PTS | TIRS/M)</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11 }}>
                              <div>
                                <div style={{ fontWeight: 800, color: '#cbd5e1', marginBottom: 4 }}>{activeGame.home.abbrev}</div>
                                {activeGame.analysis.homeTop3?.map((pl) => (
                                  <div key={pl.id} style={{ background: '#0b1220', borderRadius: 7, padding: '5px 7px', marginBottom: 4, border: '1px solid #1e293b' }}>
                                    <div style={{ fontWeight: 700, color: '#f8fafc' }}>{pl.name}</div>
                                    <div style={{ color: '#94a3b8', fontSize: 10 }}>{pl.goals}B | {pl.assists}P | <strong style={{ color: '#38bdf8' }}>{pl.points}Pts</strong> | {pl.shotsPerGame} T/m</div>
                                  </div>
                                ))}
                              </div>
                              <div>
                                <div style={{ fontWeight: 800, color: '#cbd5e1', marginBottom: 4 }}>{activeGame.away.abbrev}</div>
                                {activeGame.analysis.awayTop3?.map((pl) => (
                                  <div key={pl.id} style={{ background: '#0b1220', borderRadius: 7, padding: '5px 7px', marginBottom: 4, border: '1px solid #1e293b' }}>
                                    <div style={{ fontWeight: 700, color: '#f8fafc' }}>{pl.name}</div>
                                    <div style={{ color: '#94a3b8', fontSize: 10 }}>{pl.goals}B | {pl.assists}P | <strong style={{ color: '#38bdf8' }}>{pl.points}Pts</strong> | {pl.shotsPerGame} T/m</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
            
        )}
          
</div>
                    )}

                </div>

                {data.games.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 9 }}>
                    {data.games.map((g, idx) => (
                      <button key={g.id} onClick={() => handleSelectGame(g.id)} style={{ width: idx === activeGameIndex ? 18 : 7, height: 7, borderRadius: 999, border: 'none', padding: 0, background: idx === activeGameIndex ? '#38bdf8' : '#334155', transition: 'all 0.2s ease', cursor: 'pointer' }} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {!loading && !searchQuery && teamOverview && (
              <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, padding: 14, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <TeamCrest abbrev={teamOverview.teamInfo.abbrev} size={38} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: '#f8fafc' }}>{teamOverview.teamInfo.name}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>{teamOverview.isHome ? 'Domicile' : 'Extérieur'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                  <div style={{ display: 'inline-block', width: 'fit-content', padding: '4px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)', color: '#fbbf24' }}>
                    Compo probable • vérifiée à {data?.checkedAt || '04:55'}
                  </div>
                  <div style={{ display: 'inline-block', width: 'fit-content', padding: '4px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)', color: '#4ade80' }}>
                    vs {teamOverview.oppInfo.abbrev} : {teamOverview.oppInfo.gaPerGame} buts concédés/m • {formatOrdinalFr(teamOverview.oppInfo.gaRank)}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #1e293b', paddingTop: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: '#f8fafc' }}>⚡ Power play</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 10 }}>unités probables (4 derniers matchs)</div>

                  <div style={{ display: 'grid', gridTemplateColumns: '95px 1fr', gap: 8, alignItems: 'start', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e2e8f0' }}>1re unité</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>≈ {teamOverview.pp1Avg} / match</div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {teamOverview.pp1.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => setSelectedPlayer(pl)}
                          style={{
                            background: '#162032',
                            border: '1px solid #26354d',
                            borderRadius: 999,
                            padding: '5px 10px',
                            fontSize: 12,
                            color: '#e2e8f0',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <strong style={{ color: '#38bdf8' }}>{pl.number}</strong>
                          <span>{pl.lastName || pl.name}</span>
                          <span style={{ color: '#64748b', fontSize: 11 }}>{pl.avgPpFormatted}</span>
                          <span style={{ color: '#64748b', fontSize: 11 }}>›</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {teamOverview.pp2.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: '95px 1fr', gap: 8, alignItems: 'start' }}>
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e2e8f0' }}>2e unité</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>≈ {teamOverview.pp2Avg} / match</div>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {teamOverview.pp2.map((pl) => (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => setSelectedPlayer(pl)}
                            style={{
                              background: '#162032',
                              border: '1px solid #26354d',
                              borderRadius: 999,
                              padding: '5px 10px',
                              fontSize: 12,
                              color: '#e2e8f0',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <strong style={{ color: '#38bdf8' }}>{pl.number}</strong>
                            <span>{pl.lastName || pl.name}</span>
                            <span style={{ color: '#64748b', fontSize: 11 }}>{pl.avgPpFormatted}</span>
                            <span style={{ color: '#64748b', fontSize: 11 }}>›</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(loading || refreshingGame) && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 13.5 }}>Chargement des joueurs du match...</div>}

            {!loading && errorMsg && (
              <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: 14, borderRadius: 12, fontSize: 13, marginBottom: 12 }}>
                {errorMsg}
              </div>
            )}
<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, padding: '8px 10px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, fontSize: 11, color: '#94a3b8' }}><span style={{ color: '#38bdf8', fontWeight: 800 }}>💎 VALUE</span><span>proba ≥60% + avantage</span><span>•</span><span style={{ color: '#fb7185', fontWeight: 800 }}>🌋 EN FEU</span><span>PP1 + série/forme</span><span>•</span><span style={{ color: '#c084fc', fontWeight: 700 }}>😴 Adv. B2B</span><span>adversaire 2e match/2j</span></div>

            {!loading && !refreshingGame && filteredPlayers.map((p) => {
              const st = p.stats?.[statType] || {};
              const prob = modelMode === 'season' ? st.probsSeason?.[threshold] || 0 : modelMode === 'form' ? st.probsForm?.[threshold] || 0 : st.probs?.[threshold] || 0;
              const projVal = modelMode === 'season' ? st.projSeason : modelMode === 'form' ? st.projForm : st.proj;
              const last10 = st.last10 || [];
              const last5 = last10.slice(-5);
              const hits5 = last5.filter((v) => v >= threshold).length;
              const hits10 = last10.filter((v) => v >= threshold).length;
              const isFav = favorites.includes(p.id);
              const isToiDown = (p.toiDiffSec || 0) < 0;
const isHot = p.ppUnit === 'PP1' && ((st.streak || 0) >= 2 || hits5 >= 4);
const oppGame = data?.games?.find((g) => g.home.abbrev === p.team || g.away.abbrev === p.team);
const isOppB2B = oppGame ? (oppGame.home.abbrev === p.team ? oppGame.away?.isB2B : oppGame.home?.isB2B) : Boolean(p.oppB2B);
const isValue = prob >= 60 && (p.ppUnit === 'PP1' || (st.streak || 0) >= 2 || isOppB2B);

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPlayer(p)}
                  style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, padding: 14, marginBottom: 12, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <JerseyBadge number={p.number} team={p.team} prob={prob} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15.5, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>{p.name}</span><span style={{ color: '#64748b', fontSize: 14 }}>›</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{p.position} • #{p.number} • proj. {projVal} {statLabels[statType]} • {p.toiFormatted} de jeu</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
{isValue && <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: 'rgba(56,189,248,0.16)', border: '1px solid rgba(56,189,248,0.45)', color: '#38bdf8' }}>💎 VALUE</span>}
{isHot && <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: 'rgba(244,63,94,0.16)', border: '1px solid rgba(244,63,94,0.45)', color: '#fb7185' }}>🌋 EN FEU</span>}
{isOppB2B && <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: 'rgba(168,85,247,0.16)', border: '1px solid rgba(168,85,247,0.4)', color: '#c084fc' }}>😴 Adv. B2B</span>}

                        {p.ppUnit && <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 800, background: 'rgba(234,179,8,0.14)', border: '1px solid rgba(234,179,8,0.4)', color: '#facc15' }}>⚡ {p.ppUnit}</span>}
                        {(st.streak || 0) >= 2 && <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: 'rgba(249,115,22,0.14)', border: '1px solid rgba(249,115,22,0.35)', color: '#fb923c' }}>🔥 {st.streak} de suite</span>}
                        {p.toiDiff && <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: isToiDown ? 'rgba(245,158,11,0.12)' : 'rgba(34,197,94,0.12)', border: isToiDown ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(34,197,94,0.35)', color: isToiDown ? '#fbbf24' : '#4ade80' }}>{isToiDown ? '↓' : '↑'} temps de jeu {p.toiDiff}</span>}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(p.id);
                      }}
                      style={{ background: 'transparent', border: 'none', fontSize: 20, color: isFav ? '#facc15' : '#64748b', cursor: 'pointer', padding: 4 }}
                    >
                      {isFav ? '★' : '☆'}
                    </button>
                    <ProbCircle prob={prob} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4, marginTop: 12 }}>
                    {last10.map((val, idx) => {
                      const hit = val >= threshold;
                      return (
                        <div key={idx} style={{ height: 26, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, background: hit ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.18)', border: hit ? '1px solid rgba(34,197,94,0.45)' : '1px solid rgba(239,68,68,0.4)', color: hit ? '#4ade80' : '#f87171' }}>
                          {val}
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, fontSize: 12 }}>
                    <div><strong style={{ color: '#f8fafc' }}>{hits5}/{last5.length || 5}</strong> <span style={{ color: '#94a3b8' }}>5 der.</span></div>
                    <div><strong style={{ color: '#f8fafc' }}>{hits10}/{last10.length || 10}</strong> <span style={{ color: '#94a3b8' }}>10 der.</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <strong style={{ color: '#f8fafc' }}>{st.seasonHitPct || 0} %</strong>
                      <span style={{ color: '#94a3b8' }}>saison</span>
                      <div style={{ width: 44, height: 5, borderRadius: 999, background: '#1e293b', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, st.seasonHitPct || 0)}%`, height: '100%', background: '#38bdf8' }} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      <PlayerDetailModal
        player={selectedPlayer}
        statType={statType}
        threshold={threshold}
        modelMode={modelMode}
        isFav={selectedPlayer ? favorites.includes(selectedPlayer.id) : false}
        onToggleFav={toggleFavorite}
        onClose={() => setSelectedPlayer(null)}
      />
    </div>
  );
}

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
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: colors.primary,
        border: '1px solid rgba(255,255,255,0.16)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          right: -6,
          bottom: -6,
          width: '60%',
          height: '60%',
          background: colors.secondary,
          transform: 'rotate(-35deg)',
          opacity: 0.9,
        }}
      />
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          color: '#ffffff',
          fontWeight: 900,
          fontSize: Math.round(size * 0.31),
          letterSpacing: '-0.02em',
          textShadow: '0 1px 2px rgba(0,0,0,0.65)',
        }}
      >
        {abbrev}
      </span>
    </div>
  );
}

function JerseyBadge({ number, team, prob }) {
  const colors = TEAM_COLORS[team] || { primary: '#1e293b', secondary: '#94a3b8' };
  const ringColor = prob >= 65 ? '#22c55e' : prob >= 50 ? '#3b82f6' : '#64748b';

  return (
    <div
      style={{
        width: 54,
        height: 54,
        borderRadius: '50%',
        border: `2.5px solid ${ringColor}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0b1220',
        flexShrink: 0,
      }}
    >
      <svg width="38" height="38" viewBox="0 0 64 64">
        <path
          d="M18 10 L25 7 Q32 12 39 7 L46 10 L58 21 L51 30 L45 25 L45 55 L19 55 L19 25 L13 30 L6 21 Z"
          fill={colors.primary}
          stroke={colors.secondary}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <line x1="19" y1="49" x2="45" y2="49" stroke={colors.secondary} strokeWidth="2.5" />
        <text
          x="32"
          y="38"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="17"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          {number || '•'}
        </text>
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
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="#1e293b"
          strokeWidth="4.5"
        />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1.1,
        }}
      >
        <span style={{ fontSize: 15, fontWeight: 800, color: '#f8fafc' }}>{prob}%</span>
        <span style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>
          juste {fairOdd}
        </span>
      </div>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingGame, setRefreshingGame] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedDate, setSelectedDate] = useState('now');
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [mainTab, setMainTab] = useState('matchs');
  const [statType, setStatType] = useState('points');
  const [threshold, setThreshold] = useState(1);
  const [posFilter, setPosFilter] = useState('ALL');
  const [modelMode, setModelMode] = useState('combined');
  const [sortBy, setSortBy] = useState('prob');

  const [favorites, setFavorites] = useState([]);

  const miniCarouselRef = useRef(null);
  const bigCardsRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const isProgrammaticScroll = useRef(false);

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
    if (data?.gameWeek) {
      for (const item of data.gameWeek) {
        gameCountMap[item.date] = item.numberOfGames;
      }
    }

    const tabs = [];
    for (let offset = -3; offset <= 3; offset++) {
      const dt = new Date(baseUtc.getTime() + offset * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const dayShort = dt
        .toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' })
        .replace('.', '')
        .toUpperCase();
      const dayNum = dt.getUTCDate();
      const fullLabel = dt.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      });

      tabs.push({
        iso,
        offset,
        isToday: offset === 0,
        isPast: offset < 0,
        topLabel: offset === 0 ? 'AUJ.' : `${dayShort} ${dayNum}`,
        subLabel:
          offset < 0
            ? 'résultats'
            : offset === 0
            ? '• en cours'
            : gameCountMap[iso] !== undefined
            ? `${gameCountMap[iso]} m`
            : 'matchs',
        fullLabel,
      });
    }
    return tabs;
  }, [data?.gameWeek]);

  const activeDateStr = useMemo(() => {
    if (selectedDate !== 'now') return selectedDate;
    return data?.date || dateTabs.find((t) => t.isToday)?.iso;
  }, [selectedDate, data?.date, dateTabs]);

  const activeDateTab = useMemo(() => {
    return dateTabs.find((t) => t.iso === activeDateStr) || dateTabs[3];
  }, [dateTabs, activeDateStr]);

  const fetchData = async (dateStr = selectedDate, gameId = null, silent = false) => {
    if (silent) setRefreshingGame(true);
    else setLoading(true);
    setErrorMsg('');

    try {
      const params = new URLSearchParams();
      if (dateStr) params.set('date', dateStr);
      if (gameId) params.set('gameId', String(gameId));
      const res = await fetch(`/api/nhl?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erreur serveur');
      setData(json);
      if (!gameId && json.games && json.games.length > 0) {
        setSelectedGameId(json.games[0].id);
      }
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

  const activeGame = useMemo(() => {
    if (!data?.games?.length) return null;
    return data.games.find((g) => g.id === selectedGameId) || data.games[0];
  }, [data, selectedGameId]);

  const activeGameIndex = useMemo(() => {
    if (!data?.games?.length || !activeGame) return 0;
    const idx = data.games.findIndex((g) => g.id === activeGame.id);
    return idx >= 0 ? idx : 0;
  }, [data?.games, activeGame]);

  const scrollBigCardToIndex = (idx) => {
    const container = bigCardsRef.current;
    if (!container || !container.children[idx]) return;
    isProgrammaticScroll.current = true;
    const target = container.children[idx];
    container.scrollTo({
      left: target.offsetLeft - container.offsetLeft,
      behavior: 'smooth',
    });
    setTimeout(() => {
      isProgrammaticScroll.current = false;
    }, 450);
  };

  useEffect(() => {
    if (!miniCarouselRef.current || !data?.games?.length || !activeGame) return;
    const idx = data.games.findIndex((g) => g.id === activeGame.id);
    if (idx >= 0 && miniCarouselRef.current.children[idx]) {
      miniCarouselRef.current.children[idx].scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeGame?.id, data?.games]);

  const handleSelectGame = (gameId, syncBigCard = true) => {
    if (gameId === selectedGameId) return;
    setSelectedGameId(gameId);
    setTeamFilter('ALL');
    if (syncBigCard && data?.games) {
      const idx = data.games.findIndex((g) => g.id === gameId);
      if (idx >= 0) scrollBigCardToIndex(idx);
    }
    fetchData(selectedDate, gameId, true);
  };

  const selectGameByOffset = (dir) => {
    if (!data?.games?.length || !activeGame) return;
    const idx = data.games.findIndex((g) => g.id === activeGame.id);
    const nextIdx = (idx + dir + data.games.length) % data.games.length;
    handleSelectGame(data.games[nextIdx].id, true);
  };

  const handleBigCardsScroll = () => {
    if (isProgrammaticScroll.current || !bigCardsRef.current || !data?.games?.length) return;
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);

    scrollTimerRef.current = setTimeout(() => {
      const container = bigCardsRef.current;
      if (!container) return;
      const center = container.scrollLeft + container.clientWidth / 2;
      let closestIdx = 0;
      let minDiff = Infinity;

      Array.from(container.children).forEach((child, idx) => {
        const childCenter = child.offsetLeft - container.offsetLeft + child.offsetWidth / 2;
        const diff = Math.abs(center - childCenter);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = idx;
        }
      });

      const targetGame = data.games[closestIdx];
      if (targetGame && targetGame.id !== activeGame?.id) {
        handleSelectGame(targetGame.id, false);
      }
    }, 100);
  };

  const formatParisTime = (utcStr) => {
    if (!utcStr) return 'À venir';
    try {
      return new Date(utcStr).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Paris',
      });
    } catch {
      return 'À venir';
    }
  };

  const getGameStatusLabel = (g) => {
    if (!g) return '';
    if (g.gameState === 'FINAL' || g.gameState === 'OFF') return 'Terminé';
    if (g.gameState === 'LIVE' || g.gameState === 'CRIT') return 'En direct';
    return formatParisTime(g.startTimeUTC);
  };

  const statLabels = {
    points: 'points',
    goals: 'buts',
    assists: 'passes',
    shots: 'tirs',
  };

  const finishedCount = useMemo(() => {
    if (!data?.games) return 0;
    return data.games.filter((g) => g.gameState === 'FINAL' || g.gameState === 'OFF').length;
  }, [data]);

  const filteredPlayers = useMemo(() => {
    if (!data?.players) return [];
    let list = [...data.players];

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.team.toLowerCase().includes(q)
      );
    } else if (mainTab === 'matchs' && activeGame) {
      list = list.filter((p) => p.gameId === activeGame.id);
      if (teamFilter !== 'ALL') {
        list = list.filter((p) => p.team === teamFilter);
      }
    } else if (mainTab === 'favs') {
      list = list.filter((p) => favorites.includes(p.id));
    }

    if (posFilter === 'F') {
      list = list.filter((p) => p.posCode !== 'D');
    } else if (posFilter === 'D') {
      list = list.filter((p) => p.posCode === 'D');
    }

    const getProb = (p) => {
      const st = p.stats?.[statType];
      if (!st) return 0;
      if (modelMode === 'season') return st.probsSeason?.[threshold] || 0;
      if (modelMode === 'form') return st.probsForm?.[threshold] || 0;
      return st.probs?.[threshold] || 0;
    };

    const getForm10Hits = (p) => {
      const arr = p.stats?.[statType]?.last10 || [];
      return arr.filter((v) => v >= threshold).length;
    };

    list.sort((a, b) => {
      if (mainTab === 'toi' || sortBy === 'toi') {
        return (b.toiSeconds || 0) - (a.toiSeconds || 0);
      }
      if (sortBy === 'form10') {
        return getForm10Hits(b) - getForm10Hits(a) || getProb(b) - getProb(a);
      }
      return getProb(b) - getProb(a);
    });

    return list;
  }, [
    data,
    searchQuery,
    mainTab,
    activeGame,
    teamFilter,
    favorites,
    posFilter,
    statType,
    modelMode,
    threshold,
    sortBy,
  ]);

  const getHighlightsForGame = (g) => {
    if (!g || !data?.players) return null;
    const gamePlayers = data.players.filter((p) => p.gameId === g.id);
    if (!gamePlayers.length) return null;

    const hasActual = gamePlayers.some((p) => p.gameActual !== null);
    if (hasActual) {
      const qualifiers = gamePlayers.filter(
        (p) => (p.gameActual?.[statType] || 0) >= threshold
      );
      const best = [...gamePlayers].sort(
        (a, b) => (b.gameActual?.[statType] || 0) - (a.gameActual?.[statType] || 0)
      )[0];
      const bestVal = best?.gameActual?.[statType] || 0;
      return {
        countText: `${qualifiers.length} joueurs à ${threshold}+ ${statLabels[statType]}`,
        bestText: bestVal > 0 ? `Meilleur total : ${best.name} (${bestVal})` : null,
      };
    } else {
      const likely = gamePlayers.filter((p) => {
        const st = p.stats?.[statType];
        const pr =
          modelMode === 'season'
            ? st?.probsSeason?.[threshold] || 0
            : modelMode === 'form'
            ? st?.probsForm?.[threshold] || 0
            : st?.probs?.[threshold] || 0;
        return pr >= 50;
      });
      const topProj = [...gamePlayers].sort(
        (a, b) => (b.stats?.[statType]?.proj || 0) - (a.stats?.[statType]?.proj || 0)
      )[0];
      return {
        countText: `${likely.length} joueurs à ≥50% (${threshold}+ ${statLabels[statType]})`,
        bestText: topProj
          ? `Meilleure proj. : ${topProj.name} (${topProj.stats?.[statType]?.proj})`
          : null,
      };
    }
  };

  const teamOverview = useMemo(() => {
    if (mainTab !== 'matchs' || !activeGame || !data?.players) return null;
    const targetTeamAbbrev =
      teamFilter !== 'ALL' ? teamFilter : activeGame.home.abbrev;
    const isHome = targetTeamAbbrev === activeGame.home.abbrev;
    const teamInfo = isHome ? activeGame.home : activeGame.away;
    const oppInfo = isHome ? activeGame.away : activeGame.home;

    const teamPlayers = data.players
      .filter((p) => p.team === targetTeamAbbrev)
      .sort((a, b) => (b.avgPpSec || 0) - (a.avgPpSec || 0));

    if (!teamPlayers.length) return null;

    const pp1 = teamPlayers.slice(0, 5);
    const pp2 = teamPlayers.slice(5, 10);

    const avgSec = (arr) => {
      if (!arr.length) return '0:00';
      const s = Math.round(arr.reduce((acc, x) => acc + (x.avgPpSec || 0), 0) / arr.length);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };

    return {
      teamInfo,
      oppInfo,
      isHome,
      pp1,
      pp2,
      pp1Avg: avgSec(pp1),
      pp2Avg: avgSec(pp2),
    };
  }, [mainTab, activeGame, teamFilter, data]);

  const formatOrdinalFr = (n) => (n === 1 ? '1er/32' : `${n}e/32`);

  const dayHeadingText = activeDateTab?.isToday
    ? 'Matchs du jour'
    : activeDateTab?.isPast
    ? `Résultats du ${activeDateTab.fullLabel}`
    : `Matchs du ${activeDateTab?.fullLabel || ''}`;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#080e1a',
        color: '#f1f5f9',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        paddingBottom: 40,
      }}
    >
      <Head>
        <title>Décisifs NHL — Matchs, Probabilités &amp; Power Play</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div style={{ maxWidth: 540, margin: '0 auto', padding: '12px 14px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: '#0f172a',
                border: '1px solid #1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="22" height="22" viewBox="0 0 32 32">
                <ellipse cx="16" cy="12" rx="11" ry="4.5" fill="#38bdf8" />
                <path d="M5 12 v8 c0 2.5 4.9 4.5 11 4.5 s11-2 11-4.5 v-8" fill="#0284c7" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.15 }}>
                Décisifs <span style={{ color: '#38bdf8' }}>NHL</span>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#4ade80',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  marginTop: 2,
                }}
              >
                <span>●</span>
                <span>Stats en direct</span>
              </div>
            </div>
          </div>

          <div style={{ position: 'relative', flex: 1, maxWidth: 205 }}>
            <span
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 13,
                color: '#64748b',
              }}
            >
              🔍
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Chercher un joueur..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                background: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: 11,
                padding: '8px 10px 8px 30px',
                color: '#f8fafc',
                fontSize: 12.5,
                outline: 'none',
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            overflowX: 'auto',
            paddingBottom: 6,
            marginBottom: 8,
            scrollbarWidth: 'none',
          }}
        >
          {[
            { id: 'matchs', label: 'Matchs' },
            { id: 'top', label: 'Top du jour' },
            { id: 'toi', label: 'Temps de jeu' },
            { id: 'favs', label: `Favoris (${favorites.length})` },
          ].map((tab) => {
            const active = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id)}
                style={{
                  padding: '8px 13px',
                  borderRadius: 10,
                  border: 'none',
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  background: active ? '#1e293b' : 'transparent',
                  color: active ? '#f8fafc' : '#94a3b8',
                  borderBottom: active ? '2px solid #38bdf8' : '2px solid transparent',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 6,
            background: '#0f172a',
            padding: 4,
            borderRadius: 12,
            border: '1px solid #1e293b',
            marginBottom: 10,
          }}
        >
          {[
            { id: 'shots', label: 'Tirs cadrés' },
            { id: 'points', label: 'Décisif' },
            { id: 'goals', label: 'Buteur' },
            { id: 'assists', label: 'Passeur' },
          ].map((s) => {
            const active = statType === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setStatType(s.id)}
                style={{
                  padding: '8px 4px',
                  borderRadius: 9,
                  border: 'none',
                  background: active
                    ? 'linear-gradient(135deg, #38bdf8, #0284c7)'
                    : 'transparent',
                  color: active ? '#04121d' : '#94a3b8',
                  fontWeight: 800,
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            gap: 7,
            overflowX: 'auto',
            paddingBottom: 6,
            marginBottom: 10,
            scrollbarWidth: 'none',
          }}
        >
          {dateTabs.map((dt) => {
            const isSel = dt.iso === activeDateStr;
            return (
              <button
                key={dt.iso}
                onClick={() => {
                  setSelectedDate(dt.isToday ? 'now' : dt.iso);
                  setSelectedGameId(null);
                  setTeamFilter('ALL');
                }}
                style={{
                  padding: '8px 13px',
                  borderRadius: 12,
                  border: isSel ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                  background: isSel ? '#111c33' : '#0f172a',
                  color: '#f8fafc',
                  cursor: 'pointer',
                  flexShrink: 0,
                  textAlign: 'center',
                  minWidth: 82,
                }}
              >
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 12.5,
                    color: dt.isToday ? '#38bdf8' : '#f8fafc',
                  }}
                >
                  {dt.topLabel}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    marginTop: 2,
                    color: dt.isToday ? '#f87171' : '#94a3b8',
                    fontWeight: dt.isToday ? 700 : 500,
                  }}
                >
                  {dt.subLabel}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ marginBottom: 10, paddingLeft: 2 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: '#f8fafc' }}>
            {dayHeadingText}
          </div>
          {data?.games && (
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              {data.games.length} matchs • {finishedCount} terminés • heure de Paris
            </div>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 6,
            background: '#0f172a',
            padding: 4,
            borderRadius: 12,
            border: '1px solid #1e293b',
            marginBottom: 8,
          }}
        >
          {[1, 2, 3, 4].map((num) => {
            const active = threshold === num;
            return (
              <button
                key={num}
                onClick={() => setThreshold(num)}
                style={{
                  padding: '8px 0',
                  borderRadius: 9,
                  border: 'none',
                  fontWeight: 800,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  background: active
                    ? 'linear-gradient(135deg, #38bdf8, #0284c7)'
                    : 'transparent',
                  color: active ? '#04121d' : '#94a3b8',
                }}
              >
                {num}+
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1.15fr 1.15fr',
            gap: 6,
            marginBottom: 12,
          }}
        >
          <select
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            style={{
              background: '#0f172a',
              color: '#f1f5f9',
              border: '1px solid #1e293b',
              borderRadius: 10,
              padding: '8px 8px',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <option value="ALL">Tous</option>
            <option value="F">Attaquants</option>
            <option value="D">Défenseurs</option>
          </select>

          <select
            value={modelMode}
            onChange={(e) => setModelMode(e.target.value)}
            style={{
              background: '#0f172a',
              color: '#f1f5f9',
              border: '1px solid #1e293b',
              borderRadius: 10,
              padding: '8px 8px',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <option value="combined">Mod. combiné</option>
            <option value="season">Mod. saison</option>
            <option value="form">Mod. forme</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              background: '#0f172a',
              color: '#f1f5f9',
              border: '1px solid #1e293b',
              borderRadius: 10,
              padding: '8px 8px',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <option value="prob">Tri : proba</option>
            <option value="form10">Tri : forme 10</option>
            <option value="toi">Tri : tps jeu</option>
          </select>
        </div>

        {mainTab === 'matchs' && !searchQuery && data?.games?.length > 0 && (
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <button
              onClick={() => selectGameByOffset(-1)}
              aria-label="Match précédent"
              style={{
                position: 'absolute',
                left: -4,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 5,
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'rgba(15,23,42,0.94)',
                border: '1px solid #334155',
                color: '#f8fafc',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ‹
            </button>

            <div
              ref={miniCarouselRef}
              style={{
                display: 'flex',
                gap: 8,
                overflowX: 'auto',
                padding: '2px 28px',
                scrollbarWidth: 'none',
              }}
            >
              {data.games.map((g) => {
                const isSel = activeGame?.id === g.id;
                const hasScore = g.home.score !== null && g.away.score !== null;
                return (
                  <button
                    key={g.id}
                    onClick={() => handleSelectGame(g.id, true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      borderRadius: 14,
                      border: isSel ? '1.5px solid #38bdf8' : '1px solid #1e293b',
                      background: isSel ? '#111c33' : '#0f172a',
                      color: '#f8fafc',
                      cursor: 'pointer',
                      flexShrink: 0,
                      textAlign: 'left',
                    }}
                  >
                    <TeamCrest abbrev={g.home.abbrev} size={30} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap' }}>
                        {hasScore
                          ? `${g.home.abbrev} ${g.home.score} – ${g.away.score} ${g.away.abbrev}`
                          : `${g.home.abbrev} vs ${g.away.abbrev}`}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>
                        {getGameStatusLabel(g)}
                      </div>
                    </div>
                    <TeamCrest abbrev={g.away.abbrev} size={30} />
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => selectGameByOffset(1)}
              aria-label="Match suivant"
              style={{
                position: 'absolute',
                right: -4,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 5,
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'rgba(15,23,42,0.94)',
                border: '1px solid #334155',
                color: '#f8fafc',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ›
            </button>
          </div>
        )}

        {mainTab === 'matchs' && !searchQuery && data?.games?.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div
              ref={bigCardsRef}
              onScroll={handleBigCardsScroll}
              style={{
                display: 'flex',
                gap: 12,
                overflowX: 'auto',
                scrollSnapType: 'x mandatory',
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-x pan-y',
                scrollbarWidth: 'none',
              }}
            >
              {data.games.map((g) => {
                const homeColor = TEAM_COLORS[g.home?.abbrev]?.primary || '#1e293b';
                const awayColor = TEAM_COLORS[g.away?.abbrev]?.primary || '#0f172a';
                const highlights = getHighlightsForGame(g);

                return (
                  <div
                    key={g.id}
                    style={{
                      flex: '0 0 100%',
                      width: '100%',
                      boxSizing: 'border-box',
                      scrollSnapAlign: 'center',
                      scrollSnapStop: 'always',
                      background: `linear-gradient(90deg, ${homeColor}44 0%, #0f172a 50%, ${awayColor}44 100%)`,
                      border: '1px solid #1e293b',
                      borderRadius: 18,
                      padding: 16,
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr auto 1fr',
                        alignItems: 'center',
                        gap: 8,
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <TeamCrest abbrev={g.home.abbrev} size={48} />
                        <div style={{ fontWeight: 800, fontSize: 14, marginTop: 8, lineHeight: 1.2 }}>
                          {g.home.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                          Domicile
                        </div>
                      </div>

                      <div>
                        <div style={{ fontWeight: 900, fontSize: 28, letterSpacing: '0.03em' }}>
                          {g.home.score !== null && g.away.score !== null
                            ? `${g.home.score} – ${g.away.score}`
                            : formatParisTime(g.startTimeUTC)}
                        </div>
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                          {getGameStatusLabel(g)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <TeamCrest abbrev={g.away.abbrev} size={48} />
                        <div style={{ fontWeight: 800, fontSize: 14, marginTop: 8, lineHeight: 1.2 }}>
                          {g.away.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                          Extérieur
                        </div>
                      </div>
                    </div>

                    {g.odds && (
                      <div
                        style={{
                          marginTop: 14,
                          paddingTop: 12,
                          borderTop: '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        <div
                          style={{
                            textAlign: 'center',
                            fontSize: 11.5,
                            color: '#94a3b8',
                            marginBottom: 8,
                          }}
                        >
                          Cotes 1N2 • 60 minutes • avant match
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                          <div
                            style={{
                              background: 'rgba(15,23,42,0.75)',
                              border: '1px solid rgba(255,255,255,0.08)',
                              borderRadius: 10,
                              padding: '8px 6px',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              {g.odds.home < g.odds.away ? '★ ' : ''}
                              {g.home.abbrev}
                            </div>
                            <div
                              style={{
                                fontWeight: 800,
                                fontSize: 15,
                                color: '#f8fafc',
                                marginTop: 2,
                              }}
                            >
                              {g.odds.home.toFixed(2)}
                            </div>
                          </div>

                          <div
                            style={{
                              background: 'rgba(15,23,42,0.75)',
                              border: '1px solid rgba(255,255,255,0.08)',
                              borderRadius: 10,
                              padding: '8px 6px',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>Nul</div>
                            <div
                              style={{
                                fontWeight: 800,
                                fontSize: 15,
                                color: '#f8fafc',
                                marginTop: 2,
                              }}
                            >
                              {g.odds.draw.toFixed(2)}
                            </div>
                          </div>

                          <div
                            style={{
                              background: 'rgba(15,23,42,0.75)',
                              border: '1px solid rgba(255,255,255,0.08)',
                              borderRadius: 10,
                              padding: '8px 6px',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              {g.odds.away < g.odds.home ? '★ ' : ''}
                              {g.away.abbrev}
                            </div>
                            <div
                              style={{
                                fontWeight: 800,
                                fontSize: 15,
                                color: '#f8fafc',
                                marginTop: 2,
                              }}
                            >
                              {g.odds.away.toFixed(2)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {g.home.sog !== null && g.away.sog !== null && (
                      <div style={{ marginTop: 14 }}>
                        <div
                          style={{
                            textAlign: 'center',
                            fontSize: 11.5,
                            color: '#94a3b8',
                            marginBottom: 6,
                          }}
                        >
                          Tirs cadrés du match
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontWeight: 800, fontSize: 14 }}>{g.home.sog}</span>
                          <div
                            style={{
                              flex: 1,
                              height: 6,
                              borderRadius: 999,
                              background: '#1e293b',
                              overflow: 'hidden',
                              display: 'flex',
                            }}
                          >
                            <div
                              style={{
                                width: `${
                                  (g.home.sog / Math.max(1, g.home.sog + g.away.sog)) * 100
                                }%`,
                                background: '#38bdf8',
                              }}
                            />
                            <div
                              style={{
                                flex: 1,
                                background: '#f59e0b',
                              }}
                            />
                          </div>
                          <span style={{ fontWeight: 800, fontSize: 14 }}>{g.away.sog}</span>
                        </div>
                      </div>
                    )}

                    {highlights && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 14 }}>
                        <div
                          style={{
                            width: 'fit-content',
                            background: 'rgba(15,23,42,0.8)',
                            border: '1px solid #1e293b',
                            borderRadius: 999,
                            padding: '5px 12px',
                            fontSize: 12,
                            fontWeight: 700,
                            color: '#e2e8f0',
                          }}
                        >
                          {highlights.countText}
                        </div>
                        {highlights.bestText && (
                          <div
                            style={{
                              width: 'fit-content',
                              background: 'rgba(15,23,42,0.8)',
                              border: '1px solid #1e293b',
                              borderRadius: 999,
                              padding: '5px 12px',
                              fontSize: 12,
                              color: '#cbd5e1',
                            }}
                          >
                            {highlights.bestText}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 8,
                        marginTop: 14,
                      }}
                    >
                      <button
                        onClick={() =>
                          setTeamFilter(teamFilter === g.home.abbrev ? 'ALL' : g.home.abbrev)
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          padding: '10px 12px',
                          borderRadius: 12,
                          border:
                            teamFilter === g.home.abbrev
                              ? '1.5px solid #38bdf8'
                              : '1px solid #334155',
                          background:
                            teamFilter === g.home.abbrev
                              ? 'rgba(56,189,248,0.16)'
                              : 'rgba(15,23,42,0.85)',
                          color: '#f8fafc',
                          fontWeight: 700,
                          fontSize: 13.5,
                          cursor: 'pointer',
                        }}
                      >
                        <TeamCrest abbrev={g.home.abbrev} size={24} />
                        <span>Domicile</span>
                      </button>

                      <button
                        onClick={() =>
                          setTeamFilter(teamFilter === g.away.abbrev ? 'ALL' : g.away.abbrev)
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          padding: '10px 12px',
                          borderRadius: 12,
                          border:
                            teamFilter === g.away.abbrev
                              ? '1.5px solid #38bdf8'
                              : '1px solid #334155',
                          background:
                            teamFilter === g.away.abbrev
                              ? 'rgba(56,189,248,0.16)'
                              : 'rgba(15,23,42,0.85)',
                          color: '#f8fafc',
                          fontWeight: 700,
                          fontSize: 13.5,
                          cursor: 'pointer',
                        }}
                      >
                        <TeamCrest abbrev={g.away.abbrev} size={24} />
                        <span>Extérieur</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {data.games.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  marginTop: 8,
                }}
              >
                {data.games.map((g, idx) => (
                  <button
                    key={g.id}
                    onClick={() => handleSelectGame(g.id, true)}
                    aria-label={`Match ${idx + 1}`}
                    style={{
                      width: idx === activeGameIndex ? 18 : 7,
                      height: 7,
                      borderRadius: 999,
                      border: 'none',
                      padding: 0,
                      background: idx === activeGameIndex ? '#38bdf8' : '#334155',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {!loading && !searchQuery && teamOverview && (
          <div
            style={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 16,
              padding: 14,
              marginBottom: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <TeamCrest abbrev={teamOverview.teamInfo.abbrev} size={38} />
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#f8fafc' }}>
                  {teamOverview.teamInfo.name}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {teamOverview.isHome ? 'Domicile' : 'Extérieur'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              <div
                style={{
                  display: 'inline-block',
                  width: 'fit-content',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  background: 'rgba(245,158,11,0.12)',
                  border: '1px solid rgba(245,158,11,0.35)',
                  color: '#fbbf24',
                }}
              >
                Compo probable • vérifiée à {data?.checkedAt || '04:36'}
              </div>

              <div
                style={{
                  display: 'inline-block',
                  width: 'fit-content',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  background: 'rgba(34,197,94,0.12)',
                  border: '1px solid rgba(34,197,94,0.35)',
                  color: '#4ade80',
                }}
              >
                vs {teamOverview.oppInfo.abbrev} : {teamOverview.oppInfo.gaPerGame} buts concédés/m •{' '}
                {formatOrdinalFr(teamOverview.oppInfo.gaRank)}
              </div>
            </div>

            <div style={{ borderTop: '1px solid #1e293b', paddingTop: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: '#f8fafc' }}>
                ⚡ Power play
              </div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 10 }}>
                unités probables (4 derniers matchs)
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '95px 1fr',
                  gap: 8,
                  alignItems: 'start',
                  marginBottom: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e2e8f0' }}>
                    1re unité
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    ≈ {teamOverview.pp1Avg} / match
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {teamOverview.pp1.map((pl) => (
                    <span
                      key={pl.id}
                      style={{
                        background: '#162032',
                        border: '1px solid #26354d',
                        borderRadius: 999,
                        padding: '4px 10px',
                        fontSize: 12,
                        color: '#e2e8f0',
                      }}
                    >
                      <strong style={{ color: '#38bdf8' }}>{pl.number}</strong>{' '}
                      {pl.lastName || pl.name}{' '}
                      <span style={{ color: '#64748b', fontSize: 11 }}>
                        {pl.avgPpFormatted}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {teamOverview.pp2.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '95px 1fr',
                    gap: 8,
                    alignItems: 'start',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e2e8f0' }}>
                      2e unité
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      ≈ {teamOverview.pp2Avg} / match
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {teamOverview.pp2.map((pl) => (
                      <span
                        key={pl.id}
                        style={{
                          background: '#162032',
                          border: '1px solid #26354d',
                          borderRadius: 999,
                          padding: '4px 10px',
                          fontSize: 12,
                          color: '#e2e8f0',
                        }}
                      >
                        <strong style={{ color: '#38bdf8' }}>{pl.number}</strong>{' '}
                        {pl.lastName || pl.name}{' '}
                        <span style={{ color: '#64748b', fontSize: 11 }}>
                          {pl.avgPpFormatted}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {(loading || refreshingGame) && (
          <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 13.5 }}>
            Chargement des joueurs du match...
          </div>
        )}

        {!loading && errorMsg && (
          <div
            style={{
              background: 'rgba(239,68,68,0.12)',
              border: '1px solid rgba(239,68,68,0.35)',
              color: '#fca5a5',
              padding: 14,
              borderRadius: 12,
              fontSize: 13,
              marginBottom: 12,
            }}
          >
            {errorMsg}
          </div>
        )}

        {!loading &&
          !refreshingGame &&
          filteredPlayers.map((p) => {
            const st = p.stats?.[statType] || {};
            const prob =
              modelMode === 'season'
                ? st.probsSeason?.[threshold] || 0
                : modelMode === 'form'
                ? st.probsForm?.[threshold] || 0
                : st.probs?.[threshold] || 0;

            const projVal =
              modelMode === 'season'
                ? st.projSeason
                : modelMode === 'form'
                ? st.projForm
                : st.proj;

            const last10 = st.last10 || [];
            const last5 = last10.slice(-5);
            const hits5 = last5.filter((v) => v >= threshold).length;
            const hits10 = last10.filter((v) => v >= threshold).length;
            const isFav = favorites.includes(p.id);
            const isToiDown = (p.toiDiffSec || 0) < 0;

            return (
              <div
                key={p.id}
                style={{
                  background: '#0f172a',
                  border: '1px solid #1e293b',
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <JerseyBadge number={p.number} team={p.team} prob={prob} />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: 15.5,
                        color: '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span>{p.name}</span>
                      <span style={{ color: '#64748b', fontSize: 14 }}>›</span>
                    </div>

                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                      {p.position} • #{p.number} • proj. {projVal} {statLabels[statType]} •{' '}
                      {p.toiFormatted} de jeu
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 6,
                        marginTop: 7,
                      }}
                    >
                      {p.ppUnit && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 800,
                            background: 'rgba(234,179,8,0.14)',
                            border: '1px solid rgba(234,179,8,0.4)',
                            color: '#facc15',
                          }}
                        >
                          ⚡ {p.ppUnit}
                        </span>
                      )}

                      {(st.streak || 0) >= 2 && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: 'rgba(249,115,22,0.14)',
                            border: '1px solid rgba(249,115,22,0.35)',
                            color: '#fb923c',
                          }}
                        >
                          🔥 {st.streak} de suite
                        </span>
                      )}

                      {p.toiDiff && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: isToiDown
                              ? 'rgba(245,158,11,0.12)'
                              : 'rgba(34,197,94,0.12)',
                            border: isToiDown
                              ? '1px solid rgba(245,158,11,0.35)'
                              : '1px solid rgba(34,197,94,0.35)',
                            color: isToiDown ? '#fbbf24' : '#4ade80',
                          }}
                        >
                          {isToiDown ? '↓' : '↑'} temps de jeu {p.toiDiff}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => toggleFavorite(p.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      fontSize: 20,
                      color: isFav ? '#facc15' : '#64748b',
                      cursor: 'pointer',
                      padding: 4,
                    }}
                    title="Ajouter aux favoris"
                  >
                    {isFav ? '★' : '☆'}
                  </button>

                  <ProbCircle prob={prob} />
                

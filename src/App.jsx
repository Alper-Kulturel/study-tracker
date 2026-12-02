import React, { useEffect, useMemo, useRef, useState } from 'react';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const addDays = (d, n) => {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
};

const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  const today = new Date(`${todayKey()}T00:00:00`);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const uid = () => Math.random().toString(36).slice(2, 10);

const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota/privacy errors */
  }
};

const PROJECTS = [
  { id: 'study', name: 'Study', color: '#db4c3f' },
  { id: 'reading', name: 'Reading', color: '#2f80ed' },
  { id: 'exams', name: 'Exams', color: '#9b51e0' },
  { id: 'personal', name: 'Personal', color: '#27ae60' }
];

const seedTasks = [
  {
    id: uid(), title: 'Review calculus notes — chapter 4', project: 'study', due: todayKey(),
    priority: 1, est: 2, notes: '', completed: false, sessions: 0, createdAt: Date.now()
  },
  {
    id: uid(), title: 'Read 20 pages of "Deep Work"', project: 'reading', due: todayKey(),
    priority: 2, est: 1, notes: '', completed: false, sessions: 0, createdAt: Date.now() + 1
  },
  {
    id: uid(), title: 'Practice 15 SQL interview questions', project: 'exams', due: dateKey(addDays(new Date(), 1)),
    priority: 1, est: 3, notes: '', completed: false, sessions: 0, createdAt: Date.now() + 2
  }
];

const seedLog = {
  [dateKey(addDays(new Date(), -2))]: 75,
  [dateKey(addDays(new Date(), -1))]: 110,
  [todayKey()]: 50
};

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */
const Icon = ({ name, size = 18, stroke = 1.8 }) => {
  const paths = {
    inbox: <><path d="M4 4h16v16H4z" opacity="0" /><path d="M3.5 6.5 12 12l8.5-5.5" /><path d="M4 5h16v14H4z" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></>,
    check: <path d="m5 12 4.5 4.5L19 7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />,
    pause: <><rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" /><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" /></>,
    reset: <><path d="M4 4v6h6" /><path d="M4.5 10a8 8 0 1 1 2 7" /></>,
    timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></>,
    flag: <path d="M5 21V4m0 0h11l-2 4 2 4H5" />,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
    fire: <path d="M12 2s4 4.5 4 8a4 4 0 0 1-8 0c0-2 1-3 1-3s-3 2-3 6a6 6 0 0 0 12 0c0-5-6-11-6-11z" />,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    chevron: <path d="m9 6 6 6-6 6" />,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V22a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H2a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 3.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H8a1.7 1.7 0 0 0 1-1.5V2a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V8a1.7 1.7 0 0 0 1.5 1H22a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
    note: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></>
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] || null}
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */
const DEFAULT_SETTINGS = { focus: 25, short: 5, long: 15, rounds: 4, autoStart: false };
const API = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [log, setLog] = useState({});
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [view, setView] = useState({ type: 'inbox', project: null });
  const [query, setQuery] = useState('');
  const [composer, setComposer] = useState('');
  const [composerProject, setComposerProject] = useState('study');
  const [editing, setEditing] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem('focus.token') || '');
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [mode, setMode] = useState('focus');
  const [remaining, setRemaining] = useState(settings.focus * 60);
  const [running, setRunning] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState(null);
  const [round, setRound] = useState(0);
  const tickRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setAuthReady(true);
      setLoaded(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const meRes = await fetch(`${API}/api/auth/me`, { headers });
        if (!meRes.ok) throw new Error('session');
        const me = await meRes.json();
        const stateRes = await fetch(`${API}/api/state`, { headers });
        if (!stateRes.ok) throw new Error('state');
        const data = await stateRes.json();
        if (cancelled) return;
        const remote = data.state || {};
        setAuthUser(me.user);
        setTasks(Array.isArray(remote.tasks) ? remote.tasks : []);
        setLog(remote.log && typeof remote.log === 'object' ? remote.log : {});
        setSettings({ ...DEFAULT_SETTINGS, ...(remote.settings || {}) });
        setLoaded(true);
      } catch {
        if (!cancelled) {
          localStorage.removeItem('focus.token');
          setToken('');
          setAuthUser(null);
        }
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  useEffect(() => {
    if (!loaded || !token) return undefined;
    const timer = window.setTimeout(() => {
      fetch(`${API}/api/state`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ state: { tasks, log, settings } })
      }).catch(() => {});
    }, 700);
    return () => window.clearTimeout(timer);
  }, [tasks, log, settings, loaded, token]);

  const logout = () => {
    localStorage.removeItem('focus.token');
    setToken('');
    setAuthUser(null);
    setTasks([]);
    setLog({});
    setSettings(DEFAULT_SETTINGS);
    setLoaded(false);
  };

  useEffect(() => {
    setRemaining((settings[mode] || 25) * 60);
  }, [mode, settings]);

  const showToast = (text) => {
    setToast(text);
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(''), 2800);
  };

  const beep = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioRef.current = audioRef.current || new Ctx();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.52);
    } catch {
      /* audio unavailable */
    }
  };

  const completeFocus = () => {
    const minutes = settings.focus;
    const key = todayKey();
    setLog((prev) => ({ ...prev, [key]: (prev[key] || 0) + minutes }));
    if (focusTaskId) {
      setTasks((prev) => prev.map((t) => (t.id === focusTaskId ? { ...t, sessions: (t.sessions || 0) + 1 } : t)));
    }
    const nextRound = round + 1;
    setRound(nextRound);
    const cycle = settings.rounds || 4;
    const nextMode = nextRound % cycle === 0 ? 'long' : 'short';
    setMode(nextMode);
    setRemaining((settings[nextMode] || 5) * 60);
    beep();
    showToast(`Focus session complete — ${minutes} min logged`);
  };

  useEffect(() => {
    if (!running) return undefined;
    tickRef.current = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(tickRef.current);
          if (mode === 'focus') {
            completeFocus();
            if (!settings.autoStart) setRunning(false);
          } else {
            beep();
            setMode('focus');
            setRemaining(settings.focus * 60);
            setRunning(false);
            showToast('Break over — ready for the next focus session');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(tickRef.current);
  }, [running, mode, settings, round, focusTaskId]);

  const toggleTimer = () => setRunning((v) => !v);
  const resetTimer = () => {
    setRunning(false);
    setRemaining((settings[mode] || 25) * 60);
  };
  const skipTimer = () => {
    setRunning(false);
    setMode((m) => (m === 'focus' ? 'short' : 'focus'));
  };

  /* -------------------- task operations -------------------- */
  const addTask = (e) => {
    e.preventDefault();
    const title = composer.trim();
    if (!title) return;
    const project = view.type === 'project' ? view.project : composerProject;
    const due = view.type === 'today' ? todayKey() : view.type === 'upcoming' ? dateKey(addDays(new Date(), 1)) : '';
    const task = { id: uid(), title, project, due, priority: 4, est: 1, notes: '', completed: false, sessions: 0, createdAt: Date.now() };
    setTasks((prev) => [task, ...prev]);
    setComposer('');
    showToast('Task added');
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? Date.now() : null } : t))
    );
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (focusTaskId === id) setFocusTaskId(null);
    setEditing(null);
  };

  const saveTask = (task) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
    setEditing(null);
    showToast('Task updated');
  };

  const startFocus = (task) => {
    setFocusTaskId(task.id);
    setMode('focus');
    setRemaining(settings.focus * 60);
    setRunning(true);
    showToast(`Focusing on: ${task.title}`);
  };

  /* -------------------- derived -------------------- */
  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = tasks.filter((t) => (view.type === 'completed' ? t.completed : !t.completed));
    if (view.type === 'today') {
      const key = todayKey();
      list = list.filter((t) => !t.due || t.due <= key);
    }
    if (view.type === 'upcoming') list = list.filter((t) => t.due && t.due > todayKey());
    if (view.type === 'project') list = list.filter((t) => t.project === view.project);
    if (q) list = list.filter((t) => t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q));
    return [...list].sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.due && b.due) return a.due.localeCompare(b.due);
      return b.createdAt - a.createdAt;
    });
  }, [tasks, view, query]);

  const incomplete = tasks.filter((t) => !t.completed);
  const counts = {
    inbox: incomplete.length,
    today: incomplete.filter((t) => !t.due || t.due <= todayKey()).length,
    upcoming: incomplete.filter((t) => t.due && t.due > todayKey()).length,
    completed: tasks.filter((t) => t.completed).length
  };

  const todayMinutes = log[todayKey()] || 0;
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(new Date(), i - 6);
      const key = dateKey(d);
      return { key, label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2), minutes: log[key] || 0 };
    });
  }, [log]);
  const weekMinutes = weekDays.reduce((sum, d) => sum + d.minutes, 0);
  const maxMinutes = Math.max(60, ...weekDays.map((d) => d.minutes));

  const streak = useMemo(() => {
    let count = 0;
    let cursor = new Date();
    if (!log[dateKey(cursor)]) cursor = addDays(cursor, -1);
    while (log[dateKey(cursor)]) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  }, [log]);

  const totalSessions = tasks.reduce((sum, t) => sum + (t.sessions || 0), 0);
  const focusedTask = tasks.find((t) => t.id === focusTaskId && !t.completed) || null;
  const viewTitle = view.type === 'inbox' ? 'Inbox'
    : view.type === 'today' ? 'Today'
      : view.type === 'upcoming' ? 'Upcoming'
        : view.type === 'completed' ? 'Completed'
          : (PROJECTS.find((p) => p.id === view.project)?.name || 'Project');

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const progress = 1 - remaining / ((settings[mode] || 25) * 60);
  const ring = 2 * Math.PI * 62;

  const projectName = (id) => PROJECTS.find((p) => p.id === id)?.name || 'Inbox';
  const projectColor = (id) => PROJECTS.find((p) => p.id === id)?.color || '#999';

  const go = (next) => {
    setView(next);
    setSidebarOpen(false);
  };

  if (!authReady) {
    return <div className="auth-loading"><span className="auth-spinner" />Loading your workspace…</div>;
  }

  if (!token || !authUser) {
    return (
      <AuthScreen
        onAuthed={(nextToken, user) => {
          localStorage.setItem('focus.token', nextToken);
          setAuthReady(false);
          setAuthUser(user);
          setToken(nextToken);
        }}
      />
    );
  }

  return (
    <div className="app">
      <button type="button" className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
        <Icon name="menu" />
      </button>

      {sidebarOpen && <div className="scrim" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark"><Icon name="timer" size={20} /></span>
          <span>focus<span className="brand-dot">.</span></span>
        </div>

        <div className="search">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
          />
        </div>

        <nav className="nav">
          <button className={view.type === 'inbox' ? 'active' : ''} onClick={() => go({ type: 'inbox' })}>
            <span className="nav-icon"><Icon name="inbox" /></span> Inbox <em>{counts.inbox}</em>
          </button>
          <button className={view.type === 'today' ? 'active' : ''} onClick={() => go({ type: 'today' })}>
            <span className="nav-icon"><Icon name="sun" /></span> Today <em>{counts.today}</em>
          </button>
          <button className={view.type === 'upcoming' ? 'active' : ''} onClick={() => go({ type: 'upcoming' })}>
            <span className="nav-icon"><Icon name="calendar" /></span> Upcoming <em>{counts.upcoming}</em>
          </button>
          <button className={view.type === 'completed' ? 'active' : ''} onClick={() => go({ type: 'completed' })}>
            <span className="nav-icon"><Icon name="check" /></span> Completed <em>{counts.completed}</em>
          </button>
        </nav>

        <div className="section-label">Projects</div>
        <nav className="nav projects">
          {PROJECTS.map((p) => (
            <button
              key={p.id}
              className={view.type === 'project' && view.project === p.id ? 'active' : ''}
              onClick={() => go({ type: 'project', project: p.id })}
            >
              <span className="project-dot" style={{ background: p.color }} />
              {p.name}
              <em>{incomplete.filter((t) => t.project === p.id).length}</em>
            </button>
          ))}
        </nav>

        <div className="sidebar-card">
          <div className="streak-row">
            <span className="flame"><Icon name="fire" size={17} /></span>
            <strong>{streak} day streak</strong>
          </div>
          <p>{weekMinutes >= 60 ? `${(weekMinutes / 60).toFixed(1)} h studied this week` : `${weekMinutes} min studied this week`}</p>
          <div className="streak-bars">
            {weekDays.map((d) => (
              <div key={d.key} className={`streak-bar ${d.minutes > 0 ? 'filled' : ''}`} style={{ height: `${8 + (d.minutes / maxMinutes) * 30}px` }} title={`${d.label}: ${d.minutes} min`} />
            ))}
          </div>
        </div>

        <div className="account-card">
          <div>
            <span className="account-label">Signed in</span>
            <strong>{authUser.email}</strong>
          </div>
          <button type="button" onClick={logout}>Sign out</button>
        </div>
        <p className="sidebar-foot">Your tasks and study hours sync to your account.</p>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{viewTitle}</h1>
            <p className="subline">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              <span className="dot">·</span>
              {visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'}
            </p>
          </div>
          <div className="top-actions">
            <div className="today-pill"><Icon name="chart" size={15} /> <strong>{todayMinutes}</strong> min today</div>
          </div>
        </header>

        <section className="composer-card">
          <form onSubmit={addTask} className="composer">
            <Icon name="plus" size={17} />
            <input
              value={composer}
              onChange={(e) => setComposer(e.target.value)}
              placeholder={view.type === 'project' ? `Add a task to ${viewTitle}` : 'Add a task — press Enter'}
              aria-label="New task"
            />
            {view.type !== 'project' && (
              <select value={composerProject} onChange={(e) => setComposerProject(e.target.value)} aria-label="Project">
                {PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
            <button type="submit" disabled={!composer.trim()}>Add</button>
          </form>
        </section>

        <section className="task-list" aria-label="Tasks">
          {visibleTasks.length === 0 && (
            <div className="empty">
              <div className="empty-ring"><Icon name="check" size={26} /></div>
              <h3>{view.type === 'completed' ? 'Nothing completed yet' : 'You are all caught up'}</h3>
              <p>{view.type === 'completed' ? 'Finished tasks will collect here.' : 'Add a task or start a focus session to begin.'}</p>
            </div>
          )}

          {visibleTasks.map((task) => (
            <article key={task.id} className={`task ${task.completed ? 'done' : ''}`}>
              <button
                type="button"
                className="check"
                onClick={() => toggleTask(task.id)}
                aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
              >
                {task.completed && <Icon name="check" size={13} stroke={2.6} />}
              </button>
              <div className="task-body" onClick={() => setEditing({ ...task })} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') setEditing({ ...task }); }}>
                <div className="task-title">{task.title}</div>
                <div className="task-meta">
                  <span className="chip project-chip"><i style={{ background: projectColor(task.project) }} />{projectName(task.project)}</span>
                  {task.due && <span className={`chip ${task.due < todayKey() && !task.completed ? 'overdue' : ''}`}><Icon name="calendar" size={12} />{fmtDate(task.due)}</span>}
                  {task.est > 0 && <span className="chip"><Icon name="timer" size={12} />{task.est} {task.est === 1 ? 'session' : 'sessions'}</span>}
                  {task.sessions > 0 && <span className="chip sessions">{task.sessions} logged</span>}
                  {task.priority < 4 && <span className={`chip priority p${task.priority}`}><Icon name="flag" size={11} />P{task.priority}</span>}
                </div>
              </div>
              <div className="task-actions">
                {!task.completed && (
                  <button type="button" className="icon-btn focus-btn" onClick={() => startFocus(task)} title="Start focus session" aria-label="Start focus session">
                    <Icon name="play" size={13} />
                  </button>
                )}
                <button type="button" className="icon-btn" onClick={() => setEditing({ ...task })} title="Edit task" aria-label="Edit task">
                  <Icon name="edit" size={14} />
                </button>
              </div>
            </article>
          ))}
        </section>
      </main>

      <aside className="panel">
        <section className="timer-card">
          <div className="mode-tabs" role="tablist">
            {[['focus', 'Focus'], ['short', 'Short break'], ['long', 'Long break']].map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={mode === key}
                className={mode === key ? 'active' : ''}
                onClick={() => { setMode(key); setRunning(false); }}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="settings-btn" onClick={() => setShowSettings(true)} aria-label="Timer settings">
            <Icon name="settings" size={15} /> Timer settings
          </button>

          <div className="ring-wrap">
            <svg viewBox="0 0 144 144" className="ring">
              <circle cx="72" cy="72" r="62" className="ring-bg" />
              <circle
                cx="72" cy="72" r="62"
                className={`ring-fg ${mode !== 'focus' ? 'break' : ''}`}
                strokeDasharray={ring}
                strokeDashoffset={ring * (1 - progress)}
              />
            </svg>
            <div className="ring-time">
              <span>{mm}:{ss}</span>
              <small>{mode === 'focus' ? (focusedTask ? 'focusing' : 'ready to focus') : 'break time'}</small>
            </div>
          </div>

          <div className="focus-target">
            <span className="label">FOCUSING ON</span>
            {focusedTask ? (
              <div className="focus-target-row">
                <span>{focusedTask.title}</span>
                <button type="button" onClick={() => setFocusTaskId(null)} aria-label="Clear focus task"><Icon name="close" size={13} /></button>
              </div>
            ) : (
              <select value={focusTaskId || ''} onChange={(e) => setFocusTaskId(e.target.value || null)}>
                <option value="">Choose a task (optional)</option>
                {incomplete.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            )}
          </div>

          <div className="timer-actions">
            <button type="button" className="timer-main" onClick={toggleTimer}>
              <Icon name={running ? 'pause' : 'play'} size={15} /> {running ? 'Pause' : 'Start'}
            </button>
            <button type="button" className="timer-ghost" onClick={resetTimer} aria-label="Reset timer"><Icon name="reset" size={16} /></button>
            <button type="button" className="timer-ghost" onClick={skipTimer} aria-label="Skip session"><Icon name="chevron" size={16} /></button>
          </div>

          <div className="rounds" aria-label="Sessions until long break">
            {Array.from({ length: settings.rounds || 4 }, (_, i) => (
              <span key={i} className={i < round % (settings.rounds || 4) ? 'filled' : ''} />
            ))}
            <small>{(settings.rounds || 4) - (round % (settings.rounds || 4))} to long break</small>
          </div>
        </section>

        <section className="stats-card">
          <div className="stats-head">
            <h2>Study hours</h2>
            <span>{totalSessions} sessions</span>
          </div>
          <div className="stat-grid">
            <div><strong>{Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m</strong><span>Today</span></div>
            <div><strong>{Math.floor(weekMinutes / 60)}h {weekMinutes % 60}m</strong><span>This week</span></div>
            <div><strong>{streak}</strong><span>Day streak</span></div>
          </div>
          <div className="week-chart" aria-label="Study minutes over the last seven days">
            {weekDays.map((d) => (
              <div key={d.key} className="bar-col" title={`${d.label}: ${d.minutes} min`}>
                <div className="bar-track">
                  <div className={`bar ${d.key === todayKey() ? 'today' : ''}`} style={{ height: `${Math.max(d.minutes ? 6 : 0, (d.minutes / maxMinutes) * 100)}%` }} />
                </div>
                <span>{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="tip-card">
          <Icon name="note" size={16} />
          <p>Finish a focus session and the minutes are added to today’s study hours automatically.</p>
        </section>
      </aside>

      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} onSave={saveTask} onDelete={deleteTask} />}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettings(false)}
          onSave={(next) => {
            setSettings({ ...DEFAULT_SETTINGS, ...next });
            setShowSettings(false);
            showToast('Timer settings saved');
          }}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Task modal                                                          */
/* ------------------------------------------------------------------ */
function TaskModal({ task, onClose, onSave, onDelete }) {
  const [draft, setDraft] = useState(task);
  const update = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Edit task">
        <div className="modal-head">
          <span className="modal-kicker">Task details</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <input
          className="modal-title"
          value={draft.title}
          onChange={(e) => update('title', e.target.value)}
          aria-label="Task title"
          autoFocus
        />
        <textarea
          className="modal-notes"
          value={draft.notes}
          onChange={(e) => update('notes', e.target.value)}
          placeholder="Notes, links, page numbers…"
          rows={3}
          aria-label="Task notes"
        />
        <div className="modal-grid">
          <label>
            Project
            <select value={draft.project} onChange={(e) => update('project', e.target.value)}>
              {PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>
            Due date
            <input type="date" value={draft.due || ''} onChange={(e) => update('due', e.target.value)} />
          </label>
          <label>
            Priority
            <select value={draft.priority} onChange={(e) => update('priority', Number(e.target.value))}>
              <option value={1}>P1 — urgent</option>
              <option value={2}>P2 — high</option>
              <option value={3}>P3 — medium</option>
              <option value={4}>P4 — normal</option>
            </select>
          </label>
          <label>
            Planned sessions
            <input type="number" min="0" max="20" value={draft.est} onChange={(e) => update('est', Number(e.target.value))} />
          </label>
        </div>
        <div className="modal-foot">
          <button type="button" className="danger-link" onClick={() => onDelete(draft.id)}>
            <Icon name="trash" size={14} /> Delete
          </button>
          <div>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="btn-primary" onClick={() => onSave({ ...draft, title: draft.title.trim() || 'Untitled task' })}>Save task</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Auth screen                                                         */
/* ------------------------------------------------------------------ */
function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'signup' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/auth/${mode === 'signup' ? 'signup' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not sign in.');
      onAuthed(data.token, data.user);
    } catch (err) {
      setError(err.message || 'Could not connect to the server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark"><Icon name="timer" size={20} /></span>
          <span>focus<span className="brand-dot">.</span></span>
        </div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your study account'}</h1>
        <p className="auth-lead">
          {mode === 'login'
            ? 'Sign in to sync your tasks, Pomodoro sessions and study hours.'
            : 'One account keeps your tasks and study hours private and synced.'}
        </p>

        <div className="auth-tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
          <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError(''); }}>Create account</button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} placeholder="At least 8 characters" />
          </label>
          {mode === 'signup' && (
            <label>
              Confirm password
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required minLength={8} placeholder="Repeat your password" />
            </label>
          )}
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button type="submit" className="auth-submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <p className="auth-note">Passwords are hashed. Your tasks and hours are only visible to your account.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Timer settings                                                      */
/* ------------------------------------------------------------------ */
function SettingsModal({ settings, onClose, onSave }) {
  const [draft, setDraft] = useState({
    focus: settings.focus || 25,
    short: settings.short || 5,
    long: settings.long || 15,
    rounds: settings.rounds || 4,
    autoStart: Boolean(settings.autoStart)
  });
  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Timer settings">
        <div className="modal-head">
          <span className="modal-kicker">Pomodoro settings</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <h2 className="settings-title">Choose your focus rhythm</h2>
        <div className="modal-grid settings-grid">
          <label>
            Focus length (minutes)
            <input type="number" min="1" max="90" value={draft.focus} onChange={(e) => set('focus', Math.min(90, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label>
            Short break (minutes)
            <input type="number" min="1" max="30" value={draft.short} onChange={(e) => set('short', Math.min(30, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label>
            Long break (minutes)
            <input type="number" min="1" max="60" value={draft.long} onChange={(e) => set('long', Math.min(60, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label>
            Focus sessions before a long break
            <input type="number" min="2" max="8" value={draft.rounds} onChange={(e) => set('rounds', Math.min(8, Math.max(2, Number(e.target.value) || 4)))} />
          </label>
        </div>
        <label className="settings-toggle">
          <input type="checkbox" checked={draft.autoStart} onChange={(e) => set('autoStart', e.target.checked)} />
          <span>Automatically start the next focus session after a break</span>
        </label>
        <p className="settings-hint">These settings are saved to your account and apply to every device you sign in on.</p>
        <div className="modal-foot">
          <span />
          <div>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="btn-primary" onClick={() => onSave(draft)}>Save settings</button>
          </div>
        </div>
      </div>
    </div>
  );
}

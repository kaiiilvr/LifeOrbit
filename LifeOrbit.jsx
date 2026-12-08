import React, { useState, useEffect, useRef, useCallback } from "react";

/* ---------- design tokens ---------- */
const TOKENS = `
  :root, .lo-light {
    --bg: #F1EEF7;
    --bg-elev: #FFFFFF;
    --ink: #211F2E;
    --ink-soft: #6A6578;
    --line: #E1DCEE;
    --accent: #E8A33D;
    --accent-ink: #4A3111;
    --teal: #3F958C;
    --rose: #C97B84;
    --shadow: 0 1px 2px rgba(33,31,46,0.06), 0 8px 24px -12px rgba(33,31,46,0.18);
  }
  .lo-dark {
    --bg: #17151F;
    --bg-elev: #211F2E;
    --ink: #F1EEF7;
    --ink-soft: #A39EB5;
    --line: #34314A;
    --accent: #F0B15B;
    --accent-ink: #1C1305;
    --teal: #5FB3AA;
    --rose: #DB98A1;
    --shadow: 0 1px 2px rgba(0,0,0,0.3), 0 8px 24px -12px rgba(0,0,0,0.5);
  }
  .lo-root { font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--ink); transition: background .25s, color .25s; }
  .lo-display { font-family: Georgia, 'Iowan Old Style', 'Palatino Linotype', serif; letter-spacing: -0.01em; }
  .lo-mono { font-family: 'SFMono-Regular', Menlo, Consolas, monospace; }
  .lo-card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 18px; box-shadow: var(--shadow); }
  .lo-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
  .lo-scroll::-webkit-scrollbar-thumb { background: var(--line); border-radius: 4px; }
  .lo-tab-btn { transition: color .15s, background .15s; }
  .lo-fade-in { animation: loFadeIn .35s ease both; }
  @keyframes loFadeIn { from { opacity:0; transform: translateY(6px);} to {opacity:1; transform:none;} }
  .lo-pulse { animation: loPulse 2s ease-in-out infinite; }
  @keyframes loPulse { 0%,100%{opacity:1} 50%{opacity:.45} }
  input, textarea, select { background: var(--bg); color: var(--ink); border: 1px solid var(--line); }
  input::placeholder, textarea::placeholder { color: var(--ink-soft); }
  .lo-btn-accent { background: var(--accent); color: var(--accent-ink); }
  .lo-ring-track { stroke: var(--line); }
`;

/* ---------- helpers ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const todayISO = () => new Date().toISOString().slice(0, 10);
const addDays = (iso, n) => {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const fmtDate = (iso) => {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
};
const fmtDay = (iso) => new Date(iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });
const isToday = (iso) => iso === todayISO();

const STORAGE_KEY = "lifeorbit-state-v1";

function seedState() {
  const t0 = todayISO();
  const t1 = addDays(t0, 1);
  const t2 = addDays(t0, 2);
  return {
    profile: {
      name: "there",
      wakeTime: "06:30",
      sleepTime: "22:30",
      stepGoal: 8000,
      dietGoal: "Eat healthier",
      fitnessLevel: "Intermediate",
      studySubjects: ["Math", "Biology"],
      darkMode: false,
    },
    tasks: [
      { id: uid(), title: "Team standup", date: t0, time: "09:00", type: "task", done: false },
      { id: uid(), title: "Gym — leg day", date: t0, time: "18:00", type: "workout", done: false },
      { id: uid(), title: "Study — Calculus review", date: t0, time: "20:00", type: "study", done: false },
      { id: uid(), title: "Grocery run", date: t1, time: "11:00", type: "task", done: false },
    ],
    meals: [
      { id: uid(), date: t0, mealType: "Breakfast", name: "Oats + banana + peanut butter", calories: 420 },
      { id: uid(), date: t0, mealType: "Lunch", name: "Grilled chicken rice bowl", calories: 650 },
      { id: uid(), date: t0, mealType: "Dinner", name: "Salmon, greens, sweet potato", calories: 580 },
    ],
    workouts: [
      { id: uid(), date: t0, name: "Leg Day", done: false, exercises: [
        { name: "Squats", sets: 4, reps: 10 },
        { name: "Lunges", sets: 3, reps: 12 },
        { name: "Calf raises", sets: 3, reps: 15 },
      ]},
      { id: uid(), date: t2, name: "Rest Day", done: false, exercises: [] },
    ],
    steps: { [t0]: 3120, [addDays(t0, -1)]: 8340, [addDays(t0, -2)]: 6100 },
    hydration: { [t0]: 3 },
    study: [
      { id: uid(), subject: "Math", topic: "Calculus review", date: t0, time: "20:00", duration: 45, done: false },
      { id: uid(), subject: "Biology", topic: "Cell structures", date: t1, time: "17:00", duration: 30, done: false },
    ],
    habits: [
      { id: uid(), name: "Drink water", streak: 4, done: false },
      { id: uid(), name: "Read 10 pages", streak: 2, done: false },
      { id: uid(), name: "Stretch", streak: 6, done: false },
      { id: uid(), name: "Sleep by 22:30", streak: 1, done: false },
    ],
    messages: [
      { id: uid(), role: "assistant", text: "Hi! Tell me what's going on and I'll update your plan — e.g. \"I have an exam Friday, make me a study plan\" or \"move gym to tomorrow\"." },
    ],
  };
}

/* ---------- progress ring ---------- */
function Ring({ pct, size = 84, stroke = 9, color = "var(--accent)", children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, pct));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="lo-ring-track" />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
        stroke={color} strokeLinecap="round" strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset .5s ease" }}
      />
      <foreignObject x="0" y="0" width={size} height={size}>
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {children}
        </div>
      </foreignObject>
    </svg>
  );
}

function SectionTitle({ eyebrow, title, right }) {
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        {eyebrow && <div className="text-xs lo-mono tracking-widest uppercase" style={{ color: "var(--ink-soft)" }}>{eyebrow}</div>}
        <h2 className="lo-display text-xl" style={{ color: "var(--ink)" }}>{title}</h2>
      </div>
      {right}
    </div>
  );
}

function Pill({ children, color }) {
  return (
    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: color ? color + "22" : "var(--line)", color: color || "var(--ink-soft)" }}>
      {children}
    </span>
  );
}

/* ---------- main app ---------- */
export default function LifeOrbit() {
  const [state, setState] = useState(seedState());
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("home");
  const [calDate, setCalDate] = useState(todayISO());

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY);
        if (res && res.value) setState(JSON.parse(res.value));
      } catch (e) { /* first run — keep seed */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      window.storage.set(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [state, loaded]);

  const theme = state.profile.darkMode ? "lo-dark" : "lo-light";

  return (
    <div className={`lo-root ${theme}`} style={{ minHeight: "100%", width: "100%" }}>
      <style>{TOKENS}</style>
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row" style={{ minHeight: "680px" }}>
        <SideNav tab={tab} setTab={setTab} darkMode={state.profile.darkMode}
          toggleDark={() => setState(s => ({ ...s, profile: { ...s.profile, darkMode: !s.profile.darkMode } }))} />
        <main className="flex-1 p-4 md:p-6 lo-scroll" style={{ overflowY: "auto", maxHeight: "760px" }}>
          {tab === "home" && <Home state={state} setState={setState} setTab={setTab} />}
          {tab === "calendar" && <CalendarView state={state} setState={setState} calDate={calDate} setCalDate={setCalDate} />}
          {tab === "ai" && <AIChat state={state} setState={setState} />}
          {tab === "health" && <Health state={state} setState={setState} />}
          {tab === "study" && <Study state={state} setState={setState} />}
          {tab === "profile" && <Profile state={state} setState={setState} />}
        </main>
      </div>
    </div>
  );
}

/* ---------- nav ---------- */
const TABS = [
  { id: "home", label: "Home", icon: "⌂" },
  { id: "calendar", label: "Calendar", icon: "▦" },
  { id: "ai", label: "AI", icon: "✦" },
  { id: "health", label: "Health", icon: "♡" },
  { id: "study", label: "Study", icon: "▤" },
  { id: "profile", label: "Profile", icon: "◐" },
];

function SideNav({ tab, setTab, darkMode, toggleDark }) {
  return (
    <>
      {/* desktop side rail */}
      <nav className="hidden md:flex flex-col gap-1 p-4 w-52 shrink-0" style={{ borderRight: "1px solid var(--line)" }}>
        <div className="lo-display text-lg mb-6 px-2" style={{ color: "var(--ink)" }}>LifeOrbit</div>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="lo-tab-btn text-left px-3 py-2 rounded-xl text-sm flex items-center gap-2"
            style={{ background: tab === t.id ? "var(--accent)" : "transparent", color: tab === t.id ? "var(--accent-ink)" : "var(--ink-soft)", fontWeight: tab === t.id ? 600 : 500 }}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
        <div className="flex-1" />
        <button onClick={toggleDark} className="text-left px-3 py-2 rounded-xl text-sm" style={{ color: "var(--ink-soft)", border: "1px solid var(--line)" }}>
          {darkMode ? "☀ Light mode" : "☾ Dark mode"}
        </button>
      </nav>
      {/* mobile top bar + bottom tabs */}
      <div className="md:hidden flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--line)" }}>
        <div className="lo-display text-lg">LifeOrbit</div>
        <button onClick={toggleDark} className="text-lg">{darkMode ? "☀" : "☾"}</button>
      </div>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 flex justify-around py-2 z-10" style={{ background: "var(--bg-elev)", borderTop: "1px solid var(--line)" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className="flex flex-col items-center text-[10px] px-2 py-1"
            style={{ color: tab === t.id ? "var(--accent)" : "var(--ink-soft)" }}>
            <span className="text-base">{t.icon}</span>{t.label}
          </button>
        ))}
      </nav>
      <div className="md:hidden" style={{ height: 56 }} />
    </>
  );
}

/* ---------- HOME ---------- */
function Home({ state, setState, setTab }) {
  const t0 = todayISO();
  const todayTasks = state.tasks.filter(x => x.date === t0).sort((a, b) => a.time.localeCompare(b.time));
  const todayMeals = state.meals.filter(x => x.date === t0);
  const steps = state.steps[t0] || 0;
  const stepGoal = state.profile.stepGoal || 8000;
  const todayStudy = state.study.filter(x => x.date === t0);
  const unfinished = todayTasks.filter(x => !x.done).length + todayStudy.filter(x => !x.done).length;
  const habits = state.habits;

  const toggleTask = (id) => setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t) }));
  const toggleHabit = (id) => setState(s => ({
    ...s,
    habits: s.habits.map(h => h.id === id ? { ...h, done: !h.done, streak: !h.done ? h.streak + 1 : Math.max(0, h.streak - 1) } : h)
  }));

  return (
    <div className="lo-fade-in space-y-6 pb-16 md:pb-0">
      <div>
        <div className="text-xs lo-mono uppercase tracking-widest" style={{ color: "var(--ink-soft)" }}>{fmtDate(t0)}</div>
        <h1 className="lo-display text-3xl mt-1">Good to see you, {state.profile.name}.</h1>
        <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>
          {unfinished === 0 ? "Everything's handled today. Nice work." : `${unfinished} thing${unfinished === 1 ? "" : "s"} still open today.`}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="lo-card p-4 flex items-center gap-3">
          <Ring pct={steps / stepGoal} size={64} stroke={7} color="var(--teal)">
            <span className="lo-mono text-xs font-semibold">{Math.round((steps / stepGoal) * 100)}%</span>
          </Ring>
          <div>
            <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Steps</div>
            <div className="lo-mono text-sm font-semibold">{steps.toLocaleString()}/{stepGoal.toLocaleString()}</div>
          </div>
        </div>
        <div className="lo-card p-4">
          <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Meals logged</div>
          <div className="lo-display text-2xl mt-1">{todayMeals.length}</div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{todayMeals.reduce((a, m) => a + (m.calories || 0), 0)} kcal</div>
        </div>
        <div className="lo-card p-4">
          <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Study today</div>
          <div className="lo-display text-2xl mt-1">{todayStudy.reduce((a, s) => a + s.duration, 0)}m</div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{todayStudy.length} session{todayStudy.length === 1 ? "" : "s"}</div>
        </div>
        <div className="lo-card p-4">
          <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Tasks left</div>
          <div className="lo-display text-2xl mt-1">{todayTasks.filter(t => !t.done).length}</div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>of {todayTasks.length} today</div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 lo-card p-4">
          <SectionTitle eyebrow="Timeline" title="Today's schedule" right={
            <button onClick={() => setTab("ai")} className="text-xs lo-btn-accent px-3 py-1.5 rounded-full font-medium">Plan my day</button>
          } />
          {todayTasks.length === 0 && todayStudy.length === 0 ? (
            <EmptyState text="Nothing scheduled yet. Ask the AI to plan your day." />
          ) : (
            <div className="space-y-2">
              {[...todayTasks.map(t => ({ ...t, kind: t.type })), ...todayStudy.map(s => ({ id: s.id, title: `Study: ${s.subject} — ${s.topic}`, time: s.time, kind: "study", done: s.done }))]
                .sort((a, b) => a.time.localeCompare(b.time))
                .map(item => (
                  <div key={item.id} className="flex items-center gap-3 py-2" style={{ borderBottom: "1px solid var(--line)" }}>
                    <button onClick={() => toggleTask(item.id)}
                      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                      style={{ border: `2px solid ${item.done ? "var(--teal)" : "var(--line)"}`, background: item.done ? "var(--teal)" : "transparent" }}>
                      {item.done && <span style={{ color: "#fff", fontSize: 11 }}>✓</span>}
                    </button>
                    <span className="lo-mono text-xs w-12 shrink-0" style={{ color: "var(--ink-soft)" }}>{item.time}</span>
                    <span className={item.done ? "line-through" : ""} style={{ color: item.done ? "var(--ink-soft)" : "var(--ink)" }}>{item.title}</span>
                    <span className="ml-auto"><Pill color={kindColor(item.kind)}>{item.kind}</Pill></span>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="lo-card p-4">
          <SectionTitle eyebrow="Streaks" title="Habits" />
          <div className="space-y-2">
            {habits.map(h => (
              <button key={h.id} onClick={() => toggleHabit(h.id)} className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm"
                style={{ background: h.done ? "var(--accent)" + "22" : "transparent", border: "1px solid var(--line)" }}>
                <span>{h.name}</span>
                <span className="lo-mono text-xs" style={{ color: "var(--ink-soft)" }}>🔥{h.streak}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function kindColor(kind) {
  if (kind === "workout") return "var(--rose)";
  if (kind === "study") return "var(--teal)";
  return "var(--accent)";
}

function EmptyState({ text }) {
  return (
    <div className="text-sm text-center py-10 rounded-xl" style={{ color: "var(--ink-soft)", border: "1px dashed var(--line)" }}>
      {text}
    </div>
  );
}

/* ---------- CALENDAR ---------- */
function CalendarView({ state, setState, calDate, setCalDate }) {
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("09:00");
  const days = Array.from({ length: 7 }, (_, i) => addDays(todayISO(), i - 1));

  const dayTasks = state.tasks.filter(t => t.date === calDate).sort((a, b) => a.time.localeCompare(b.time));
  const dayStudy = state.study.filter(t => t.date === calDate).sort((a, b) => a.time.localeCompare(b.time));
  const conflicts = findConflicts(dayTasks);

  const addTask = () => {
    if (!newTitle.trim()) return;
    setState(s => ({ ...s, tasks: [...s.tasks, { id: uid(), title: newTitle.trim(), date: calDate, time: newTime, type: "task", done: false }] }));
    setNewTitle("");
  };
  const removeTask = (id) => setState(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id) }));
  const moveTask = (id, delta) => setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, date: addDays(t.date, delta) } : t) }));

  return (
    <div className="lo-fade-in space-y-6 pb-16 md:pb-0">
      <SectionTitle eyebrow="Planner" title="Calendar" />
      <div className="flex gap-2 overflow-x-auto lo-scroll pb-1">
        {days.map(d => (
          <button key={d} onClick={() => setCalDate(d)} className="shrink-0 flex flex-col items-center px-4 py-2 rounded-2xl"
            style={{ background: d === calDate ? "var(--accent)" : "var(--bg-elev)", color: d === calDate ? "var(--accent-ink)" : "var(--ink)", border: "1px solid var(--line)" }}>
            <span className="text-[10px] uppercase lo-mono">{fmtDay(d)}</span>
            <span className="lo-display text-lg">{new Date(d + "T00:00:00").getDate()}</span>
            {isToday(d) && <span className="text-[9px]" style={{ color: d === calDate ? "var(--accent-ink)" : "var(--accent)" }}>today</span>}
          </button>
        ))}
      </div>

      {conflicts.length > 0 && (
        <div className="text-sm px-4 py-2 rounded-xl" style={{ background: "var(--rose)" + "22", color: "var(--rose)" }}>
          ⚠ Overlapping plans: {conflicts.join(", ")}
        </div>
      )}

      <div className="lo-card p-4">
        <div className="flex gap-2 mb-4">
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Add something to this day…"
            className="flex-1 rounded-xl px-3 py-2 text-sm" onKeyDown={e => e.key === "Enter" && addTask()} />
          <input type="time" value={newTime} onChange={e => setNewTime(e.target.value)} className="rounded-xl px-2 py-2 text-sm w-28" />
          <button onClick={addTask} className="lo-btn-accent px-4 rounded-xl text-sm font-medium">Add</button>
        </div>

        {dayTasks.length === 0 && dayStudy.length === 0 ? (
          <EmptyState text="Free day. Drop something in above, or ask the AI to fill it." />
        ) : (
          <div className="space-y-2">
            {dayTasks.map(t => (
              <div key={t.id} className="flex items-center gap-3 py-2" style={{ borderBottom: "1px solid var(--line)" }}>
                <span className="lo-mono text-xs w-12" style={{ color: "var(--ink-soft)" }}>{t.time}</span>
                <span className="flex-1">{t.title}</span>
                <Pill color={kindColor(t.type)}>{t.type}</Pill>
                <button onClick={() => moveTask(t.id, -1)} title="Move earlier a day" className="text-xs px-2" style={{ color: "var(--ink-soft)" }}>◀</button>
                <button onClick={() => moveTask(t.id, 1)} title="Move later a day" className="text-xs px-2" style={{ color: "var(--ink-soft)" }}>▶</button>
                <button onClick={() => removeTask(t.id)} className="text-xs px-2" style={{ color: "var(--rose)" }}>✕</button>
              </div>
            ))}
            {dayStudy.map(t => (
              <div key={t.id} className="flex items-center gap-3 py-2" style={{ borderBottom: "1px solid var(--line)" }}>
                <span className="lo-mono text-xs w-12" style={{ color: "var(--ink-soft)" }}>{t.time}</span>
                <span className="flex-1">Study: {t.subject} — {t.topic} ({t.duration}m)</span>
                <Pill color="var(--teal)">study</Pill>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function findConflicts(tasks) {
  const sorted = [...tasks].sort((a, b) => a.time.localeCompare(b.time));
  const out = [];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].time === sorted[i - 1].time) out.push(`${sorted[i - 1].title} & ${sorted[i].title}`);
  }
  return out;
}

/* ---------- AI CHAT ---------- */
function AIChat({ state, setState }) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef(null);
  const recogRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight); }, [state.messages, busy]);

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR();
    r.lang = "en-US";
    r.onresult = (e) => setInput(prev => (prev ? prev + " " : "") + e.results[0][0].transcript);
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recogRef.current = r;
    setListening(true);
    r.start();
  };

  const send = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || busy) return;
    setInput("");
    const userMsg = { id: uid(), role: "user", text };
    setState(s => ({ ...s, messages: [...s.messages, userMsg] }));
    setBusy(true);
    try {
      const reply = await callAssistant(text, state);
      setState(s => applyAIReply(s, reply));
    } catch (err) {
      setState(s => ({ ...s, messages: [...s.messages, { id: uid(), role: "assistant", text: "I couldn't reach the planning model just now — mind trying again?" }] }));
    } finally {
      setBusy(false);
    }
  };

  const suggestions = ["Plan my day", "I have an exam Friday, make me a study plan", "I walked 5,000 steps today", "Move all evening tasks to tomorrow"];

  return (
    <div className="lo-fade-in flex flex-col pb-16 md:pb-0" style={{ height: "calc(100% - 0px)", minHeight: 560 }}>
      <SectionTitle eyebrow="Assistant" title="Talk to LifeOrbit" />
      <div ref={scrollRef} className="lo-card flex-1 p-4 space-y-3 lo-scroll" style={{ overflowY: "auto", minHeight: 380, maxHeight: 460 }}>
        {state.messages.map(m => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[80%] px-3 py-2 rounded-2xl text-sm" style={{
              background: m.role === "user" ? "var(--accent)" : "var(--bg)",
              color: m.role === "user" ? "var(--accent-ink)" : "var(--ink)",
              border: m.role === "user" ? "none" : "1px solid var(--line)"
            }}>{m.text}</div>
          </div>
        ))}
        {busy && <div className="text-xs lo-pulse" style={{ color: "var(--ink-soft)" }}>thinking…</div>}
      </div>
      <div className="flex gap-2 flex-wrap my-3">
        {suggestions.map(s => (
          <button key={s} onClick={() => send(s)} className="text-xs px-3 py-1.5 rounded-full" style={{ border: "1px solid var(--line)", color: "var(--ink-soft)" }}>{s}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Tell me what's going on…"
          onKeyDown={e => e.key === "Enter" && send()} className="flex-1 rounded-xl px-3 py-2.5 text-sm" />
        {(window.SpeechRecognition || window.webkitSpeechRecognition) && (
          <button onClick={startVoice} className="px-3 rounded-xl text-sm" style={{ border: "1px solid var(--line)", color: listening ? "var(--rose)" : "var(--ink-soft)" }}>
            {listening ? "● rec" : "🎙"}
          </button>
        )}
        <button onClick={() => send()} disabled={busy} className="lo-btn-accent px-4 rounded-xl text-sm font-medium">Send</button>
      </div>
    </div>
  );
}

function stateSummary(state) {
  const t0 = todayISO();
  return {
    today: t0,
    profile: state.profile,
    tasksNext7: state.tasks.filter(t => t.date >= t0 && t.date <= addDays(t0, 6)),
    studyNext7: state.study.filter(t => t.date >= t0 && t.date <= addDays(t0, 6)),
    stepsToday: state.steps[t0] || 0,
    habits: state.habits.map(h => ({ name: h.name, streak: h.streak })),
  };
}

async function callAssistant(userText, state) {
  const sys = `You are LifeOrbit, an AI life-planning assistant embedded in an app. The user writes casual, messy natural language. Today's date is ${todayISO()} (ISO). Current app state summary (JSON): ${JSON.stringify(stateSummary(state))}.

Reply with ONLY raw JSON, no markdown fences, no commentary, matching this shape exactly:
{
  "reply": "short, warm, specific confirmation of what you did (1-2 sentences)",
  "actions": [
    {"type":"add_task","title":"","date":"YYYY-MM-DD","time":"HH:MM"},
    {"type":"add_study","subject":"","topic":"","date":"YYYY-MM-DD","time":"HH:MM","duration":30},
    {"type":"add_meal","date":"YYYY-MM-DD","mealType":"Breakfast|Lunch|Dinner|Snack","name":"","calories":0},
    {"type":"add_workout","date":"YYYY-MM-DD","name":"","exercises":[{"name":"","sets":3,"reps":10}]},
    {"type":"log_steps","date":"YYYY-MM-DD","count":0},
    {"type":"add_habit","name":""},
    {"type":"move_task","title_match":"","from_date":"YYYY-MM-DD","to_date":"YYYY-MM-DD"},
    {"type":"complete_task","title_match":""}
  ]
}
Only include actions that are actually implied by the user's message. Use several actions for multi-part requests (e.g. planning a whole day or week produces multiple add_task/add_study/add_meal actions across dates). If the user just wants an answer/summary with no state change, return an empty actions array. Never invent wildly unrelated plans — stay grounded in what they asked.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: sys,
      messages: [{ role: "user", content: userText }],
    }),
  });
  const data = await res.json();
  const raw = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
  const cleaned = raw.replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return { reply: raw || "Got it.", actions: [] };
  }
}

function applyAIReply(s, reply) {
  let next = { ...s };
  const actions = Array.isArray(reply.actions) ? reply.actions : [];
  for (const a of actions) {
    if (a.type === "add_task") {
      next.tasks = [...next.tasks, { id: uid(), title: a.title || "Untitled", date: a.date || todayISO(), time: a.time || "09:00", type: "task", done: false }];
    } else if (a.type === "add_study") {
      next.study = [...next.study, { id: uid(), subject: a.subject || "Study", topic: a.topic || "", date: a.date || todayISO(), time: a.time || "18:00", duration: a.duration || 30, done: false }];
    } else if (a.type === "add_meal") {
      next.meals = [...next.meals, { id: uid(), date: a.date || todayISO(), mealType: a.mealType || "Snack", name: a.name || "", calories: a.calories || 0 }];
    } else if (a.type === "add_workout") {
      next.workouts = [...next.workouts, { id: uid(), date: a.date || todayISO(), name: a.name || "Workout", done: false, exercises: a.exercises || [] }];
    } else if (a.type === "log_steps") {
      next.steps = { ...next.steps, [a.date || todayISO()]: a.count || 0 };
    } else if (a.type === "add_habit") {
      next.habits = [...next.habits, { id: uid(), name: a.name || "New habit", streak: 0, done: false }];
    } else if (a.type === "move_task") {
      next.tasks = next.tasks.map(t => (t.title.toLowerCase().includes((a.title_match || "").toLowerCase()) && (!a.from_date || t.date === a.from_date)) ? { ...t, date: a.to_date || t.date } : t);
    } else if (a.type === "complete_task") {
      next.tasks = next.tasks.map(t => t.title.toLowerCase().includes((a.title_match || "").toLowerCase()) ? { ...t, done: true } : t);
    }
  }
  next.messages = [...next.messages, { id: uid(), role: "assistant", text: reply.reply || "Done." }];
  return next;
}

/* ---------- HEALTH ---------- */
function Health({ state, setState }) {
  const t0 = todayISO();
  const [mealName, setMealName] = useState("");
  const [mealType, setMealType] = useState("Snack");
  const [mealCal, setMealCal] = useState("");
  const steps = state.steps[t0] || 0;
  const stepGoal = state.profile.stepGoal || 8000;

  const addMeal = () => {
    if (!mealName.trim()) return;
    setState(s => ({ ...s, meals: [...s.meals, { id: uid(), date: t0, mealType, name: mealName.trim(), calories: Number(mealCal) || 0 }] }));
    setMealName(""); setMealCal("");
  };
  const logSteps = (delta) => setState(s => ({ ...s, steps: { ...s.steps, [t0]: Math.max(0, (s.steps[t0] || 0) + delta) } }));
  const toggleWorkout = (id) => setState(s => ({ ...s, workouts: s.workouts.map(w => w.id === id ? { ...w, done: !w.done } : w) }));
  const hydrate = () => setState(s => ({ ...s, hydration: { ...s.hydration, [t0]: (s.hydration[t0] || 0) + 1 } }));
  const todayMeals = state.meals.filter(m => m.date === t0);
  const upcomingWorkouts = state.workouts.filter(w => w.date >= t0).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="lo-fade-in space-y-6 pb-16 md:pb-0">
      <SectionTitle eyebrow="Body" title="Health" />
      <div className="grid md:grid-cols-3 gap-4">
        <div className="lo-card p-4 flex flex-col items-center text-center">
          <Ring pct={steps / stepGoal} size={110} stroke={11} color="var(--teal)">
            <div>
              <div className="lo-display text-lg leading-none">{steps.toLocaleString()}</div>
              <div className="text-[10px]" style={{ color: "var(--ink-soft)" }}>/ {stepGoal.toLocaleString()}</div>
            </div>
          </Ring>
          <div className="flex gap-2 mt-4">
            <button onClick={() => logSteps(500)} className="lo-btn-accent px-3 py-1.5 rounded-full text-xs font-medium">+500</button>
            <button onClick={() => logSteps(1000)} className="lo-btn-accent px-3 py-1.5 rounded-full text-xs font-medium">+1000</button>
          </div>
        </div>

        <div className="lo-card p-4">
          <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Hydration today</div>
          <div className="lo-display text-3xl mt-1">{state.hydration[t0] || 0} <span className="text-sm" style={{ color: "var(--ink-soft)" }}>glasses</span></div>
          <button onClick={hydrate} className="mt-3 text-xs px-3 py-1.5 rounded-full" style={{ border: "1px solid var(--line)" }}>+ Add glass</button>
        </div>

        <div className="lo-card p-4">
          <div className="text-xs" style={{ color: "var(--ink-soft)" }}>Calories today</div>
          <div className="lo-display text-3xl mt-1">{todayMeals.reduce((a, m) => a + (m.calories || 0), 0)}</div>
          <div className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{state.profile.dietGoal}</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="lo-card p-4">
          <SectionTitle title="Meals" />
          <div className="flex gap-2 mb-3 flex-wrap">
            <select value={mealType} onChange={e => setMealType(e.target.value)} className="rounded-xl px-2 py-2 text-sm">
              {["Breakfast", "Lunch", "Dinner", "Snack"].map(o => <option key={o}>{o}</option>)}
            </select>
            <input value={mealName} onChange={e => setMealName(e.target.value)} placeholder="What did you eat?" className="flex-1 rounded-xl px-3 py-2 text-sm min-w-[120px]" />
            <input value={mealCal} onChange={e => setMealCal(e.target.value)} placeholder="kcal" className="w-16 rounded-xl px-2 py-2 text-sm" />
            <button onClick={addMeal} className="lo-btn-accent px-4 rounded-xl text-sm font-medium">Log</button>
          </div>
          {todayMeals.length === 0 ? <EmptyState text="No meals logged yet today." /> : (
            <div className="space-y-2">
              {todayMeals.map(m => (
                <div key={m.id} className="flex items-center gap-2 py-2 text-sm" style={{ borderBottom: "1px solid var(--line)" }}>
                  <Pill color="var(--accent)">{m.mealType}</Pill>
                  <span className="flex-1">{m.name}</span>
                  <span className="lo-mono text-xs" style={{ color: "var(--ink-soft)" }}>{m.calories} kcal</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lo-card p-4">
          <SectionTitle title="Workouts" />
          {upcomingWorkouts.length === 0 ? <EmptyState text="No workouts planned. Ask the AI to build one." /> : (
            <div className="space-y-3">
              {upcomingWorkouts.map(w => (
                <div key={w.id} className="p-3 rounded-xl" style={{ border: "1px solid var(--line)" }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{w.name}</div>
                      <div className="text-xs" style={{ color: "var(--ink-soft)" }}>{fmtDate(w.date)}</div>
                    </div>
                    <button onClick={() => toggleWorkout(w.id)} className="text-xs px-3 py-1 rounded-full"
                      style={{ background: w.done ? "var(--teal)" : "transparent", color: w.done ? "#fff" : "var(--ink-soft)", border: "1px solid var(--line)" }}>
                      {w.done ? "Done" : "Mark done"}
                    </button>
                  </div>
                  {w.exercises?.length > 0 && (
                    <ul className="mt-2 text-xs space-y-0.5" style={{ color: "var(--ink-soft)" }}>
                      {w.exercises.map((ex, i) => <li key={i}>{ex.name} — {ex.sets}×{ex.reps}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- STUDY ---------- */
function Study({ state, setState }) {
  const t0 = todayISO();
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(25 * 60);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => setSeconds(s => (s > 0 ? s - 1 : 0)), 1000);
    } else clearInterval(intervalRef.current);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  const toggleStudy = (id) => setState(s => ({ ...s, study: s.study.map(x => x.id === id ? { ...x, done: !x.done } : x) }));
  const bySubject = {};
  state.study.forEach(s => { bySubject[s.subject] = bySubject[s.subject] || { total: 0, done: 0 }; bySubject[s.subject].total++; if (s.done) bySubject[s.subject].done++; });
  const upcoming = state.study.filter(s => s.date >= t0).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  return (
    <div className="lo-fade-in space-y-6 pb-16 md:pb-0">
      <SectionTitle eyebrow="Focus" title="Study" />
      <div className="grid md:grid-cols-3 gap-4">
        <div className="lo-card p-4 flex flex-col items-center text-center">
          <div className="text-xs mb-2" style={{ color: "var(--ink-soft)" }}>Pomodoro</div>
          <div className="lo-display text-4xl lo-mono">{mm}:{ss}</div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => setRunning(r => !r)} className="lo-btn-accent px-4 py-1.5 rounded-full text-xs font-medium">{running ? "Pause" : "Start"}</button>
            <button onClick={() => { setRunning(false); setSeconds(25 * 60); }} className="px-4 py-1.5 rounded-full text-xs" style={{ border: "1px solid var(--line)" }}>Reset</button>
          </div>
        </div>

        <div className="lo-card p-4 md:col-span-2">
          <div className="text-xs mb-2" style={{ color: "var(--ink-soft)" }}>Progress by subject</div>
          <div className="space-y-2">
            {Object.keys(bySubject).length === 0 && <EmptyState text="No study sessions yet." />}
            {Object.entries(bySubject).map(([subj, v]) => (
              <div key={subj} className="flex items-center gap-3">
                <span className="text-sm w-24 shrink-0">{subj}</span>
                <div className="flex-1 h-2 rounded-full" style={{ background: "var(--line)" }}>
                  <div className="h-2 rounded-full" style={{ width: `${(v.done / v.total) * 100}%`, background: "var(--teal)" }} />
                </div>
                <span className="text-xs lo-mono" style={{ color: "var(--ink-soft)" }}>{v.done}/{v.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="lo-card p-4">
        <SectionTitle title="Upcoming sessions" />
        {upcoming.length === 0 ? <EmptyState text="Nothing scheduled. Tell the AI about your next exam or assignment." /> : (
          <div className="space-y-2">
            {upcoming.map(s => (
              <div key={s.id} className="flex items-center gap-3 py-2" style={{ borderBottom: "1px solid var(--line)" }}>
                <button onClick={() => toggleStudy(s.id)} className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                  style={{ border: `2px solid ${s.done ? "var(--teal)" : "var(--line)"}`, background: s.done ? "var(--teal)" : "transparent" }}>
                  {s.done && <span style={{ color: "#fff", fontSize: 11 }}>✓</span>}
                </button>
                <span className="text-xs lo-mono w-20" style={{ color: "var(--ink-soft)" }}>{fmtDate(s.date)}</span>
                <span className="text-xs lo-mono w-12" style={{ color: "var(--ink-soft)" }}>{s.time}</span>
                <span className={`flex-1 ${s.done ? "line-through" : ""}`}>{s.subject} — {s.topic}</span>
                <Pill color="var(--teal)">{s.duration}m</Pill>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- PROFILE ---------- */
function Profile({ state, setState }) {
  const p = state.profile;
  const set = (k, v) => setState(s => ({ ...s, profile: { ...s.profile, [k]: v } }));

  return (
    <div className="lo-fade-in space-y-6 pb-16 md:pb-0 max-w-xl">
      <SectionTitle eyebrow="You" title="Profile" />
      <div className="lo-card p-4 space-y-4">
        <Field label="Name"><input value={p.name} onChange={e => set("name", e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Wake time"><input type="time" value={p.wakeTime} onChange={e => set("wakeTime", e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm" /></Field>
          <Field label="Sleep time"><input type="time" value={p.sleepTime} onChange={e => set("sleepTime", e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm" /></Field>
        </div>
        <Field label="Daily step goal"><input type="number" value={p.stepGoal} onChange={e => set("stepGoal", Number(e.target.value) || 0)} className="w-full rounded-xl px-3 py-2 text-sm" /></Field>
        <Field label="Diet goal">
          <select value={p.dietGoal} onChange={e => set("dietGoal", e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm">
            {["Eat healthier", "Weight loss", "Muscle gain", "More energy", "Budget-friendly", "Simple cooking"].map(o => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Fitness level">
          <select value={p.fitnessLevel} onChange={e => set("fitnessLevel", e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm">
            {["Beginner", "Intermediate", "Advanced"].map(o => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="Study subjects (comma separated)">
          <input value={p.studySubjects.join(", ")} onChange={e => set("studySubjects", e.target.value.split(",").map(x => x.trim()).filter(Boolean))} className="w-full rounded-xl px-3 py-2 text-sm" />
        </Field>
        <label className="flex items-center gap-2 text-sm pt-2">
          <input type="checkbox" checked={p.darkMode} onChange={e => set("darkMode", e.target.checked)} />
          Dark mode
        </label>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div className="text-xs mb-1" style={{ color: "var(--ink-soft)" }}>{label}</div>
      {children}
    </div>
  );
}

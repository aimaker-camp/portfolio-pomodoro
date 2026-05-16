import { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";

type Phase = "work" | "shortBreak" | "longBreak";

const DURATIONS: Record<Phase, number> = {
  work: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

const LABELS: Record<Phase, string> = {
  work: "FOCUS",
  shortBreak: "BREAK",
  longBreak: "LONG BREAK",
};

const PHASE_ZH: Record<Phase, string> = {
  work: "專心",
  shortBreak: "短休",
  longBreak: "長休",
};

export default function App() {
  const [phase, setPhase] = useState<Phase>("work");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.work);
  const [running, setRunning] = useState(false);
  const [completedRounds, setCompletedRounds] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const today = new Date().toDateString();
    const saved = localStorage.getItem("pomo-rounds");
    const last = localStorage.getItem("pomo-date");
    if (last === today && saved) setCompletedRounds(Number(saved) || 0);
    else {
      localStorage.setItem("pomo-date", today);
      localStorage.setItem("pomo-rounds", "0");
    }
  }, []);

  const beep = useCallback(() => {
    try {
      const W = window as typeof window & { webkitAudioContext?: typeof AudioContext };
      const AC = window.AudioContext || W.webkitAudioContext;
      if (!AC) return;
      if (!audioRef.current) audioRef.current = new AC();
      const ctx = audioRef.current;
      [0, 0.18, 0.36].forEach((d) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.setValueAtTime(0, ctx.currentTime + d);
        g.gain.linearRampToValueAtTime(0.25, ctx.currentTime + d + 0.01);
        g.gain.linearRampToValueAtTime(0, ctx.currentTime + d + 0.13);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + d);
        o.stop(ctx.currentTime + d + 0.14);
      });
    } catch { /* no-op */ }
  }, []);

  const finish = useCallback(() => {
    beep();
    if (phase === "work") {
      const n = completedRounds + 1;
      setCompletedRounds(n);
      localStorage.setItem("pomo-rounds", String(n));
      const next: Phase = n % 4 === 0 ? "longBreak" : "shortBreak";
      setPhase(next);
      setSecondsLeft(DURATIONS[next]);
    } else {
      setPhase("work");
      setSecondsLeft(DURATIONS.work);
    }
    setRunning(false);
  }, [phase, completedRounds, beep]);

  useEffect(() => {
    if (running) {
      intervalRef.current = window.setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            finish();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running, finish]);

  useEffect(() => {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    document.title = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")} ・ ${PHASE_ZH[phase]} | POMO`;
    return () => { document.title = "POMO ・ 番茄鐘讀書計時器"; };
  }, [secondsLeft, phase]);

  function toggle() { setRunning((r) => !r); }
  function reset() { setRunning(false); setSecondsLeft(DURATIONS[phase]); }
  function skip() { setRunning(false); finish(); }
  function switchPhase(p: Phase) {
    setRunning(false);
    setPhase(p);
    setSecondsLeft(DURATIONS[p]);
  }
  function resetRounds() {
    if (confirm("重置今天的計數?")) {
      setCompletedRounds(0);
      localStorage.setItem("pomo-rounds", "0");
    }
  }

  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;

  return (
    <div className="crt">
      <header className="crt-bar">
        <a href="https://ai-class-summer.vercel.app/portfolio" className="crt-back">
          [ &lt; PORTFOLIO ]
        </a>
        <span className="crt-status">
          ░░ ONLINE ░░ AI造物營 SYSTEM 1.0 ░░
        </span>
      </header>

      <main className="crt-main">
        <div className="crt-title">
          <p className="crt-prompt">&gt; LOAD pomodoro.exe</p>
          <h1 className="crt-h1">
            POMODORO<span className="blink">_</span>
          </h1>
          <p className="crt-sub">25 分鐘專心 + 5 分鐘休息 ・ READY.</p>
        </div>

        {/* Phase tabs */}
        <div className="crt-tabs">
          {(["work", "shortBreak", "longBreak"] as Phase[]).map((p) => (
            <button
              key={p}
              onClick={() => switchPhase(p)}
              className={`crt-tab ${phase === p ? "crt-tab-on" : ""}`}
            >
              [{phase === p ? "*" : " "}] {LABELS[p]}
            </button>
          ))}
        </div>

        {/* Main digital display */}
        <div className="crt-display">
          <div className="crt-phase">━━━ {PHASE_ZH[phase].toUpperCase()} ━━━</div>
          <div className="crt-time">
            {String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
          </div>
          <div className="crt-bar-progress">
            {Array.from({ length: 30 }).map((_, i) => {
              const filled = i < (1 - secondsLeft / DURATIONS[phase]) * 30;
              return (
                <span key={i} className={filled ? "tick-on" : "tick-off"}>
                  █
                </span>
              );
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="crt-ctrl">
          <button onClick={reset} className="crt-btn">[ R ] RESET</button>
          <button onClick={toggle} className="crt-btn crt-btn-prime">
            {running ? "[ II ] PAUSE" : "[ ▶ ] START"}
          </button>
          <button onClick={skip} className="crt-btn">[ &gt;&gt; ] SKIP</button>
        </div>

        {/* Tomato counter */}
        <div className="crt-counter">
          <p className="crt-counter-label">
            ▸ TODAY: {completedRounds} 🍅 COMPLETED
            <button onClick={resetRounds} className="crt-reset">×</button>
          </p>
          <div className="crt-tomatoes">
            {Array.from({ length: Math.max(completedRounds, 4) }).map((_, i) => (
              <span key={i} className={i < completedRounds ? "tom-on" : "tom-off"}>
                🍅
              </span>
            ))}
          </div>
          <p className="crt-hint">▸ 4 pomos = LONG BREAK 自動觸發</p>
        </div>
      </main>

      <footer className="crt-foot">
        <p>// this work was made by AI ・ 你的孩子也能做出自己的版本</p>
        <a href="https://ai-class-summer.vercel.app/#register" className="crt-cta">
          AI 造物營 →
        </a>
      </footer>
    </div>
  );
}

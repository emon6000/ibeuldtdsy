"use client";
import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, ArrowRight, Repeat2 } from "lucide-react";
const cards = [
  [
    "Part 1 · Familiar topics",
    "What do you enjoy about the place where you study?",
    "Ask how this place has changed over time.",
  ],
  [
    "Part 2 · Long turn",
    "Describe a skill you learned from someone else.",
    "Cover who taught you, how you practiced, and how you use it today.",
  ],
  [
    "Part 3 · Discussion",
    "How might public libraries meet the needs of future generations?",
    "Ask for a specific example and a contrasting viewpoint.",
  ],
  [
    "Part 2 · Long turn",
    "Describe a journey that changed your plans.",
    "Explain where you went, what happened, and what you learned.",
  ],
];
export function Partner() {
  const [index, setIndex] = useState(0),
    [swap, setSwap] = useState(false),
    [duration, setDuration] = useState(120),
    [remaining, setRemaining] = useState(120),
    [deadline, setDeadline] = useState(0);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const n = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(n);
      if (!n) setDeadline(0);
    };
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [deadline]);
  const reset = () => {
    setDeadline(0);
    setRemaining(duration);
  };
  return (
    <div className="columns">
      <section className="panel">
        <div className="eyebrow">{cards[index][0]}</div>
        <h2>{cards[index][1]}</h2>
        <p>{cards[index][2]}</p>
        <button
          className="secondary"
          onClick={() => {
            setIndex((index + 1) % cards.length);
            reset();
          }}
        >
          Next prompt <ArrowRight size={15} />
        </button>
      </section>
      <section className="panel">
        <h2>Speaking timer</h2>
        <p>
          Partner {swap ? "B" : "A"} speaks · Partner {swap ? "A" : "B"}{" "}
          examines
        </p>
        <label>
          Time limit{" "}
          <select
            value={duration}
            onChange={(e) => {
              const n = Number(e.target.value);
              setDuration(n);
              setRemaining(n);
              setDeadline(0);
            }}
          >
            {[60, 120, 180].map((n) => (
              <option key={n} value={n}>
                {n / 60} min
              </option>
            ))}
          </select>
        </label>
        <h1 className="timer">
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
        </h1>
        <span role="status">{!remaining ? "Time is up" : ""}</span>
        <div className="actions">
          <button
            className="primary"
            onClick={() => {
              if (deadline) setDeadline(0);
              else {
                const n = remaining || duration;
                setRemaining(n);
                setDeadline(Date.now() + n * 1000);
              }
            }}
          >
            {deadline ? <Pause size={14} /> : <Play size={14} />}{" "}
            {deadline ? "Pause" : "Start"}
          </button>
          <button className="secondary" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
          <button
            className="secondary"
            onClick={() => {
              setSwap(!swap);
              reset();
            }}
          >
            <Repeat2 size={14} /> Switch roles
          </button>
        </div>
      </section>
    </div>
  );
}

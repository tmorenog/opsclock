"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppConfig,
  Phase,
  Pod,
  Presenter,
  formatTime,
  newPresenter,
} from "@/lib/config";
import { playBell, primeSound } from "@/lib/sound";

type Props = {
  pod: Pod;
  config: AppConfig;
  onUpdatePod: (pod: Pod) => void;
  onBack: () => void;
};

export default function TimerView({ pod, config, onUpdatePod, onBack }: Props) {
  const durations = useMemo(
    () => ({
      presentation: config.presentationSeconds,
      feedback: config.feedbackSeconds,
      warning: config.warningSeconds,
    }),
    [config.presentationSeconds, config.feedbackSeconds, config.warningSeconds],
  );

  const phaseDuration = useCallback(
    (p: Phase): number =>
      p === "presentation"
        ? durations.presentation
        : p === "feedback"
          ? durations.feedback
          : 0,
    [durations],
  );

  const [presenterIndex, setPresenterIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [remaining, setRemaining] = useState<number>(durations.presentation);
  const [running, setRunning] = useState(false);

  const warningFiredRef = useRef<Set<string>>(new Set());
  const endRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  // If durations change while idle, keep the displayed starting time synced.
  useEffect(() => {
    if (phase === "idle" && !running) {
      setRemaining(durations.presentation);
    }
  }, [durations.presentation, phase, running]);

  // RAF tick — active only while running.
  useEffect(() => {
    if (!running) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }
    if (endRef.current === null) {
      endRef.current = Date.now() + remaining * 1000;
    }

    const tick = () => {
      if (endRef.current === null) return;
      const msLeft = endRef.current - Date.now();
      const secLeft = Math.max(0, msLeft / 1000);

      const warnKey = `${presenterIndex}:${phase}`;
      if (
        (phase === "presentation" || phase === "feedback") &&
        secLeft <= durations.warning &&
        secLeft > durations.warning - 1.1 &&
        !warningFiredRef.current.has(warnKey)
      ) {
        warningFiredRef.current.add(warnKey);
        playBell();
      }

      if (msLeft <= 0) {
        // Auto-advance, preserving running state where a next phase exists.
        if (phase === "presentation") {
          const nextDur = durations.feedback;
          warningFiredRef.current.delete(`${presenterIndex}:feedback`);
          endRef.current = Date.now() + nextDur * 1000;
          setPhase("feedback");
          setRemaining(nextDur);
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        if (phase === "feedback") {
          const nextIdx = presenterIndex + 1;
          if (nextIdx >= pod.presenters.length) {
            endRef.current = null;
            setPhase("done");
            setRemaining(0);
            setRunning(false);
            return;
          }
          const nextDur = durations.presentation;
          warningFiredRef.current.delete(`${nextIdx}:presentation`);
          endRef.current = Date.now() + nextDur * 1000;
          setPresenterIndex(nextIdx);
          setPhase("presentation");
          setRemaining(nextDur);
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        endRef.current = null;
        setRunning(false);
        return;
      }

      setRemaining(secLeft);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    // `remaining` intentionally omitted: tick updates it itself, and including
    // it would restart the effect on every frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phase, presenterIndex, pod.presenters.length, durations.warning, durations.presentation, durations.feedback]);

  const startPhase = useCallback(
    (nextPhase: Phase, nextIdx: number, startRunning: boolean) => {
      const dur = phaseDuration(nextPhase);
      warningFiredRef.current.delete(`${nextIdx}:${nextPhase}`);
      setPhase(nextPhase);
      setPresenterIndex(nextIdx);
      setRemaining(dur);
      if (startRunning && (nextPhase === "presentation" || nextPhase === "feedback")) {
        endRef.current = Date.now() + dur * 1000;
        setRunning(true);
      } else {
        endRef.current = null;
        setRunning(false);
      }
    },
    [phaseDuration],
  );

  const handleStartPause = () => {
    primeSound();
    if (phase === "idle") {
      startPhase("presentation", presenterIndex, true);
      return;
    }
    if (phase === "done") {
      startPhase("presentation", 0, true);
      return;
    }
    if (running) {
      if (endRef.current !== null) {
        setRemaining(Math.max(0, (endRef.current - Date.now()) / 1000));
        endRef.current = null;
      }
      setRunning(false);
    } else {
      endRef.current = Date.now() + remaining * 1000;
      setRunning(true);
    }
  };

  const handleResetPhase = () => {
    const p: Phase = phase === "idle" || phase === "done" ? "presentation" : phase;
    startPhase(p, phase === "done" ? 0 : presenterIndex, false);
  };

  const handleSkipPhase = () => {
    const wasRunning = running;
    if (phase === "presentation") {
      startPhase("feedback", presenterIndex, wasRunning);
      return;
    }
    if (phase === "feedback") {
      const next = presenterIndex + 1;
      if (next >= pod.presenters.length) {
        endRef.current = null;
        setPhase("done");
        setRemaining(0);
        setRunning(false);
        return;
      }
      startPhase("presentation", next, wasRunning);
      return;
    }
    if (phase === "idle") {
      startPhase("presentation", presenterIndex, false);
    }
  };

  const handlePrev = () => {
    const prev = Math.max(0, presenterIndex - 1);
    startPhase("presentation", prev, false);
  };

  const handleNext = () => {
    const next = presenterIndex + 1;
    if (next >= pod.presenters.length) {
      endRef.current = null;
      setPhase("done");
      setRemaining(0);
      setRunning(false);
      return;
    }
    startPhase("presentation", next, false);
  };

  const renamePresenter = (id: string, name: string) => {
    onUpdatePod({
      ...pod,
      presenters: pod.presenters.map((p) => (p.id === id ? { ...p, name } : p)),
    });
  };

  const renamePod = (name: string) => onUpdatePod({ ...pod, name });

  const addPresenter = () =>
    onUpdatePod({
      ...pod,
      presenters: [...pod.presenters, newPresenter(pod.presenters.length + 1)],
    });

  const removePresenter = (id: string) => {
    if (pod.presenters.length <= 1) return;
    const idx = pod.presenters.findIndex((p) => p.id === id);
    const nextPresenters = pod.presenters.filter((p) => p.id !== id);
    onUpdatePod({ ...pod, presenters: nextPresenters });
    let newIdx = presenterIndex;
    if (idx <= presenterIndex && presenterIndex > 0) newIdx -= 1;
    if (newIdx >= nextPresenters.length) newIdx = Math.max(0, nextPresenters.length - 1);
    if (newIdx !== presenterIndex) setPresenterIndex(newIdx);
  };

  const currentPresenter: Presenter | undefined = pod.presenters[presenterIndex];
  const totalForBar = phaseDuration(phase) || 1;
  const progress = phase === "done" ? 1 : 1 - remaining / totalForBar;
  const inWarning =
    (phase === "presentation" || phase === "feedback") &&
    remaining <= durations.warning;

  const phaseLabel =
    phase === "presentation"
      ? "Presentation"
      : phase === "feedback"
        ? "Feedback"
        : phase === "done"
          ? "Session complete"
          : "Ready";

  const bgClass = inWarning
    ? "bg-amber-500/10"
    : phase === "presentation"
      ? "bg-sky-500/10"
      : phase === "feedback"
        ? "bg-emerald-500/10"
        : "bg-slate-500/10";

  const startLabel = running
    ? "Pause"
    : phase === "done"
      ? "Restart"
      : phase === "idle"
        ? "Start"
        : "Resume";

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="rounded-md border border-white/10 px-3 py-1.5 text-sm hover:bg-white/5"
          >
            ← All pods
          </button>
          <input
            value={pod.name}
            onChange={(e) => renamePod(e.target.value)}
            className="max-w-md flex-1 rounded bg-transparent text-center text-lg font-semibold outline-none focus:ring-2 focus:ring-sky-400"
            aria-label="Pod name"
          />
          <div className="text-sm text-white/60">
            {presenterIndex + 1} / {pod.presenters.length}
          </div>
        </div>

        <div
          className={`mt-6 rounded-2xl border border-white/10 p-6 transition-colors sm:p-10 ${bgClass}`}
        >
          <div className="text-center text-sm uppercase tracking-widest text-white/60">
            {phaseLabel}
          </div>
          <div className="mt-2 text-center text-2xl font-medium">
            {currentPresenter?.name ?? "—"}
          </div>
          <div
            className={`mt-6 text-center font-mono font-bold leading-none tabular-nums ${
              inWarning ? "text-amber-300" : "text-white"
            }`}
            style={{ fontSize: "clamp(5rem, 22vw, 16rem)" }}
            aria-live="polite"
          >
            {formatTime(remaining)}
          </div>
          <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full transition-[width] duration-200 ${
                inWarning
                  ? "bg-amber-400"
                  : phase === "feedback"
                    ? "bg-emerald-400"
                    : "bg-sky-400"
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={handleStartPause}
              className="rounded-lg bg-sky-500 px-5 py-2.5 font-semibold text-white hover:bg-sky-400"
            >
              {startLabel}
            </button>
            <button
              onClick={handleResetPhase}
              className="rounded-lg border border-white/20 px-4 py-2 hover:bg-white/5"
            >
              Reset phase
            </button>
            <button
              onClick={handleSkipPhase}
              className="rounded-lg border border-white/20 px-4 py-2 hover:bg-white/5 disabled:opacity-40"
              disabled={phase === "done"}
            >
              Skip phase →
            </button>
            <button
              onClick={handlePrev}
              className="rounded-lg border border-white/20 px-4 py-2 hover:bg-white/5 disabled:opacity-40"
              disabled={presenterIndex === 0 && phase !== "done"}
            >
              ← Prev presenter
            </button>
            <button
              onClick={handleNext}
              className="rounded-lg border border-white/20 px-4 py-2 hover:bg-white/5 disabled:opacity-40"
              disabled={presenterIndex >= pod.presenters.length - 1 && phase !== "done"}
            >
              Next presenter →
            </button>
          </div>
          <div className="mt-4 text-center text-xs text-white/50">
            {formatTime(durations.presentation)} presentation ·{" "}
            {formatTime(durations.feedback)} feedback · warning at{" "}
            {durations.warning}s
          </div>
        </div>

        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60">
              Presenters
            </h2>
            <button
              onClick={addPresenter}
              className="rounded-md border border-white/15 px-3 py-1 text-sm hover:bg-white/5"
            >
              + Add presenter
            </button>
          </div>
          <ul className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10">
            {pod.presenters.map((p, i) => (
              <li
                key={p.id}
                className={`flex items-center gap-3 px-3 py-2 ${
                  i === presenterIndex ? "bg-white/5" : ""
                }`}
              >
                <span className="w-6 text-right font-mono text-sm text-white/50">
                  {i + 1}.
                </span>
                <input
                  value={p.name}
                  onChange={(e) => renamePresenter(p.id, e.target.value)}
                  className="flex-1 rounded bg-transparent px-1 outline-none focus:ring-2 focus:ring-sky-400"
                />
                <button
                  onClick={() => startPhase("presentation", i, false)}
                  className="rounded border border-white/10 px-2 py-1 text-xs hover:bg-white/5"
                >
                  Jump to
                </button>
                <button
                  onClick={() => removePresenter(p.id)}
                  disabled={pod.presenters.length <= 1}
                  className="rounded border border-white/10 px-2 py-1 text-xs text-white/70 hover:bg-white/5 disabled:opacity-40"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

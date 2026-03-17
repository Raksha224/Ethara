import React, { useEffect, useMemo, useRef, useState } from 'react';
import { clearTimerState, loadTimerState, saveTimerState } from './storage.js';
import { clampNonNegativeMs, formatHHMMSS } from './time.js';

function nowMs() {
  return Date.now();
}

function computeElapsedMs({ accumulatedMs, startedAtMs, isRunning }, tNow) {
  const base = clampNonNegativeMs(accumulatedMs);
  if (!isRunning) return base;
  if (!Number.isFinite(startedAtMs)) return base;
  return clampNonNegativeMs(base + (tNow - startedAtMs));
}

function normalizeLoadedState(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const accumulatedMs = clampNonNegativeMs(raw.accumulatedMs);
  const isRunning = Boolean(raw.isRunning);
  const startedAtMs = Number.isFinite(raw.startedAtMs) ? raw.startedAtMs : null;

  // If it says "running" but we don't have a valid start timestamp, treat as paused.
  if (isRunning && startedAtMs == null) {
    return { accumulatedMs, isRunning: false, startedAtMs: null };
  }

  return { accumulatedMs, isRunning, startedAtMs };
}

export function PopupApp() {
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [startedAtMs, setStartedAtMs] = useState(null);
  const [tickNowMs, setTickNowMs] = useState(nowMs());
  const [loadError, setLoadError] = useState(null);
  const [persistError, setPersistError] = useState(null);

  const isHydratedRef = useRef(false);

  const elapsedMs = useMemo(
    () => computeElapsedMs({ accumulatedMs, startedAtMs, isRunning }, tickNowMs),
    [accumulatedMs, startedAtMs, isRunning, tickNowMs]
  );

  // Hydrate from storage once per popup open.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const loaded = normalizeLoadedState(await loadTimerState());
        if (cancelled) return;
        if (loaded) {
          setAccumulatedMs(loaded.accumulatedMs);
          setIsRunning(loaded.isRunning);
          setStartedAtMs(loaded.startedAtMs);
          setTickNowMs(nowMs());
        }
      } catch (e) {
        if (!cancelled) setLoadError('Could not restore timer state.');
      } finally {
        if (!cancelled) isHydratedRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Drive live updates while running, one interval only.
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => setTickNowMs(nowMs()), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  // Keep the displayed time "fresh" immediately after actions.
  useEffect(() => {
    setTickNowMs(nowMs());
  }, [isRunning, accumulatedMs, startedAtMs]);

  // Persist whenever the canonical state changes (after hydration).
  useEffect(() => {
    if (!isHydratedRef.current) return;

    const state = {
      accumulatedMs,
      isRunning,
      startedAtMs: isRunning ? startedAtMs : null,
      savedAtMs: nowMs()
    };

    (async () => {
      try {
        setPersistError(null);
        await saveTimerState(state);
      } catch (e) {
        setPersistError('Could not save timer state.');
      }
    })();
  }, [accumulatedMs, isRunning, startedAtMs]);

  const canStart = !isRunning && elapsedMs === 0;
  const canPause = isRunning;
  const canResume = !isRunning && elapsedMs > 0;
  const canReset = elapsedMs > 0 || isRunning;

  function onStart() {
    if (!canStart) return;
    setPersistError(null);
    setAccumulatedMs(0);
    setStartedAtMs(nowMs());
    setIsRunning(true);
  }

  function onPause() {
    if (!canPause) return;
    setPersistError(null);
    const t = nowMs();
    const nextAccumulated = computeElapsedMs(
      { accumulatedMs, startedAtMs, isRunning: true },
      t
    );
    setAccumulatedMs(nextAccumulated);
    setStartedAtMs(null);
    setIsRunning(false);
  }

  function onResume() {
    if (!canResume) return;
    setPersistError(null);
    setStartedAtMs(nowMs());
    setIsRunning(true);
  }

  async function onReset() {
    if (!canReset) return;
    setPersistError(null);
    setAccumulatedMs(0);
    setStartedAtMs(null);
    setIsRunning(false);
    try {
      await clearTimerState();
    } catch (e) {
      // Ignore; state will be overwritten by the persist effect anyway.
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <div className="title">Work Session</div>
          <div className="subtitle">Lightweight, persistent timer</div>
        </div>
        <div
          className={`badge ${isRunning ? 'running' : elapsedMs > 0 ? 'paused' : 'idle'}`}
          aria-live="polite"
        >
          {isRunning ? 'Running' : elapsedMs > 0 ? 'Paused' : 'Idle'}
        </div>
      </header>

      <main className="main">
        <div className="timer" role="timer" aria-label="Elapsed time">
          {formatHHMMSS(elapsedMs)}
        </div>

        <div className="controls" role="group" aria-label="Timer controls">
          <button className="btn primary" onClick={onStart} disabled={!canStart}>
            Start
          </button>
          <button className="btn" onClick={onPause} disabled={!canPause}>
            Pause
          </button>
          <button className="btn" onClick={onResume} disabled={!canResume}>
            Resume
          </button>
          <button className="btn danger" onClick={onReset} disabled={!canReset}>
            Reset
          </button>
        </div>

        {(loadError || persistError) && (
          <div className="error" role="status">
            {loadError || persistError}
          </div>
        )}
      </main>

      <footer className="footer">
        <div className="hint">
          Uses timestamps + Chrome Storage so time stays accurate when you reopen the popup.
        </div>
      </footer>
    </div>
  );
}


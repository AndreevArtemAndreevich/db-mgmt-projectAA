import { useCallback, useEffect, useRef, useState } from "react";
import { playBeep } from "./audio";
import { releaseWakeLock, requestWakeLock } from "./wakeLock";

export type TimerStatus = "idle" | "running" | "paused";

export interface UseHiitTimerOptions {
  workTime: number;
  restTime: number;
  onPhaseChange?: (phaseCount: number, isWorkPhase: boolean) => void;
}

export interface UseHiitTimerResult {
  status: TimerStatus;
  isWorkPhase: boolean;
  phaseCount: number;
  remainingMs: number;
  totalMs: number;
  progress: number;
  isMuted: boolean;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setMuted: (muted: boolean) => void;
}

export function useHiitTimer({
  workTime,
  restTime,
  onPhaseChange,
}: UseHiitTimerOptions): UseHiitTimerResult {
  const [status, setStatus] = useState<TimerStatus>("idle");
  const [isWorkPhase, setIsWorkPhase] = useState(true);
  const [phaseCount, setPhaseCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [totalMs, setTotalMs] = useState(workTime);
  const [isMuted, setIsMuted] = useState(false);

  // Refs hold the live timing values for the rAF loop so we avoid stale closures.
  const statusRef = useRef<TimerStatus>("idle");
  const isWorkPhaseRef = useRef(true);
  const startTimeRef = useRef(0);
  const pausedTimeRef = useRef(0);
  const totalTimeRef = useRef(workTime);
  const phaseCountRef = useRef(0);
  const mutedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const workTimeRef = useRef(workTime);
  const restTimeRef = useRef(restTime);
  const onPhaseChangeRef = useRef(onPhaseChange);

  workTimeRef.current = workTime;
  restTimeRef.current = restTime;
  onPhaseChangeRef.current = onPhaseChange;

  // Keep totalTime in sync when settings change while idle.
  useEffect(() => {
    if (statusRef.current === "idle") {
      const t = isWorkPhaseRef.current ? workTime : restTime;
      totalTimeRef.current = t;
      setTotalMs(t);
    }
  }, [workTime, restTime]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const switchPhase = useCallback(() => {
    const nextIsWork = !isWorkPhaseRef.current;
    isWorkPhaseRef.current = nextIsWork;
    pausedTimeRef.current = 0;
    startTimeRef.current = performance.now();
    const nextTotal = nextIsWork ? workTimeRef.current : restTimeRef.current;
    totalTimeRef.current = nextTotal;
    setTotalMs(nextTotal);

    // Match original semantics: increment when EXITING a work phase (entering rest).
    if (!nextIsWork) {
      phaseCountRef.current += 1;
      setPhaseCount(phaseCountRef.current);
    }

    setIsWorkPhase(nextIsWork);
    if (!mutedRef.current) playBeep();
    if ("vibrate" in navigator && !mutedRef.current) navigator.vibrate(200);
    onPhaseChangeRef.current?.(phaseCountRef.current, nextIsWork);
  }, []);

  const tick = useCallback(() => {
    if (statusRef.current !== "running") return;

    const now = performance.now();
    const e = now - startTimeRef.current;

    if (e >= totalTimeRef.current) {
      switchPhase();
      // Re-read elapsed using the new startTime so the display update below is fresh.
      setElapsed(performance.now() - startTimeRef.current);
    } else {
      setElapsed(e);
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [switchPhase]);

  const start = useCallback(() => {
    if (statusRef.current === "running") return;
    statusRef.current = "running";
    setStatus("running");
    startTimeRef.current = performance.now() - pausedTimeRef.current;
    void requestWakeLock();
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const pause = useCallback(() => {
    if (statusRef.current !== "running") return;
    pausedTimeRef.current = performance.now() - startTimeRef.current;
    statusRef.current = "paused";
    setStatus("paused");
    stopLoop();
    void releaseWakeLock();
  }, [stopLoop]);

  const reset = useCallback(() => {
    stopLoop();
    statusRef.current = "idle";
    isWorkPhaseRef.current = true;
    pausedTimeRef.current = 0;
    phaseCountRef.current = 0;
    totalTimeRef.current = workTimeRef.current;
    setStatus("idle");
    setIsWorkPhase(true);
    setPhaseCount(0);
    setElapsed(0);
    setTotalMs(workTimeRef.current);
    void releaseWakeLock();
  }, [stopLoop]);

  const setMuted = useCallback((muted: boolean) => {
    mutedRef.current = muted;
    setIsMuted(muted);
  }, []);

  useEffect(() => {
    return () => {
      stopLoop();
      void releaseWakeLock();
    };
  }, [stopLoop]);

  const remainingMs = Math.max(0, totalMs - elapsed);
  const progress = totalMs > 0 ? Math.min(1, Math.max(0, elapsed / totalMs)) : 0;

  return {
    status,
    isWorkPhase,
    phaseCount,
    remainingMs,
    totalMs,
    progress,
    isMuted,
    start,
    pause,
    reset,
    setMuted,
  };
}

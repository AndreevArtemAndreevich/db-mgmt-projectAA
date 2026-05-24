import { useId, useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { cn } from "#/lib/utils";
import { arcPath } from "#/lib/timer/arcPath";
import { unlockAudio } from "#/lib/timer/audio";
import { useHiitTimer } from "#/lib/timer/useHiitTimer";

const DEFAULT_WORK_SECONDS = 30;
const DEFAULT_REST_SECONDS = 15;

function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export interface StartRequest {
  workSeconds: number;
  restSeconds: number;
}

export interface HiitTimerProps {
  onStartRequested?: (req: StartRequest) => Promise<boolean> | boolean;
  onPhaseChange?: (phaseCount: number, isWorkPhase: boolean) => void;
  onReset?: () => void;
}

export function HiitTimer({ onStartRequested, onPhaseChange, onReset }: HiitTimerProps) {
  const clipId = useId();
  const [workSeconds, setWorkSeconds] = useState(DEFAULT_WORK_SECONDS);
  const [restSeconds, setRestSeconds] = useState(DEFAULT_REST_SECONDS);
  const [pending, setPending] = useState(false);

  const timer = useHiitTimer({
    workTime: workSeconds * 1000,
    restTime: restSeconds * 1000,
    onPhaseChange,
  });

  const path = arcPath(timer.progress);
  const timeString = formatTime(timer.remainingMs);
  const isIdle = timer.status === "idle";
  const isRunning = timer.status === "running";

  const handleStartPause = async () => {
    if (isRunning) {
      timer.pause();
      return;
    }
    unlockAudio();
    if (isIdle && onStartRequested) {
      setPending(true);
      try {
        const ok = await onStartRequested({ workSeconds, restSeconds });
        if (!ok) return;
      } finally {
        setPending(false);
      }
    }
    timer.start();
  };

  const handleFinish = () => {
    timer.reset();
    onReset?.();
  };

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-md flex-col items-center gap-6 text-foreground",
        !timer.isWorkPhase && "is-rest",
      )}
    >
      <div className="flex w-full items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Phases: <span className="tabular-nums text-foreground">{timer.phaseCount}</span>
        </span>
        <Label className="cursor-pointer gap-2 text-xs font-bold uppercase tracking-widest">
          <input
            type="checkbox"
            checked={timer.isMuted}
            onChange={(e) => timer.setMuted(e.target.checked)}
            className="size-4 accent-foreground"
            aria-label="Mute sound"
          />
          Mute
        </Label>
      </div>

      <div className="text-3xl font-bold uppercase tracking-widest">{timer.isWorkPhase ? "Work" : "Rest"}</div>

      <div className="relative aspect-square w-full max-w-[320px]">
        <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label="Timer progress">
          <defs>
            <clipPath id={clipId}>
              <path d={path} />
            </clipPath>
            <filter id={`${clipId}-invert`}>
              <feColorMatrix type="matrix" values="-1 0 0 0 1 0 -1 0 0 1 0 0 -1 0 1 0 0 0 1 0" />
            </filter>
          </defs>

          {/* Background circle: filled in rest phase, hollow in work phase. */}
          <circle
            cx="100"
            cy="100"
            r="90"
            className={cn("transition-colors", timer.isWorkPhase ? "fill-background" : "fill-foreground")}
          />

          {/* Progress pie slice: inverted color to the background. */}
          <path
            d={path}
            className={cn("transition-colors", timer.isWorkPhase ? "fill-foreground" : "fill-background")}
          />

          <text
            x="100"
            y="105"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-foreground font-mono text-[2.4rem] font-bold tabular-nums"
            style={{
              filter: timer.isWorkPhase ? undefined : `url(#${clipId}-invert)`,
            }}
          >
            {timeString}
          </text>
          <text
            x="100"
            y="105"
            textAnchor="middle"
            dominantBaseline="middle"
            clipPath={`url(#${clipId})`}
            className="fill-foreground font-mono text-[2.4rem] font-bold tabular-nums"
            style={{
              filter: timer.isWorkPhase ? `url(#${clipId}-invert)` : undefined,
            }}
          >
            {timeString}
          </text>

          <circle cx="100" cy="100" r="90" fill="none" className="stroke-foreground" strokeWidth="4" />
        </svg>
      </div>

      <div className="flex gap-3">
        <Button onClick={handleStartPause} disabled={pending} size="lg" className="min-w-24">
          {pending ? "..." : isRunning ? "Pause" : "Start"}
        </Button>
        <Button onClick={handleFinish} size="lg" className="min-w-24">
          Finish
        </Button>
      </div>

      <fieldset className="flex gap-4 border-4 border-foreground px-4 py-3" disabled={!isIdle}>
        <legend className="px-1 text-xs font-bold uppercase tracking-widest">Intervals</legend>
        <div className="flex items-baseline gap-2">
          <Label htmlFor="workTime" className="text-xs font-bold uppercase">
            Work
          </Label>
          <Input
            id="workTime"
            type="number"
            inputMode="numeric"
            min={1}
            value={workSeconds}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!Number.isNaN(v) && v > 0) setWorkSeconds(v);
            }}
            className="w-16"
          />
        </div>
        <div className="flex items-baseline gap-2">
          <Label htmlFor="restTime" className="text-xs font-bold uppercase">
            Rest
          </Label>
          <Input
            id="restTime"
            type="number"
            inputMode="numeric"
            min={1}
            value={restSeconds}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!Number.isNaN(v) && v > 0) setRestSeconds(v);
            }}
            className="w-16"
          />
        </div>
      </fieldset>
    </div>
  );
}

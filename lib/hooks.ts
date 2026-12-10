import { useEffect, useRef, useState } from "react";

export type Duration = "days" | "hours" | "seconds";

/** Which columns to show: days only for more than a day, hours for more than an hour */
export const durationFor = (seconds: number): Duration =>
  seconds > 24 * 60 * 60 ? "days" : seconds > 60 * 60 ? "hours" : "seconds";

const pad = (value: number, width: number) => {
  let text = String(value);
  while (text.length < width) text = "0" + text;
  return text;
};

/** Splits whole seconds into the nine clock digits, DDD HH MM SS (days cap at 999) */
export const toDigits = (total: number): number[] => {
  const s = Math.max(0, Math.floor(total));
  const days = Math.min(999, Math.floor(s / 86400));
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  return (pad(days, 3) + pad(hours, 2) + pad(minutes, 2) + pad(seconds, 2)).split("").map(Number);
};

/** A timeout may fire a little early; this much slack still counts as the next second */
const EARLY_SLACK_MS = 20;

/**
 * Seconds left on a countdown of `seconds`. Like the 0.x releases, the clock
 * starts on zeros and flips to the start value after one second, then counts
 * down once a second. Time is measured from the mount, so ticks never drift
 * and a throttled background tab catches up on its next tick.
 * Returns `null` until the first tick.
 */
export const useCountdown = (
  seconds: number,
  onComplete?: () => void,
  /** When false the countdown is idle and returns null (lets clock mode share the component) */
  enabled = true
): number | null => {
  const [remaining, setRemaining] = useState<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!enabled) {
      setRemaining(null);
      return;
    }
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const elapsed = Date.now() - start;
      const ticks = Math.max(1, Math.floor((elapsed + EARLY_SLACK_MS) / 1000));
      const next = Math.max(0, seconds - (ticks - 1));
      setRemaining(next);
      if (next === 0) {
        if (onCompleteRef.current) onCompleteRef.current();
        return;
      }
      timer = setTimeout(tick, 1000 - ((Date.now() - start) % 1000));
    };

    setRemaining(null);
    timer = setTimeout(tick, 1000);
    return () => clearTimeout(timer);
  }, [seconds, enabled]);

  return remaining;
};

const pad2 = (value: number) => pad(value, 2);

/** The six clock digits of a time, HH MM SS (24-hour, local time) */
export const clockDigits = (date: Date): number[] =>
  (pad2(date.getHours()) + pad2(date.getMinutes()) + pad2(date.getSeconds())).split("").map(Number);

/**
 * The current local time, updated on each wall-clock second (or each minute when
 * `everySecond` is false), so every clock on the page changes at the same moment.
 * Returns `null` until mounted: the server's time would not match the viewer's.
 */
export const useClock = (enabled = true, everySecond = true): Date | null => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) {
      setNow(null);
      return;
    }
    const step = everySecond ? 1000 : 60 * 1000;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const date = new Date();
      setNow(date);
      // An early timeout just lands a millisecond before the boundary and ticks again
      const into = (date.getSeconds() * 1000 + date.getMilliseconds()) % step;
      timer = setTimeout(tick, step - into);
    };

    tick();
    return () => clearTimeout(timer);
  }, [enabled, everySecond]);

  return now;
};

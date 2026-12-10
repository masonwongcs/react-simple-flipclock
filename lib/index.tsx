"use client";

import * as React from "react";
import CountdownTimerItem from "./CountdownTimerItem/index.js";
import { durationFor, toDigits, useCountdown } from "./hooks.js";

export interface FlipclockProps {
  /** Countdown length in seconds; days show above 24 hours (up to 999 days) */
  seconds: number;
  /** Light digits on dark tiles */
  dark?: boolean;
  /** Digit size in px (default 16) */
  fontSize?: number;
  className?: string;
  style?: React.CSSProperties;
  /** Called once when the countdown reaches zero */
  onComplete?: () => void;
}

const Flipclock = ({ seconds, dark, fontSize, className, style, onComplete }: FlipclockProps) => {
  const remaining = useCountdown(seconds, onComplete);
  const duration = durationFor(seconds);
  const [d1, d2, d3, h1, h2, m1, m2, s1, s2] = toDigits(remaining === null ? 0 : remaining);
  const color = dark ? "#fff" : "#000";

  const item = (digit: number) => <CountdownTimerItem digit={digit} fontSize={fontSize} dark={dark} />;
  const separator = (
    <span
      className="countdown-separator"
      aria-hidden="true"
      style={{
        fontSize: fontSize || 16,
        padding: fontSize ? fontSize / 16 : 1,
        boxSizing: "border-box",
        color,
      }}
    >
      :
    </span>
  );

  // The digit strips read as noise to screen readers; announce the time instead
  const label = [
    duration === "days" ? `${d1}${d2}${d3}` : null,
    duration !== "seconds" ? `${h1}${h2}` : null,
    `${m1}${m2}`,
    `${s1}${s2}`,
  ]
    .filter(Boolean)
    .join(":");

  return (
    <div
      className={className ? `react-simple-flipclock ${className}` : "react-simple-flipclock"}
      role="timer"
      aria-label={label}
      style={{
        display: "flex",
        alignItems: "center",
        height: fontSize ? fontSize * 1.75 : 28,
        overflow: "hidden",
        fontFamily: '"Arial", sans-serif',
        ...style,
      }}
    >
      {duration === "days" && (
        <>
          {item(d1)}
          {item(d2)}
          {item(d3)}
          {separator}
        </>
      )}
      {duration !== "seconds" && (
        <>
          {item(h1)}
          {item(h2)}
          {separator}
        </>
      )}
      {item(m1)}
      {item(m2)}
      {separator}
      {item(s1)}
      {item(s2)}
    </div>
  );
};

export default Flipclock;

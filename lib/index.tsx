"use client";

import * as React from "react";
import CountdownTimerItem from "./CountdownTimerItem/index.js";
import FlipCard from "./FlipCard/index.js";
import { clockDigits, durationFor, toDigits, useClock, useCountdown } from "./hooks.js";

interface SharedProps {
  /** Light digits on dark tiles */
  dark?: boolean;
  /** Digit size in px (default 16) */
  fontSize?: number;
  /** Turn digits like a split-flap clock instead of sliding them */
  flip?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export interface CountdownProps extends SharedProps {
  clock?: false;
  /** Countdown length in seconds; days show above 24 hours (up to 999 days) */
  seconds: number;
  /** Called once when the countdown reaches zero */
  onComplete?: () => void;
}

export interface ClockProps extends SharedProps {
  /** Show the viewer's current local time (24-hour) instead of a countdown */
  clock: true;
  /** Show seconds as well as hours and minutes (default true) */
  showSeconds?: boolean;
  seconds?: undefined;
  onComplete?: undefined;
}

export type FlipclockProps = CountdownProps | ClockProps;

const Flipclock = (props: FlipclockProps) => {
  const { dark, fontSize, flip, className, style } = props;
  const isClock = props.clock === true;
  const showSeconds = props.clock === true ? props.showSeconds !== false : true;

  const remaining = useCountdown(props.seconds || 0, props.onComplete, !isClock);
  const now = useClock(isClock, showSeconds);

  const color = dark ? "#fff" : "#000";
  const item = (digit: number) =>
    flip ? (
      <FlipCard digit={digit} fontSize={fontSize} dark={dark} />
    ) : (
      <CountdownTimerItem digit={digit} fontSize={fontSize} dark={dark} />
    );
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

  // Groups of digits, left to right. The digit columns read as noise to screen
  // readers, so the root announces the time instead.
  let groups: number[][];
  if (isClock) {
    const [h1, h2, m1, m2, s1, s2] = now ? clockDigits(now) : [0, 0, 0, 0, 0, 0];
    groups = showSeconds
      ? [
          [h1, h2],
          [m1, m2],
          [s1, s2],
        ]
      : [
          [h1, h2],
          [m1, m2],
        ];
  } else {
    const duration = durationFor(props.seconds || 0);
    const [d1, d2, d3, h1, h2, m1, m2, s1, s2] = toDigits(remaining === null ? 0 : remaining);
    groups = [
      ...(duration === "days" ? [[d1, d2, d3]] : []),
      ...(duration !== "seconds" ? [[h1, h2]] : []),
      [m1, m2],
      [s1, s2],
    ];
  }
  const label = groups.map((group) => group.join("")).join(":");

  return (
    <div
      className={className ? `react-simple-flipclock ${className}` : "react-simple-flipclock"}
      role="timer"
      aria-label={label}
      style={{
        display: "flex",
        alignItems: "center",
        height: fontSize ? fontSize * 1.75 : 28,
        // Flaps lean out of their card as they turn
        overflow: flip ? "visible" : "hidden",
        fontFamily: '"Arial", sans-serif',
        ...style,
      }}
    >
      {groups.map((group, i) => (
        <React.Fragment key={i}>
          {i > 0 && separator}
          {group.map((digit, j) => (
            <React.Fragment key={j}>{item(digit)}</React.Fragment>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
};

export default Flipclock;

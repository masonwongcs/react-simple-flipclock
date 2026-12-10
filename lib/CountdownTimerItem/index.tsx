import * as React from "react";

const DIGITS = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

export interface CountdownTimerItemProps {
  digit: number;
  fontSize?: number;
  dark?: boolean;
}

/** One digit column: a strip of 9…0 that slides to show `digit` */
const CountdownTimerItem = ({ digit, fontSize, dark }: CountdownTimerItemProps) => {
  const offset = 9 - digit;
  const height = fontSize ? fontSize * 1.75 : 28;

  return (
    <div
      className="countdown-timer-item"
      aria-hidden="true"
      style={{
        background: dark ? "rgba(0, 0, 0, 0.7)" : "rgba(0, 0, 0, 0.2)",
        borderRadius: 4,
        overflow: "hidden",
        width: fontSize ? fontSize * 1.25 : 18,
        height: "100%",
        position: "relative",
        boxSizing: "border-box",
        margin: "0 2px",
        color: dark ? "#fff" : "#000",
      }}
    >
      <div
        className="digit-wrapper"
        style={{
          position: "absolute",
          width: "100%",
          transform: `translateY(-${offset * 10}%)`,
          // Wrapping back to 9 runs the whole strip, so it goes faster
          transition: `transform ${offset === 0 ? 200 : 500}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          willChange: "transform",
        }}
      >
        {DIGITS.map((value) => (
          <span
            key={value}
            style={{
              position: "relative",
              height,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: fontSize || 16,
            }}
          >
            {value}
          </span>
        ))}
      </div>
    </div>
  );
};

export default CountdownTimerItem;

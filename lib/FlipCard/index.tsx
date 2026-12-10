import * as React from "react";

export interface FlipCardProps {
  digit: number;
  fontSize?: number;
  dark?: boolean;
}

/** One flip: the top flap falls for half of it, the bottom flap lands for the other half */
const FLIP_MS = 600;

// Solid colours: the flaps overlap mid-turn, and translucent cards would darken there
const theme = (dark?: boolean) =>
  dark
    ? { top: "#3d3d3d", bottom: "#333", color: "#fff", hinge: "rgba(0, 0, 0, 0.6)" }
    : { top: "#e2e2e2", bottom: "#d6d6d6", color: "#000", hinge: "rgba(0, 0, 0, 0.18)" };

// Layout effect on the client so a flap is in place before the new digit paints;
// plain effect on the server, where layout effects warn and never run anyway
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

const Half = React.forwardRef<
  HTMLDivElement,
  { value: number; part: "top" | "bottom"; flap?: boolean; size: number; dark?: boolean; style?: React.CSSProperties }
>(({ value, part, flap, size, dark, style }, ref) => {
  const colors = theme(dark);
  const radius = 4;
  const top = part === "top";
  return (
    <div
      ref={ref}
      className={`flip-card-${part}${flap ? " flip-card-flap" : ""}`}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        height: "50%",
        overflow: "hidden",
        [top ? "top" : "bottom"]: 0,
        background: top ? colors.top : colors.bottom,
        borderRadius: top ? `${radius}px ${radius}px 0 0` : `0 0 ${radius}px ${radius}px`,
        transformOrigin: top ? "50% 100%" : "50% 0",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        ...style,
      }}
    >
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          [top ? "top" : "bottom"]: 0,
          height: size * 1.75,
          lineHeight: `${size * 1.75}px`,
          textAlign: "center",
          fontSize: size,
          color: colors.color,
        }}
      >
        {value}
      </span>
    </div>
  );
});

/**
 * One split-flap card. When `digit` changes, the old digit's top flap falls forward over
 * the hinge and the new digit's bottom flap lands, like a real flip clock.
 *
 * Underneath the flaps sit the new top and the old bottom. At rest the top flap is folded
 * away and the bottom flap covers the old bottom, so without the Web Animations API (or
 * on the server) the card simply shows the new digit.
 */
const FlipCard = ({ digit, fontSize, dark }: FlipCardProps) => {
  const size = fontSize || 16;
  const [pair, setPair] = React.useState({ current: digit, previous: digit });
  if (pair.current !== digit) setPair({ current: digit, previous: pair.current });

  const topFlap = React.useRef<HTMLDivElement>(null);
  const bottomFlap = React.useRef<HTMLDivElement>(null);
  const running = React.useRef<Animation[]>([]);

  useIsomorphicLayoutEffect(() => {
    const top = topFlap.current;
    const bottom = bottomFlap.current;
    if (pair.current === pair.previous || !top || !bottom || typeof top.animate !== "function") return;
    running.current.forEach((a) => a.cancel());
    const half = FLIP_MS / 2;
    running.current = [
      top.animate(
        [
          { transform: "rotateX(0deg)", filter: "brightness(1)" },
          { transform: "rotateX(-90deg)", filter: "brightness(0.6)" },
        ],
        { duration: half, easing: "cubic-bezier(0.55, 0, 0.9, 0.5)", fill: "both" }
      ),
      bottom.animate(
        [
          { transform: "rotateX(90deg)", filter: "brightness(1.4)" },
          { transform: "rotateX(0deg)", filter: "brightness(1)" },
        ],
        { duration: half, delay: half, easing: "cubic-bezier(0.2, 0.6, 0.35, 1.2)", fill: "both" }
      ),
    ];
  }, [pair]);

  React.useEffect(() => () => running.current.forEach((a) => a.cancel()), []);

  const colors = theme(dark);
  return (
    <div
      className="flip-card"
      aria-hidden="true"
      style={{
        position: "relative",
        width: size * 1.25,
        height: "100%",
        margin: "0 2px",
        borderRadius: 4,
        boxSizing: "border-box",
        perspective: size * 4,
      }}
    >
      <Half value={pair.current} part="top" size={size} dark={dark} />
      <Half value={pair.previous} part="bottom" size={size} dark={dark} />
      <Half
        ref={topFlap}
        value={pair.previous}
        part="top"
        flap
        size={size}
        dark={dark}
        style={{ transform: "rotateX(-90deg)" }}
      />
      <Half ref={bottomFlap} value={pair.current} part="bottom" flap size={size} dark={dark} />
      <div
        className="flip-card-hinge"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "50%",
          height: Math.max(1, size / 25),
          marginTop: -Math.max(1, size / 25) / 2,
          background: colors.hinge,
        }}
      />
    </div>
  );
};

export default FlipCard;

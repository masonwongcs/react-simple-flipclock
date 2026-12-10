# react-simple-flipclock

A very simple flip clock for React: a countdown or the current time, with sliding digits or real split-flap cards. No dependencies.

## Table of Contents

- [Demo](#demo)
- [Installation](#installation)
- [Usage](#usage)
- [Props](#props)
- [Styling](#styling)
- [Upgrading from 0.x](#upgrading-from-0x)

## Demo
![](demo.gif)

Link to demo: https://react-simple-flipclock.surge.sh

## Installation

```
npm i react-simple-flipclock
```

Works with React 16.8 and later, including React 19. Safe to render on the server (Next.js, Remix); it ships with `"use client"`.

## Usage

```tsx
import Flipclock from "react-simple-flipclock";

export default function App() {
  return (
    <Flipclock
      seconds={12 * 24 * 60 * 60} // Days show above 24 hours, up to 999 days
      dark // Optional dark theme
      fontSize={30} // Optional font size in px
      onComplete={() => console.log("Done")} // Optional
    />
  );
}
```

### Current time

```tsx
<Flipclock clock /> // HH:MM:SS, the viewer's local time (24-hour)
<Flipclock clock showSeconds={false} /> // HH:MM
```

The clock changes on the wall-clock second (or minute), so every clock on a page turns together. It renders `00:00:00` on the server and shows the viewer's time once mounted, so hydration never mismatches.

### Split-flap cards

Add `flip` to either mode to turn each digit like a real flip clock: the top half of the old digit falls forward over the hinge and the new digit's bottom half lands.

```tsx
<Flipclock clock flip dark fontSize={48} />
<Flipclock seconds={300} flip />
```

The flip runs on the Web Animations API, so it still needs no stylesheet. Where that API is missing, the cards change without animating.

## Props

| Prop          | Type                  | Default | Description                                                  |
| ------------- | --------------------- | ------- | ------------------------------------------------------------ |
| `seconds`     | `number`              | —       | Countdown length in seconds (required unless `clock`)        |
| `clock`       | `boolean`             | `false` | Show the current local time instead of a countdown           |
| `showSeconds` | `boolean`             | `true`  | With `clock`: show seconds as well as hours and minutes      |
| `flip`        | `boolean`             | `false` | Split-flap cards instead of sliding digits                   |
| `dark`        | `boolean`             | `false` | Light digits on dark tiles                                   |
| `fontSize`    | `number`              | `16`    | Digit size in px                                             |
| `className`   | `string`              | —       | Extra class on the root `.react-simple-flipclock`            |
| `style`       | `React.CSSProperties` | —       | Extra styles on the root                                     |
| `onComplete`  | `() => void`          | —       | Countdown only: called once when it reaches zero             |

## Styling

Every part has a class, and styles are inline, so overrides need `!important`:

- `.react-simple-flipclock`: the root
- `.countdown-separator`: each colon
- Sliding digits: `.countdown-timer-item` (the tile) and `.digit-wrapper` (the strip of 9…0)
- Split-flap cards: `.flip-card`, its halves `.flip-card-top` and `.flip-card-bottom` (the moving ones also have `.flip-card-flap`), and `.flip-card-hinge`

```css
.react-simple-flipclock .flip-card-top { background: #2b0a3d !important; }
```

## Upgrading from 0.x

- React is now a peer dependency (16.8 – 19), so your app's React is used instead of a bundled copy.
- `moment` is no longer used, which drops it from your bundle.
- Styles are inline on each element instead of a shared `<style>` tag, so several clocks with different `dark` / `fontSize` work on one page. CSS that restyled the inner `.countdown-timer-item` or `.digit-wrapper` now needs `!important`.
- The countdown keeps time from when it mounts, so it no longer drifts or slows down in background tabs.
- Days above 365 now count up to 999 instead of wrapping.
- TypeScript types are included, so a missing `seconds` or a misspelled prop is now a type error.

## Releasing

1. Bump `version` in `package.json` (e.g. `npm version minor --no-git-tag-version`) and merge it to `master`.
2. On GitHub, draft a release with a new tag `v<version>` (e.g. `v1.1.0`) and publish it.
3. The **Release** workflow checks that the tag matches `package.json`, runs the tests and publishes to npm with provenance. Releases marked as pre-release publish under the `next` tag.

The workflow publishes via npm trusted publishing, so no npm token is stored in the repo. It needs a one-time setup on npmjs.com: package **Settings → Trusted publisher → GitHub Actions**, repository `masonwongcs/react-simple-flipclock`, workflow `release.yml`.

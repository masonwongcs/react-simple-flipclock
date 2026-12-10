# react-simple-flipclock

A very simple flip clock countdown for React, animated with CSS transitions. No dependencies.

## Table of Contents

- [Demo](#demo)
- [Installation](#installation)
- [Usage](#usage)
- [Props](#props)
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

## Props

| Prop         | Type                  | Default | Description                                        |
| ------------ | --------------------- | ------- | -------------------------------------------------- |
| `seconds`    | `number`              | —       | Countdown length in seconds                        |
| `dark`       | `boolean`             | `false` | Light digits on dark tiles                         |
| `fontSize`   | `number`              | `16`    | Digit size in px                                   |
| `className`  | `string`              | —       | Extra class on the root `.react-simple-flipclock`  |
| `style`      | `React.CSSProperties` | —       | Extra styles on the root                           |
| `onComplete` | `() => void`          | —       | Called once when the countdown reaches zero        |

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

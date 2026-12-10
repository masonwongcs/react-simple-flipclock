// Renders the built package in jsdom with fake time, on whichever React is
// installed (CI swaps in React 16.8 – 19), and checks what a user would see.
const { test, after } = require("node:test");
const assert = require("node:assert");
const { JSDOM } = require("jsdom");
const FakeTimers = require("@sinonjs/fake-timers");

const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true });
global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.HTMLElement = dom.window.HTMLElement;
// React 16.8's scheduler reads these globals at import, as a real browser has them
global.requestAnimationFrame = dom.window.requestAnimationFrame;
global.cancelAnimationFrame = dom.window.cancelAnimationFrame;
global.IS_REACT_ACT_ENVIRONMENT = true;

const clock = FakeTimers.install({
  toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
});

const React = require("react");
const ReactDOM = require("react-dom");
const { renderToString } = require("react-dom/server");
const act = React.act || require("react-dom/test-utils").act;
const Flipclock = require("..").default;
const major = Number(React.version.split(".")[0]);

after(() => {
  clock.uninstall();
  dom.window.close();
  // React 16.8's scheduler keeps rescheduling itself; exit once results are out.
  // unref() means this never delays a run that would end anyway.
  setTimeout(() => process.exit(), 200).unref();
});

let root = null;
const container = document.getElementById("root");
const render = (el) =>
  act(() => {
    if (major >= 18) {
      root = root || require("react-dom/client").createRoot(container);
      root.render(el);
    } else {
      ReactDOM.render(el, container);
    }
  });
const unmount = () =>
  act(() => {
    if (root) root.unmount();
    else ReactDOM.unmountComponentAtNode(container);
    root = null;
  });
const tick = (ms) =>
  act(() => {
    clock.tick(ms);
  });
const label = () => container.querySelector("[role=timer]").getAttribute("aria-label");
// Digits as drawn: each strip's translateY picks one of 9…0
const shown = () =>
  [...container.querySelectorAll(".digit-wrapper")]
    .map((w) => 9 - Number(/translateY\(-(\d+)%\)/.exec(w.style.transform)[1]) / 10)
    .join("");
const el = (props) => React.createElement(Flipclock, props);

test(`React ${React.version}: server render touches no browser globals`, () => {
  const html = renderToString(el({ seconds: 90 }));
  assert.ok(html.includes("react-simple-flipclock"));
});

test("starts on zeros, shows the start value after 1s, counts down", () => {
  render(el({ seconds: 65 }));
  assert.strictEqual(shown(), "0000");
  tick(1000);
  assert.strictEqual(shown(), "0105");
  tick(1000);
  assert.strictEqual(shown(), "0104");
  tick(5000);
  assert.strictEqual(shown(), "0059");
  assert.strictEqual(label(), "00:59");
  unmount();
});

test("days and hours columns follow the length", () => {
  render(el({ seconds: 12 * 86400 }));
  tick(1000);
  assert.strictEqual(shown(), "012000000");
  tick(3000);
  assert.strictEqual(label(), "011:23:59:57");
  unmount();
  render(el({ seconds: 2 * 3600 }));
  assert.strictEqual(container.querySelectorAll(".digit-wrapper").length, 6);
  unmount();
});

test("stops at zero and calls onComplete once", () => {
  let done = 0;
  render(el({ seconds: 3, onComplete: () => done++ }));
  tick(10000);
  assert.strictEqual(shown(), "0000");
  assert.strictEqual(done, 1);
  unmount();
});

test("no drift: an hour of ticks lands on the right second", () => {
  render(el({ seconds: 7200 }));
  tick(3600 * 1000 + 1000);
  assert.strictEqual(label(), "01:00:00");
  unmount();
});

test("catches up after a stalled background tab", () => {
  render(el({ seconds: 600 }));
  tick(1000);
  clock.setSystemTime(Date.now() + 120 * 1000); // time jumps, timers did not fire
  tick(1000);
  assert.strictEqual(label(), "07:59");
  unmount();
});

test("two clocks with different themes keep their own styles", () => {
  render(
    React.createElement("div", null, el({ seconds: 90, dark: true, fontSize: 30 }), el({ seconds: 90 }))
  );
  const [a, b] = [...container.querySelectorAll(".react-simple-flipclock")].map((c) =>
    c.querySelector(".countdown-timer-item")
  );
  assert.strictEqual(a.style.width, "37.5px");
  assert.strictEqual(b.style.width, "18px");
  assert.notStrictEqual(a.style.background, b.style.background);
  unmount();
});

test("changing seconds restarts the countdown", () => {
  render(el({ seconds: 30 }));
  tick(3000);
  render(el({ seconds: 500 }));
  tick(1000);
  assert.strictEqual(label(), "08:20");
  unmount();
});

test("unmounting mid-countdown leaves none of the clock's timers running", () => {
  render(el({ seconds: 100 }));
  tick(2500);
  unmount();
  // React 16.8's scheduler keeps its own fallback timer; only count the clock's
  const ours = Object.values(clock.timers || {}).filter((t) => /tick|start/.test(String(t.func)));
  assert.strictEqual(ours.length, 0);
});

test("className and style reach the root", () => {
  render(el({ seconds: 5, className: "mine", style: { color: "red" } }));
  const node = container.querySelector(".react-simple-flipclock");
  assert.ok(node.classList.contains("mine"));
  assert.strictEqual(node.style.color, "red");
  unmount();
});

// ---- clock mode ----

// Local time, so the test passes in any time zone
const at = (h, m, s, ms = 0) => clock.setSystemTime(new Date(2026, 0, 1, h, m, s, ms).getTime());

test("clock shows the current local time and ticks on the second", () => {
  at(9, 41, 58, 400);
  render(el({ clock: true }));
  assert.strictEqual(label(), "09:41:58");
  assert.strictEqual(shown(), "094158");
  tick(600); // lands on the wall-clock second, not 1s after mount
  assert.strictEqual(label(), "09:41:59");
  tick(1000);
  assert.strictEqual(label(), "09:42:00");
  unmount();
});

test("clock without seconds shows HH:MM and changes on the minute", () => {
  at(23, 59, 30);
  render(el({ clock: true, showSeconds: false }));
  assert.strictEqual(label(), "23:59");
  assert.strictEqual(container.querySelectorAll(".digit-wrapper").length, 4);
  tick(29000);
  assert.strictEqual(label(), "23:59");
  tick(1000);
  assert.strictEqual(label(), "00:00");
  unmount();
});

test("clock server render shows zeros and no browser time", () => {
  const html = renderToString(el({ clock: true }));
  assert.ok(html.includes('aria-label="00:00:00"'));
});

test("unmounting a clock leaves none of its timers running", () => {
  render(el({ clock: true }));
  tick(2500);
  unmount();
  const ours = Object.values(clock.timers || {}).filter((t) => /tick|start/.test(String(t.func)));
  assert.strictEqual(ours.length, 0);
});

test("switching from countdown to clock stops the countdown", () => {
  let done = 0;
  at(12, 0, 0);
  render(el({ seconds: 2, onComplete: () => done++ }));
  render(el({ clock: true }));
  tick(5000);
  assert.strictEqual(done, 0);
  assert.strictEqual(label(), "12:00:05");
  unmount();
});

// ---- flip ----

// The digit each split-flap card has landed on (its static top half)
const flipped = () =>
  [...container.querySelectorAll(".flip-card")]
    .map((card) => card.querySelector(".flip-card-top:not(.flip-card-flap)").textContent)
    .join("");

test("flip counts down on split-flap cards", () => {
  render(el({ seconds: 65, flip: true }));
  assert.strictEqual(container.querySelectorAll(".flip-card").length, 4);
  assert.strictEqual(container.querySelectorAll(".digit-wrapper").length, 0);
  tick(1000);
  assert.strictEqual(flipped(), "0105");
  tick(1000);
  assert.strictEqual(flipped(), "0104");
  assert.strictEqual(label(), "01:04");
  unmount();
});

test("flip turns the old digit's top over to the new one", () => {
  const calls = [];
  const proto = window.HTMLElement.prototype;
  proto.animate = function (keyframes) {
    calls.push({ el: this, keyframes });
    return { cancel() {} };
  };
  try {
    at(9, 41, 59);
    render(el({ clock: true, flip: true, showSeconds: false }));
    calls.length = 0; // the mount itself flips 00:00 to the time
    tick(1000);
    const card = container.querySelectorAll(".flip-card")[3];
    const [fall, land] = calls.filter((c) => card.contains(c.el));
    // Top flap shows the old digit and falls; bottom flap shows the new one and lands
    assert.strictEqual(fall.el.textContent, "1");
    assert.strictEqual(fall.keyframes[1].transform, "rotateX(-90deg)");
    assert.strictEqual(land.el.textContent, "2");
    assert.strictEqual(land.keyframes[1].transform, "rotateX(0deg)");
    // Unchanged cards do not flip
    const still = container.querySelectorAll(".flip-card")[0];
    assert.strictEqual(calls.filter((c) => still.contains(c.el)).length, 0);
  } finally {
    delete proto.animate;
  }
  unmount();
});

test("flip server render is a plain card stack", () => {
  const html = renderToString(el({ seconds: 90, flip: true, dark: true }));
  assert.ok(html.includes("flip-card"));
});

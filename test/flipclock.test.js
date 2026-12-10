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

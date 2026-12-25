const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Page scripts share one global scope, so a function in films.js can replace one the page needs.
// This runs each film page's shared, shorts and film scripts in order, then clicks "Book a call".
// Scripts in site/pages only draw one page's own scenes, so they are left out.
const root = path.join(__dirname, "..");
const pages = ["", "case-studies"].flatMap((dir) => fs.readdirSync(path.join(root, dir))
  .filter((name) => name.endsWith(".html"))
  .map((name) => path.join(dir, name)))
  .filter((page) => fs.readFileSync(path.join(root, page), "utf8").includes("site/films/films.js"));

// A stand-in for any page element: every property and call is accepted and does nothing.
function element(name, opened) {
  const own = { dataset: {}, showModal: () => opened.push(own.id || name), open: false, hidden: false, textContent: "", value: "", clientWidth: 0, clientHeight: 0, length: 0 };
  return new Proxy(function () {}, {
    get(_target, key) {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === Symbol.iterator) return function* () {};
      if (typeof key === "symbol") return undefined;
      return key in own ? own[key] : own[key] = element(`${name}.${key}`, opened);
    },
    set(_target, key, value) { own[key] = value; return true; },
    apply: () => element(`${name}()`, opened),
    construct: () => element(`new ${name}`, opened)
  });
}

function clickBookACall(page) {
  const opened = [];
  const clicks = [];
  const found = new Map();
  const find = (selector) => {
    if (!found.has(selector)) found.set(selector, element(selector, opened));
    return found.get(selector);
  };
  const html = fs.readFileSync(path.join(root, page), "utf8");
  const dials = [...html.matchAll(/class="dial[^>]* data-k="(\w+)"/g)].map(([, k]) => Object.assign(element("dial", opened), { dataset: { k } }));
  const document = {
    documentElement: { dataset: { root: "" }, classList: element("classList", opened), style: element("style", opened) },
    body: { dataset: { page: html.match(/<body[^>]*data-page="([^"]*)"/)?.[1] || "" }, append() {}, classList: element("classList", opened) },
    currentScript: { src: "https://why57.com/site/films/films.js" },
    fonts: element("fonts", opened),
    addEventListener: (type, listener) => { if (type === "click") clicks.push(listener); },
    createElement: (tag) => element(tag, opened),
    getElementById: (id) => id === "home" && !html.includes('id="home"') ? null : find(`#${id}`),
    querySelector: find,
    querySelectorAll: (selector) => selector === ".dial" ? dials : []
  };
  const names = ["IntersectionObserver", "ResizeObserver", "MutationObserver", "Audio", "Image", "Path2D", "getComputedStyle", "fetch", "history", "matchMedia", "localStorage", "sessionStorage", "navigator", "requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "addEventListener", "scrollTo"];
  const context = { document, console, URL, URLSearchParams, performance: { now: () => 0 }, location: new URL(`https://why57.com/${page}`), innerWidth: 0, innerHeight: 0, scrollX: 0, scrollY: 0, devicePixelRatio: 1 };
  for (const name of names) context[name] = element(name, opened);
  context.window = context.self = context;
  vm.createContext(context);

  for (const [, src] of html.matchAll(/<script[^>]* src="([^"?]*site\/(?:site|home|shorts\/shorts|films\/films)\.js)/g)) {
    vm.runInContext(fs.readFileSync(path.join(root, path.dirname(page), src), "utf8"), context, { filename: src });
  }
  const button = { dataset: { call: "" } };
  button.closest = (selector) => selector === "[data-call]" ? button : null;
  opened.length = 0;
  for (const listener of clicks) listener({ target: button, preventDefault() {} });
  return opened;
}

test("Book a call opens the call form on every page with a film", () => {
  assert.equal(pages.length, 5);
  for (const page of pages) assert.deepEqual(clickBookACall(page), ["#call"], page);
});

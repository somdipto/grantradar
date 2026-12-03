// Checks GrantRadar's page actions end to end with a minimal DOM stub. No LLM calls.
// Run: node --test tests/actions.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

class El {
  constructor(tag = "div") {
    this.tag = tag; this.children = []; this.textContent = ""; this.value = "";
    this.listeners = {}; this.href = ""; this.target = ""; this.rel = "";
  }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(t, f) { this.listeners[t] = f; }
  querySelector() { return new El(); }
  set textContentSetter(v) { this.textContent = v; }
}
const ids = ["filter-kind","filter-skill","board-rows","watch-items","watch-count",
  "freshness-note","board-note","about-note","contact-note","watch-note"];
const byId = Object.fromEntries(ids.map((i) => [i, new El()]));
globalThis.document = {
  querySelector: (sel) => byId[sel.replace("#", "")] || new El(),
  getElementById: (id) => byId[id] || null,
  createElement: (tag) => new El(tag),
};
const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

const { App } = await import("../script.js");
const { default: SiteActions } = await import("../site-actions.js");

test("read state returns board, watchlist and facts", () => {
  const s = SiteActions.readState();
  assert.equal(s.opportunities.length, App.OPPORTUNITIES.length);
  assert.deepEqual(s.watchlist, []);
  assert.equal(s.version, 0);
  assert.ok("freshness" in s.facts);
});

test("watch adds, refuses duplicates and unknown ids", () => {
  const r = SiteActions.watch({ id: "name-that-llm" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.watchlist, ["name-that-llm"]);
  assert.equal(SiteActions.watch({ id: "name-that-llm" }).ok, false);
  const bad = SiteActions.watch({ id: "nope" });
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /No opportunity/);
  assert.equal(SiteActions.readState().version, 1);
});

test("watchlist persists through localStorage", () => {
  assert.deepEqual(JSON.parse(store[App.STORE]), ["name-that-llm"]);
});

test("unwatch removes and refuses missing ids", () => {
  const r = SiteActions.unwatch({ id: "name-that-llm" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.watchlist, []);
  assert.equal(SiteActions.unwatch({ id: "name-that-llm" }).ok, false);
  assert.equal(SiteActions.readState().version, 2);
});

test("filters narrow the visible board", () => {
  App.page.filterKind = "competition";
  App.page.filterSkill = "llm";
  const vis = App.page.visibleOpportunities();
  assert.ok(vis.length > 0);
  assert.ok(vis.every((o) => o.kind === "competition" && o.skills.includes("llm")));
});

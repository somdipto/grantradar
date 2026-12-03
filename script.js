// GrantRadar's page: the opportunity board, filters and the watchlist.
// The page's own controls, and the assistant (site-actions.js and site.js), call the
// same methods on App.page, so both follow one set of rules.

/**
 * Runs the GrantRadar page and keeps its state in page memory and localStorage.
 *
 * One instance, App.page, exists per page. Operations check their input first, refuse
 * by returning {ok: false, reason, field} and change nothing then.
 */
export class App {
  /**
   * The tracked opportunities. Snapshot data, verified by Dan Lab's radar.
   * This is the data the assistant reads.
   */
  static OPPORTUNITIES = [
    { id: "ple", name: "Physical-Engineering's Last Exam", kind: "competition", sponsor: "Google / Kaggle", prize: 400000, prizeText: "$400,000", deadline: "2027-01-05", skills: ["llm"], status: "entered", url: "https://www.kaggle.com/competitions/physical-engineerings-last-exam" },
    { id: "name-that-llm", name: "Name That LLM", kind: "competition", sponsor: "Google / Kaggle", prize: 50000, prizeText: "$50,000", deadline: "2027-01-14", skills: ["llm", "ml"], status: "entered", url: "https://www.kaggle.com/competitions/name-that-llm" },
    { id: "santa-2026", name: "Santa 2026 - The Elf Calculator", kind: "competition", sponsor: "Kaggle", prize: 50000, prizeText: "$50,000", deadline: "2027-01-28", skills: ["ml"], status: "entered", url: "https://www.kaggle.com/competitions/santa-2026" },
    { id: "generalist-gaming", name: "Generalist Gaming Agent", kind: "competition", sponsor: "Kaggle", prize: 50000, prizeText: "$50,000", deadline: "2027-03-01", skills: ["llm", "ml"], status: "entered", url: "https://www.kaggle.com/competitions/generalist-gaming-agent" },
    { id: "open-agentic-web", name: "Open Agentic Web Challenge", kind: "competition", sponsor: "Cognizant AI Lab", prize: 10000, prizeText: "$10,000", deadline: "2027-01-11", skills: ["llm", "fullstack"], status: "registered", url: "https://worldwideagenticweb.org/" },
    { id: "codegeist", name: "Codegeist: Agent Era", kind: "competition", sponsor: "Atlassian / Devpost", prize: 120000, prizeText: "$120,000", deadline: "2026-12-22", skills: ["fullstack", "llm"], status: "submitted", url: "https://codegeist.devpost.com/" },
    { id: "apart-threat-intel", name: "Apart Hackathon: Threat Intelligence", kind: "competition", sponsor: "Apart Research", prize: 0, prizeText: "credits + interviews", deadline: "2026-12-04", skills: ["llm"], status: "registered", url: "https://apartresearch.com/" },
    { id: "apart-attribution", name: "Apart Hackathon: Agent Attribution", kind: "competition", sponsor: "Apart Research", prize: 0, prizeText: "credits + interviews", deadline: "2026-12-11", skills: ["llm"], status: "registered", url: "https://apartresearch.com/" },
    { id: "tt-metal-bounties", name: "Tenstorrent tt-metal issue bounties", kind: "bounty", sponsor: "Tenstorrent", prize: 0, prizeText: "varies per issue", deadline: "rolling", skills: ["ml", "fullstack"], status: "watching", url: "https://github.com/tenstorrent/tt-metal/issues?q=label%3Abounty" },
    { id: "mercor-ai", name: "Mercor AI training gigs", kind: "freelance", sponsor: "Mercor", prize: 0, prizeText: "$50-150/hr", deadline: "rolling", skills: ["llm", "fullstack"], status: "watching", url: "https://www.mercor.com/" },
  ];

  /**
   * Facts that only the page's HTML holds, by topic, with the id of the element that
   * holds each one.
   */
  static FACTS = {
    freshness: "freshness-note",
    boardRules: "board-note",
    about: "about-note",
    contact: "contact-note",
    watchPrivacy: "watch-note",
  };

  /** The page object that the page, site-actions.js and site.js share. Set once below. */
  static page = null;

  /** localStorage key for the watchlist. */
  static STORE = "grantradar.watchlist.v1";

  /** Find the page's elements and load the saved watchlist. */
  constructor() {
    const saved = this.loadWatchlist();
    // Watchlist: opportunity id -> saved-at ISO string, in insertion order.
    this.watchlist = new Map(saved);
    // Goes up on every watchlist change.
    this.version = 0;
    this.filterKind = "";
    this.filterSkill = "";
    this.kindField = document.querySelector("#filter-kind");
    this.skillField = document.querySelector("#filter-skill");
    this.rows = document.querySelector("#board-rows");
    this.watchItems = document.querySelector("#watch-items");
    this.watchCount = document.querySelector("#watch-count");
  }

  /** Read the saved watchlist, or start empty. */
  loadWatchlist() {
    try {
      const raw = localStorage.getItem(App.STORE);
      const ids = raw ? JSON.parse(raw) : [];
      return Array.isArray(ids) ? ids.filter((id) => App.byId(id)).map((id) => [id, "saved"]) : [];
    } catch {
      return [];
    }
  }

  /** Persist the watchlist ids. */
  saveWatchlist() {
    localStorage.setItem(App.STORE, JSON.stringify([...this.watchlist.keys()]));
  }

  /**
   * Find one opportunity by id.
   *
   * :param id: The opportunity id.
   * :return: The opportunity, or undefined.
   */
  static byId(id) {
    return App.OPPORTUNITIES.find((o) => o.id === id);
  }

  /**
   * Return the board data, current filters, watchlist and version, plus page facts.
   *
   * :return: The page state as plain JSON data.
   */
  getState() {
    const facts = {};
    for (const [topic, id] of Object.entries(App.FACTS)) {
      const el = document.getElementById(id);
      facts[topic] = el ? el.textContent : "";
    }
    return {
      opportunities: App.OPPORTUNITIES,
      filters: { kind: this.filterKind, skill: this.filterSkill },
      watchlist: [...this.watchlist.keys()],
      version: this.version,
      facts,
    };
  }

  /**
   * Add an opportunity to the watchlist.
   *
   * :param id: The opportunity id.
   * :return: {ok: true} with the watchlist, or {ok: false, reason, field}.
   */
  addToWatchlist(id) {
    const opp = App.byId(id);
    if (!opp) {
      return { ok: false, reason: `No opportunity with id "${id}". Pick one from the board.`, field: "id" };
    }
    if (this.watchlist.has(id)) {
      return { ok: false, reason: `"${opp.name}" is already on the watchlist.`, field: "id" };
    }
    this.watchlist.set(id, new Date().toISOString());
    this.version += 1;
    this.saveWatchlist();
    this.render();
    return { ok: true, watching: opp.name, watchlist: [...this.watchlist.keys()], version: this.version };
  }

  /**
   * Remove an opportunity from the watchlist.
   *
   * :param id: The opportunity id.
   * :return: {ok: true} with the watchlist, or {ok: false, reason, field}.
   */
  removeFromWatchlist(id) {
    const opp = App.byId(id);
    if (!opp) {
      return { ok: false, reason: `No opportunity with id "${id}".`, field: "id" };
    }
    if (!this.watchlist.has(id)) {
      return { ok: false, reason: `"${opp.name}" is not on the watchlist.`, field: "id" };
    }
    this.watchlist.delete(id);
    this.version += 1;
    this.saveWatchlist();
    this.render();
    return { ok: true, removed: opp.name, watchlist: [...this.watchlist.keys()], version: this.version };
  }

  /**
   * Set the board filters from the page's controls.
   *
   * :return: void
   */
  applyFilters() {
    this.filterKind = this.kindField.value;
    this.filterSkill = this.skillField.value;
    this.render();
  }

  /**
   * The filtered board rows.
   *
   * :return: The opportunities matching the current filters.
   */
  visibleOpportunities() {
    return App.OPPORTUNITIES.filter((o) =>
      (this.filterKind === "" || o.kind === this.filterKind) &&
      (this.filterSkill === "" || o.skills.includes(this.filterSkill)));
  }

  /** Redraw the board and the watchlist. */
  render() {
    this.rows.textContent = "";
    for (const o of this.visibleOpportunities()) {
      const tr = document.createElement("tr");
      const cells = [o.name, o.kind, o.prizeText, o.deadline, o.skills.join(", ")];
      for (const text of cells) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      }
      const action = document.createElement("td");
      const btn = document.createElement("button");
      const watching = this.watchlist.has(o.id);
      btn.textContent = watching ? "Unwatch" : "Watch";
      btn.addEventListener("click", () => {
        if (this.watchlist.has(o.id)) { this.removeFromWatchlist(o.id); } else { this.addToWatchlist(o.id); }
      });
      action.appendChild(btn);
      const link = document.createElement("a");
      link.href = o.url;
      link.textContent = "official page";
      link.target = "_blank";
      link.rel = "noopener";
      action.appendChild(link);
      tr.appendChild(action);
      this.rows.appendChild(tr);
    }
    this.watchItems.textContent = "";
    for (const id of this.watchlist.keys()) {
      const o = App.byId(id);
      const li = document.createElement("li");
      li.textContent = `${o.name} - ${o.prizeText}, deadline ${o.deadline} `;
      const btn = document.createElement("button");
      btn.textContent = "Remove";
      btn.addEventListener("click", () => this.removeFromWatchlist(id));
      li.appendChild(btn);
      this.watchItems.appendChild(li);
    }
    this.watchCount.textContent = this.watchlist.size > 0 ? `(${this.watchlist.size})` : "";
  }

  /** Wire the controls and draw the first board. */
  start() {
    this.kindField.addEventListener("change", () => this.applyFilters());
    this.skillField.addEventListener("change", () => this.applyFilters());
    this.render();
  }
}

App.page = new App();
App.page.start();

// ── Station clock: Islamabad time, so visitors can see his working hours ──
// Runs first so nothing later in this file can stop it. Without the script
// the cell keeps its static "UTC+5", which is still true.
const clock = document.querySelector("[data-clock]");
if (clock) {
  // 12-hour clock, e.g. "9:05 PM".
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const tick = () => {
    const now = new Date();
    clock.textContent = format.format(now);
    clock.dateTime = now.toISOString();
  };
  tick();
  setInterval(tick, 15000);
}

const header = document.querySelector(".site-header");
const nav = document.getElementById("primary-nav");
const navToggle = document.getElementById("primary-nav-toggle");
const year = document.getElementById("year");

// Mobile menu.
if (nav && navToggle) {
  const setOpen = (open) => {
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.textContent = open ? "Close" : "Menu";
  };

  navToggle.addEventListener("click", () => {
    setOpen(!nav.classList.contains("is-open"));
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      navToggle.focus();
    }
  });
}

// Show a hairline under the header once the page has scrolled.
if (header) {
  const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

if (year) {
  year.textContent = String(new Date().getFullYear());
}

// Highlight the nav link for the section currently being read.
// Called with the id of the section that has entered view (e.g. "work").
// An id with no matching link (the hero has none) clears the highlight.
// CSS styles `.nav a[aria-current="location"]`.
const sectionLinks = document.querySelectorAll(".nav a");

function updateActiveNav(sectionId) {
  const target = sectionId ? `#${sectionId}` : null;
  for (const link of sectionLinks) {
    if (link.getAttribute("href") === target) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

const trackedSections = document.querySelectorAll("main section");
if (sectionLinks.length && trackedSections.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) updateActiveNav(entry.target.id);
      }
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  for (const section of trackedSections) sectionObserver.observe(section);
}

// ── Scroll-linked motion ───────────────────────────────────
// Each [data-scroll] element gets --p (0 to 1): how far it has travelled
// through its scroll range. CSS turns --p into motion, so scrolling back up
// plays everything in reverse. Ranges, measured against the viewport:
//   enter   – 0 as the element's top enters at the bottom, 1 at 45% from the top
//   through – follows a reading line 60% down the screen, top to bottom
//   exit    – 0 at rest, 1 once the element has scrolled fully away
const scrollTargets = Array.from(document.querySelectorAll("[data-scroll]"));
const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const READING_LINE = 0.6;

const scrollRanges = {
  enter: (rect, vh) => (vh - rect.top) / (vh * 0.55),
  through: (rect, vh) => (vh * READING_LINE - rect.top) / rect.height,
  exit: (rect) => -rect.top / rect.height,
};

const timelineEntries = document.querySelectorAll(".timeline-entry");
if (!motionOK) {
  // Reduced motion: show the career rail complete rather than tracking scroll.
  for (const entry of timelineEntries) entry.classList.add("is-reached");
}
let scrollFrame = 0;

function updateScrollMotion() {
  scrollFrame = 0;
  const vh = window.innerHeight;
  const root = document.documentElement;
  const maxScroll = root.scrollHeight - vh;
  root.style.setProperty("--page-p", maxScroll > 0 ? (window.scrollY / maxScroll).toFixed(4) : "0");

  if (!motionOK) return;

  for (const el of scrollTargets) {
    const rect = el.getBoundingClientRect();
    // Skip work for elements well outside the viewport.
    if (rect.bottom < -vh || rect.top > vh * 2) continue;
    const p = Math.min(Math.max(scrollRanges[el.dataset.scroll](rect, vh), 0), 1);
    el.style.setProperty("--p", p.toFixed(4));
  }

  for (const entry of timelineEntries) {
    entry.classList.toggle("is-reached", entry.getBoundingClientRect().top < vh * READING_LINE);
  }
}

const requestScrollUpdate = () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollMotion);
};

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate);
updateScrollMotion();

// ── Project drawings: run their CSS loops only while on screen ──
const projectVisuals = document.querySelectorAll(".project-visual");
if (projectVisuals.length) {
  const visualObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("is-playing", entry.isIntersecting);
      }
    },
    { threshold: 0.2 }
  );
  for (const visual of projectVisuals) visualObserver.observe(visual);
}

// ── "In practice" film ─────────────────────────────────────
// A looping replay of a question moving through the assistant.
// Sample questions and data only; the page labels it as illustrative.
// What changes between the two kinds of question.
const filmModes = {
  data: { steps: ["Understand", "Write SQL", "Run query", "Explain"], code: "SQL", result: "Result" },
  hr: { steps: ["Understand", "Query records", "Search policy", "Explain"], code: "HR records", result: "Policy" },
};

const filmEpisodes = [
  {
    mode: "data",
    question: "Which regions missed their sales target last quarter?",
    sql: [
      "SELECT region,",
      "  ROUND(100.0 * SUM(revenue)",
      "    / SUM(target)) AS pct",
      "FROM sales.quarterly",
      "WHERE quarter = '2026-Q3'",
      "GROUP BY region",
      "ORDER BY pct;",
    ],
    bars: [["North", 88], ["Central", 94], ["South", 103], ["East", 109]],
    max: 120,
    target: 100,
    unit: "%",
    answer: "Two regions missed target: North reached 88% and Central 94%.",
  },
  {
    mode: "hr",
    question: "How much annual leave do I have left, and can it carry over?",
    sql: [
      "SELECT entitled, used,",
      "  entitled - used AS remaining",
      "FROM hr.leave_balance",
      "WHERE employee_id = :me",
      "  AND year = 2026;",
    ],
    source: "Leave policy, section 4.2",
    excerpt: "Up to 5 unused days carry into the next year and must be taken by 31 March.",
    answer: "You have 9 days left. Up to 5 carry over, to be used by 31 March.",
  },
  {
    mode: "data",
    question: "Which business lines grew fastest year over year?",
    sql: [
      "SELECT business_line,",
      "  ROUND(100.0 * (rev_2026",
      "    - rev_2025) / rev_2025) AS growth",
      "FROM finance.revenue_by_line",
      "ORDER BY growth DESC",
      "LIMIT 4;",
    ],
    bars: [["Retail", 21], ["Logistics", 14], ["Energy", 9], ["Foods", 6]],
    max: 25,
    unit: "%",
    answer: "Retail grew fastest at 21%, ahead of Logistics at 14%.",
  },
];

// ── Shared playback for the looping panels (the film) ──
// Returns a tween() clock that only advances while the panel is on screen,
// the tab is visible, and the viewer hasn't pressed Pause. While it can't
// advance it sleeps on a promise instead of spinning animation frames;
// anything that might let it run again calls wake().
// Pressing Pause snaps the panel to its finished frame (onPause) and cancels
// whatever was mid-flight: the running tween throws RESTART, the panel's loop
// catches it, and Play starts that episode again from the top.
const RESTART = Symbol("restart");

function createPlayback(root, toggle, toggleLabel, onPause) {
  let userPaused = false;
  let generation = 0;
  let onScreen = false;
  let resolveWake = null;
  const isRunning = () => !userPaused && onScreen && !document.hidden;
  const waitForWake = () => new Promise((resolve) => (resolveWake = resolve));
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  const wake = () => {
    if (resolveWake && isRunning()) {
      resolveWake();
      resolveWake = null;
    }
  };

  document.addEventListener("visibilitychange", wake);

  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      wake();
    },
    { threshold: 0.3 }
  ).observe(root);

  if (toggle) {
    toggle.addEventListener("click", () => {
      userPaused = !userPaused;
      root.classList.toggle("is-paused", userPaused);
      if (userPaused) {
        generation++;
        // Release a sleeping tween so it can notice the cancel and unwind.
        if (resolveWake) {
          resolveWake();
          resolveWake = null;
        }
        if (onPause) onPause();
      }
      toggle.textContent = userPaused ? "Play" : "Pause";
      toggle.setAttribute("aria-label", `${userPaused ? "Play" : "Pause"} ${toggleLabel}`);
      wake();
    });
  }

  async function tween(duration, onFrame) {
    const started = generation;
    let elapsed = 0;
    let last = performance.now();
    while (elapsed < duration) {
      if (!isRunning()) {
        await waitForWake();
        if (started !== generation) throw RESTART;
        last = performance.now();
        continue;
      }
      await nextFrame();
      if (started !== generation) throw RESTART;
      const now = performance.now();
      elapsed += Math.min(now - last, 64);
      last = now;
      if (onFrame) onFrame(Math.min(elapsed / duration, 1));
    }
  }

  // Resolves once the panel is on screen and playing. Callers wait here before
  // clearing the finished frame, so nobody sees an empty panel while it is
  // below the fold, in a background tab or paused before the first frame.
  async function ready() {
    while (!isRunning()) await waitForWake();
  }

  // Cancels whatever is mid-flight so the panel's loop starts over.
  const restart = () => {
    generation++;
    if (resolveWake) {
      resolveWake();
      resolveWake = null;
    }
  };

  return { tween, ready, restart };
}

const film = document.querySelector("[data-film]");
if (film) runFilm(film, filmEpisodes);

function runFilm(root, episodes) {
  const stage = root.querySelector(".film-stage");
  const question = root.querySelector(".film-question-text");
  const nodes = Array.from(root.querySelectorAll(".film-node"));
  const trackFill = root.querySelector(".film-track-fill");
  const sql = root.querySelector(".film-sql");
  const bars = root.querySelector(".film-bars");
  const answer = root.querySelector(".film-answer");
  const toggle = root.querySelector(".film-toggle");
  const codeLabel = root.querySelector("[data-code-label]");
  const resultLabel = root.querySelector("[data-result-label]");
  const policy = root.querySelector(".film-policy");
  const source = root.querySelector(".film-source");
  const excerpt = root.querySelector(".film-excerpt");
  const tabs = Array.from(root.querySelectorAll(".film-tab"));
  let current = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const typeText = (el, text, msPerChar) =>
    tween(text.length * msPerChar, (t) => {
      el.textContent = text.slice(0, Math.round(t * text.length));
    });

  const escapeHtml = (s) =>
    s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const SQL_KEYWORDS = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|LIMIT|AS|DESC|SUM|ROUND|AND)\b/g;
  const highlight = (line) => escapeHtml(line).replace(SQL_KEYWORDS, '<span class="film-kw">$1</span>');

  function setStep(index) {
    nodes.forEach((node, i) => {
      node.classList.toggle("is-done", i < index);
      node.classList.toggle("is-active", i === index);
    });
  }

  const setProgress = (p) => {
    trackFill.style.transform = `scaleX(${p})`;
  };

  async function advanceTo(index) {
    const span = nodes.length - 1;
    if (index > 0) {
      const from = (index - 1) / span;
      const to = index / span;
      await tween(500, (t) => setProgress(from + (to - from) * easeOut(t)));
    }
    setStep(index);
  }

  function buildBars(episode) {
    bars.textContent = "";
    return (episode.bars || []).map(([label, value]) => {
      const row = document.createElement("div");
      row.className = "film-bar";
      if (episode.target && value < episode.target) row.classList.add("is-miss");

      const name = document.createElement("span");
      name.textContent = label;
      const track = document.createElement("span");
      track.className = "film-bar-track";
      const fill = document.createElement("span");
      fill.className = "film-bar-fill";
      track.append(fill);
      if (episode.target) {
        const marker = document.createElement("span");
        marker.className = "film-bar-target";
        marker.style.left = `${(episode.target / episode.max) * 100}%`;
        track.append(marker);
      }
      const amount = document.createElement("span");
      amount.className = "film-bar-value";

      row.append(name, track, amount);
      bars.append(row);
      return { value, fill, amount };
    });
  }

  function drawBars(rows, episode, t) {
    for (const row of rows) {
      const shown = row.value * t;
      row.fill.style.width = `${(shown / episode.max) * 100}%`;
      row.amount.textContent = t > 0 ? `${Math.round(shown)}${episode.unit}` : "";
    }
  }

  // Labels, steps, right-hand panel and tabs follow the kind of question.
  function setMode(episode) {
    const mode = filmModes[episode.mode];
    nodes.forEach((node, i) => (node.textContent = mode.steps[i]));
    codeLabel.textContent = mode.code;
    resultLabel.textContent = mode.result;
    bars.hidden = episode.mode !== "data";
    policy.hidden = episode.mode !== "hr";
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.mode === episode.mode));
  }

  function reset(episode) {
    setMode(episode);
    source.textContent = "";
    excerpt.textContent = "";
    question.textContent = "";
    sql.textContent = "";
    answer.textContent = "";
    setStep(-1);
    setProgress(0);
    const rows = buildBars(episode);
    drawBars(rows, episode, 0);
    return rows;
  }

  async function typeSql(lines) {
    for (const line of lines) {
      const row = document.createElement("span");
      row.className = "film-sql-line";
      sql.append(row);
      await typeText(row, line, 16);
      row.innerHTML = highlight(line);
    }
  }

  async function play() {
    await ready();
    // Read after waiting: a tab may have changed the choice while paused.
    const episode = episodes[current];
    const rows = reset(episode);
    stage.classList.remove("is-fading");
    await tween(400);

    await advanceTo(0);
    await typeText(question, episode.question, 42);
    await tween(700);

    await advanceTo(1);
    await typeSql(episode.sql);
    await tween(500);

    await advanceTo(2);
    if (episode.mode === "hr") {
      source.textContent = episode.source;
      await typeText(excerpt, episode.excerpt, 18);
    } else {
      await tween(1200, (t) => drawBars(rows, episode, easeOut(t)));
    }
    await tween(400);

    await advanceTo(3);
    await typeText(answer, episode.answer, 28);
    setStep(nodes.length);
    await tween(3800);

    stage.classList.add("is-fading");
    await tween(600);
  }

  // One finished frame: what visitors see before the film starts, while it is
  // off screen, and for good when motion is reduced.
  function showFinished() {
    const episode = episodes[current];
    const rows = reset(episode);
    question.textContent = episode.question;
    sql.innerHTML = episode.sql.map((line) => `<span class="film-sql-line">${highlight(line)}</span>`).join("");
    drawBars(rows, episode, 1);
    source.textContent = episode.source || "";
    excerpt.textContent = episode.excerpt || "";
    answer.textContent = episode.answer;
    setStep(nodes.length);
    setProgress(1);
  }

  showFinished();

  // A tab jumps to that kind of question. restart is absent under reduced motion,
  // where the chosen example just shows its finished frame.
  let restart = null;
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      current = episodes.findIndex((episode) => episode.mode === tab.dataset.mode);
      stage.classList.remove("is-fading");
      showFinished();
      if (restart) restart();
    });
  }

  // Reduced motion: keep the finished frame and show no controls.
  if (reduceMotion) {
    toggle.hidden = true;
    return;
  }

  const playback = createPlayback(root, toggle, "the example animation", () => {
    showFinished();
    stage.classList.remove("is-fading");
  });
  const { tween, ready } = playback;
  restart = playback.restart;

  (async () => {
    for (;;) {
      try {
        await play();
        current = (current + 1) % episodes.length;
      } catch (error) {
        // Pause snapped to the finished frame; Play replays this episode.
        if (error !== RESTART) throw error;
      }
    }
  })();
}

// ── Copy chips: copy the email address in one click ──
// Hidden in the HTML so they only appear when the script can run them.
const copyStatus = document.querySelector("[data-copy-status]");
for (const chip of document.querySelectorAll("[data-copy]")) {
  if (!navigator.clipboard) continue;
  chip.hidden = false;
  let resetTimer = 0;
  chip.addEventListener("click", async () => {
    let message = "Copied";
    try {
      await navigator.clipboard.writeText(chip.dataset.copy);
    } catch {
      message = "Copy failed";
    }
    chip.textContent = message;
    if (copyStatus) copyStatus.textContent = message === "Copied" ? "Email address copied" : "Could not copy the email address";
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      chip.textContent = "Copy";
    }, 1800);
  });
}

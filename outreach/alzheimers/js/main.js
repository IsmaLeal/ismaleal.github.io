/* The page: four stages (sections of ../outreach.css), the time line of each simulation,
   the chart, the region card, and the language. Files: model.js (the equations), brain.js (the 3D
   drawing), cortex.js (the surface behind it), names.js (the region names), texts.js (the words). */
import { T } from "./texts.js";
import { Brain } from "./brain.js";
import { Cortex } from "./cortex.js";
import { REGION_LINES, regionName } from "./names.js";
import { DT, TMAX, laplacian, simulate } from "./model.js";

const STAGES = ["s0", "s1", "s2", "s3"];
const RAMP_SECONDS = 12;                              // one full run of the model, as watched
const SEED_BRAAK_I = [26, 67];                        // regions 27 and 68 of his data (transentorhinal)
const STAGE_ORDER = ["II", "III", "IV", "V", "VI"];   // his Braak groups, without "rest of brain"
const STAGE_COLOURS = ["#FEAC9E", "#9BD69C", "#E1AFED", "#CDC87A", "#8FB8DE"];

let lang = "es";
let regions = [];
let links = [];
let L = null;
let volumes = null;
let marks2 = null;
let active = 0;
let seed1 = null;
let clearance3 = true;
let brain0; let brain1; let brain2; let brain3; let chart2;
let tl1; let tl2; let tl3;
const runs = new Map();                               // simulations, keyed by seeds and clearance

function tr(key) {
  return T[lang][key] || "";
}

function numberText(x, digits = 2) {
  return x.toLocaleString(lang === "es" ? "es-ES" : "en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function run(seeds, withClearance) {
  const key = `${seeds.join(",")}|${withClearance}`;
  if (!runs.has(key)) runs.set(key, simulate(L, volumes, seeds, withClearance));
  return runs.get(key);
}

/* ---- the region card: the name of a region, and one line where the report supports it ---- */
const card = document.getElementById("rcard");

function showCard(index, x, y, touch = false) {
  if (index === null) { hideCard(); return; }
  const region = regions[index];
  document.getElementById("rn").textContent = regionName(region, lang);
  const line = REGION_LINES[region.id];
  document.getElementById("rl").textContent = line ? line[lang] : "";
  card.hidden = false;
  // beside the pointer, kept on screen; above it when there is no room below; a finger hides what is
  // under it, so after a touch the card goes above
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const left = Math.max(8, Math.min(touch ? x - w / 2 : x + 16, window.innerWidth - w - 8));
  let top = touch ? y - h - 34 : y + 18;
  if (top + h > window.innerHeight - 8) top = y - h - 18;
  card.style.left = `${left}px`;
  card.style.top = `${Math.max(8, top)}px`;
}

function hideCard() {
  card.hidden = true;
}

/* The time line of one stage: a slider, a play button and the model time. `onFrame(k)` draws frame k. */
function timeline(ids, onFrame) {
  const ui = {
    slider: document.getElementById(ids.slide),
    time: document.getElementById(ids.time),
    play: document.getElementById(ids.play),
  };
  const state = { frames: 1000, k: 0, playing: false, last: 0 };

  function paint() {
    ui.slider.max = String(state.frames - 1);
    ui.slider.value = String(Math.round(state.k));
    ui.time.textContent = numberText(Math.round(state.k) * DT, 1);
    ui.play.textContent = state.playing ? tr("pause") : tr("play");
    ui.play.setAttribute("aria-pressed", state.playing ? "true" : "false");
    onFrame(Math.round(state.k));
  }

  function tick(now) {
    if (!state.playing) return;
    state.k += ((now - state.last) / 1000) * ((state.frames - 1) / RAMP_SECONDS);
    state.last = now;
    if (state.k >= state.frames - 1) {
      state.k = state.frames - 1;
      state.playing = false;
    }
    paint();
    if (state.playing) requestAnimationFrame(tick);
  }

  // from the start when the run is over, or when asked to (a seed was just chosen)
  function start(fromStart) {
    if (fromStart || state.k >= state.frames - 1) state.k = 0;
    state.playing = true;
    state.last = performance.now();
    paint();
    requestAnimationFrame(tick);
  }

  ui.slider.addEventListener("input", () => {
    state.playing = false;
    state.k = Number(ui.slider.value);
    paint();
  });
  ui.play.addEventListener("click", () => {
    if (state.playing) { state.playing = false; paint(); } else start(false);
  });

  return {
    start(fromStart) { start(fromStart); },
    pause() { state.playing = false; paint(); },
    reset() { state.k = 0; state.playing = false; paint(); },
    refresh: paint,
  };
}

/* The chart of stage 2: mean concentration per Braak stage over model time, and a mark where
   the median region of each stage reaches 0.1. */
function makeChart(canvas) {
  const ctx = canvas.getContext("2d");
  return {
    draw(k) {
      const dpr = window.devicePixelRatio || 1;
      const box = canvas.getBoundingClientRect();
      const w = Math.max(10, Math.round(box.width));
      const h = Math.max(10, Math.round(box.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const pad = { l: 46, r: 24, t: 30, b: 24 };
      const pw = w - pad.l - pad.r;
      const ph = h - pad.t - pad.b;
      const yMax = 0.4;
      const x = (time) => pad.l + (time / TMAX) * pw;
      const y = (v) => pad.t + ph - (v / yMax) * ph;
      ctx.font = `${Math.max(11, Math.round(h / 14))}px "Berenis ADF Pro", Georgia, serif`;
      ctx.strokeStyle = "rgba(244,239,230,0.2)";
      ctx.lineWidth = 1;
      ctx.fillStyle = "rgba(244,239,230,0.8)";
      for (const v of [0, 0.1, 0.2, 0.3, 0.4]) {
        ctx.beginPath(); ctx.moveTo(pad.l, y(v)); ctx.lineTo(w - pad.r, y(v)); ctx.stroke();
        ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText(numberText(v, 1), pad.l - 6, y(v));
      }
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      for (const time of [0, 25, 50, 75, 100]) ctx.fillText(String(time), x(time), h - pad.b + 6);
      const { c, t } = run(SEED_BRAAK_I, true);
      // legend: the colour of each stage, along the top of the chart
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      STAGE_ORDER.forEach((stage, s) => {
        const lx = pad.l + s * (pw / STAGE_ORDER.length);
        ctx.fillStyle = STAGE_COLOURS[s];
        ctx.fillText(`${stage}`, lx, 4);
      });
      STAGE_ORDER.forEach((stage, s) => {
        const members = [];
        regions.forEach((r, i) => { if (r.braak === stage) members.push(i); });
        ctx.strokeStyle = STAGE_COLOURS[s];
        ctx.fillStyle = STAGE_COLOURS[s];
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let frame = 0; frame <= k; frame += 1) {
          let sum = 0;
          for (const i of members) sum += c[frame][i];
          const v = sum / members.length;
          if (frame === 0) ctx.moveTo(x(t[frame]), y(v)); else ctx.lineTo(x(t[frame]), y(v));
        }
        ctx.stroke();
        if (marks2 && marks2[stage] !== null && marks2[stage] <= t[k]) {
          const mx = x(marks2[stage]);
          ctx.beginPath(); ctx.moveTo(mx, y(0.1) - 8); ctx.lineTo(mx, y(0.1) + 8); ctx.stroke();
        }
      });
    },
  };
}

/* For each Braak stage: the median, over its regions (seeds excluded), of the first model time at which
   the region's concentration reaches 0.1. Same run as the chart. */
function computeMarks() {
  const { c, t } = run(SEED_BRAAK_I, true);
  const out = {};
  for (const stage of STAGE_ORDER) {
    const times = [];
    regions.forEach((r, i) => {
      if (r.braak !== stage || SEED_BRAAK_I.includes(i)) return;
      for (let k = 0; k < c.length; k += 1) {
        if (c[k][i] >= 0.1) { times.push(t[k]); break; }
      }
    });
    times.sort((a, b) => a - b);
    const m = times.length;
    out[stage] = m === 0 ? null : (m % 2 ? times[(m - 1) / 2] : (times[m / 2 - 1] + times[m / 2]) / 2);
  }
  return out;
}

/* ---- stage activity: a stage runs only while it is on screen ---- */
function enter(index) {
  if (index === 0) brain0.draw();
  if (index === 1) { tl1.refresh(); brain1.draw(); }
  if (index === 2) { tl2.start(true); }
  if (index === 3) { tl3.refresh(); }
}

function leave(index) {
  if (index === 1) tl1.pause();
  if (index === 2) tl2.pause();
  if (index === 3) tl3.pause();
}

function setActive(index) {
  if (index === active) return;
  leave(active);
  hideCard();
  active = index;
  document.querySelectorAll("#dots button").forEach((b, i) => b.setAttribute("aria-current", i === index ? "true" : "false"));
  document.getElementById("next").hidden = index === STAGES.length - 1;
  enter(index);
}

function refreshAll() {
  brain0.draw();
  brain1.draw();
  chart2.draw(0);
  tl1.refresh();
  tl2.refresh();
  tl3.refresh();
  document.getElementById("s1name").textContent = seed1 === null ? tr("s1none") : regionName(regions[seed1], lang);
  for (const b of [document.getElementById("s3on"), document.getElementById("s3off")]) {
    const on = b.id === "s3on";
    b.setAttribute("aria-pressed", on === clearance3 ? "true" : "false");
    b.classList.toggle("quiet", on !== clearance3);
  }
  document.getElementById("s1cap").textContent = seed1 === null ? tr("s1cap0") : tr("s1cap1");
}

function applyLang() {
  hideCard();
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = tr(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", tr(el.dataset.i18nLabel));
  for (const b of document.querySelectorAll(".lang button")) {
    b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
  }
  document.title = lang === "es"
    ? "Cómo podría viajar el Alzheimer por el cerebro | Isma Leal"
    : "How Alzheimer's might travel through the brain | Isma Leal";
  refreshAll();
}

async function start() {
  const base = new URL(".", import.meta.url);
  const [regionsJson, connJson] = await Promise.all([
    fetch(new URL("../data/regions.json", base)).then((r) => r.json()),
    fetch(new URL("../data/connectivity.json", base)).then((r) => r.json()),
  ]);
  regions = regionsJson;
  const A = connJson.A2;
  volumes = regions.map((r) => r.volume);
  L = laplacian(A);
  for (let i = 0; i < A.length; i += 1) {
    for (let j = i + 1; j < A.length; j += 1) {
      if (A[i][j] > 0) links.push([i, j, A[i][j]]);
    }
  }
  marks2 = computeMarks();

  // the region card follows the mouse over a region, and a tap on a region shows it too
  const onHover = (i, x, y) => showCard(i, x, y);
  brain0 = new Brain(document.getElementById("c0"), regions, links, { onHover, onTap: showCard, onTurn: hideCard });
  brain1 = new Brain(document.getElementById("c1"), regions, links, {
    onHover,
    onTurn: hideCard,
    onTap(i, x, y, touch) {
      if (i === null) { hideCard(); return; }
      seed1 = i;
      brain1.selected = i;
      tl1.reset();
      tl1.start(true);
      refreshAll();
      showCard(i, x, y, touch);
    },
  });
  brain2 = new Brain(document.getElementById("c2"), regions, links, { zoomable: true });
  brain3 = new Brain(document.getElementById("c3"), regions, links, { onHover, onTap: showCard, onTurn: hideCard });
  chart2 = makeChart(document.getElementById("c2chart"));
  const brains = [brain0, brain1, brain2, brain3];

  tl1 = timeline({ slide: "s1slide", time: "s1time", play: "s1play" }, (k) => {
    brain1.conc = seed1 === null ? null : run([seed1], true).c[k];
    brain1.draw();
  });
  tl2 = timeline({ slide: "s2slide", time: "s2time", play: "s2play" }, (k) => {
    brain2.conc = run(SEED_BRAAK_I, true).c[k];
    brain2.draw();
    chart2.draw(k);
  });
  tl3 = timeline({ slide: "s3slide", time: "s3time", play: "s3play" }, (k) => {
    const { c } = run(SEED_BRAAK_I, clearance3);
    brain3.conc = c[k];
    brain3.draw();
    const mean = c[k].reduce((s, v) => s + v, 0) / c[k].length;
    const final = c[c.length - 1].reduce((s, v) => s + v, 0) / c[c.length - 1].length;
    document.getElementById("s3read").textContent = `${tr("s3now")}: ${numberText(mean)} · ${tr("s3final")}: ${numberText(final)}`;
  });

  // the + − reset buttons of each figure: data-brain names the figure, data-zoom the action
  for (const b of document.querySelectorAll(".zoom button")) {
    b.addEventListener("click", () => {
      const brain = brains[Number(b.closest(".zoom").dataset.brain)];
      const action = b.dataset.zoom;
      if (action === "reset") brain.resetZoom();
      else brain.zoomBy(action === "in" ? 1.25 : 0.8);
    });
  }

  // dots and arrow
  const dots = document.getElementById("dots");
  STAGES.forEach((id, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `${i + 1}`);
    b.addEventListener("click", () => document.getElementById(id).scrollIntoView({ behavior: "smooth" }));
    li.appendChild(b);
    dots.appendChild(li);
  });
  document.getElementById("next").addEventListener("click", () => {
    const id = STAGES[Math.min(STAGES.length - 1, active + 1)];
    document.getElementById(id).scrollIntoView({ behavior: "smooth" });
  });

  // which stage is on screen: the one that fills most of the deck
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio > 0.6) setActive(STAGES.indexOf(entry.target.id));
    }
  }, { root: document.getElementById("deck"), threshold: [0.6] });
  for (const id of STAGES) observer.observe(document.getElementById(id));

  for (const b of document.querySelectorAll(".lang button")) {
    b.addEventListener("click", () => { lang = b.dataset.lang; applyLang(); });
  }
  document.getElementById("s3on").addEventListener("click", () => { clearance3 = true; tl3.refresh(); refreshAll(); });
  document.getElementById("s3off").addEventListener("click", () => { clearance3 = false; tl3.refresh(); refreshAll(); });
  window.addEventListener("resize", () => { hideCard(); refreshAll(); });

  applyLang();
  setActive(0);

  // the surface of the brain comes last: the page works without it
  const cortex = new Cortex(await fetch(new URL("../data/cortex.bin", base)).then((r) => {
    if (!r.ok) throw new Error(`cortex.bin: ${r.status}`);
    return r.arrayBuffer();
  }));
  for (const brain of brains) {
    brain.cortex = cortex;
    brain.draw();
  }
}

start().catch((error) => {
  console.error(error);
});

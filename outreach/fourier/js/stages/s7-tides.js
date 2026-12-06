/* OFF THE PAGE FOR NOW. Nothing loads this file. The ids s7 and c7 below now belong to the
   stage about headphones (s7-cancelling.js): give this stage other ids. To put the stage back:
   1. in js/main.js, add   import setupTides from './stages/s7-tides.js';   and   s7: setupTides(),
   2. in index.html, before the section of the video, add:

  <section class="stage" id="s7" aria-labelledby="s7h">
    <div class="txt">
      <h2 id="s7h"><span class="num">7</span><span data-i18n="s7h"></span></h2>
      <p data-i18n="s7p1"></p>
      <p class="key on" data-i18n="s7k"></p>
      <div class="eq" id="s7eq"></div>
    </div>
    <div class="fig">
      <div class="cv"><canvas id="c7" role="img" aria-label="Tres senos y su suma, la marea, con su predicción"></canvas></div>
      <div class="ctl" id="s7ctl">
        <label><input type="checkbox" id="s7m1" checked> <span data-i18n="moon"></span></label>
        <label><input type="checkbox" id="s7m2" checked> <span data-i18n="sun"></span></label>
        <label><input type="checkbox" id="s7m3" checked> <span data-i18n="rest"></span></label>
        <label><span data-i18n="today"></span> <input type="range" id="s7t" min="0" max="60" step="0.01" value="5" aria-label="día"></label>
        <button type="button" id="s7run" aria-pressed="false" data-i18n="advance"></button>
      </div>
    </div>
  </section>

   The texts of the stage are still in js/texts.js, under "Stage 7 · tides". */

/* Stage 7 · tides: three sines and their sum.
   Each cause of the tide (Moon, Sun, the rest) is a pure sine; the tide is their sum.
   The figure shows the three, and below them the sum: solid up to today, faint after it (the prediction).
   Periods and amplitudes as in the "mareas" animation; the three start in phase. */
import { TAU } from '../math.js';
import { COLOR, openCanvas, clear, stroke, penCurve, pencilLine, label, axes } from '../draw.js';
import { byId, renderMath, setHighlighted, setPressed } from '../dom.js';
import { t, setText } from '../i18n.js';

/* The causes. textKey: the name, in texts.js; period in hours; amplitude relative to the Moon's. */
const CAUSES = [
  { textKey: 'moon', checkboxId: 's7m1', period: 12.42, amplitude: 1, color: COLOR.a1 },
  { textKey: 'sun', checkboxId: 's7m2', period: 12.00, amplitude: 0.46, color: COLOR.a2 },
  { textKey: 'rest', checkboxId: 's7m3', period: 25.82, amplitude: 0.42, color: COLOR.a3 },
];
const LARGEST_TIDE = 1.9;       // a little above the sum of the amplitudes: the scale of the graph
const DAYS_BEFORE_TODAY = 4;    // the figure shows from 4 days ago…
const DAYS_AFTER_TODAY = 8;     // …to 8 days ahead
const LAST_DAY = 60;            // right end of the "today" slider (see index.html)
const DAYS_PER_SECOND = 0.8;    // how fast today advances while running
const HOURS_PER_DAY = 24;

function tideOf(cause, hours) {
  return cause.amplitude * Math.cos(TAU * hours / cause.period);
}

export default function setup() {
  const view = openCanvas('c7');
  const { ctx } = view;

  const checkboxes = CAUSES.map((cause) => byId(cause.checkboxId));
  const todaySlider = byId('s7t');
  const runButton = byId('s7run');

  let running = false;   // is today advancing on its own?

  /* ---------- controls ---------- */

  function showRunButton() {
    setPressed(runButton, running);
    setText(runButton, running ? 'halt' : 'advance');
  }

  runButton.addEventListener('click', () => {
    setHighlighted(runButton, false);
    running = !running;
    showRunButton();
  });

  function advanceToday(dt) {
    let day = parseFloat(todaySlider.value) + dt * DAYS_PER_SECOND;
    if (day > LAST_DAY) day = 0;
    todaySlider.value = day;
  }

  /* ---------- drawing ---------- */

  /* One row per cause: its name, its period and its sine. An unticked cause is greyed out. */
  function drawCauses(layout) {
    const { left, right, top, rowHeight, dayAt } = layout;
    const waveHeight = rowHeight * 0.36;
    CAUSES.forEach((cause, i) => {
      const middle = top + rowHeight * (i + 0.5);
      const ticked = checkboxes[i].checked;
      pencilLine(ctx, left, middle, right, middle, COLOR.ink, 0.3);
      label(ctx, t(cause.textKey), 4, middle - 2, {
        size: 13, color: cause.color, alpha: ticked ? 0.95 : 0.35,
      });
      label(ctx, `${cause.period.toFixed(2)} h`, 4, middle + 13, { size: 11, alpha: ticked ? 0.7 : 0.3 });
      if (!ticked) return;
      const curveY = (x) => {
        const hours = dayAt(x) * HOURS_PER_DAY;
        return middle - waveHeight * tideOf(cause, hours) / CAUSES[0].amplitude;
      };
      penCurve(ctx, left, right, curveY, cause.color, 2.2, 1, 1.5);
    });
  }

  /* The tide: the sum of the ticked causes. Solid before today (measured), faint after (predicted). */
  function drawTide(layout) {
    const { left, right, graphY, graphHeight, todayX, dayAt } = layout;
    axes(ctx, left, graphY, right + 6, graphHeight * 1.2, graphHeight * 1.15, t('days'), t('tide'));

    const tideY = (x) => {
      const hours = dayAt(x) * HOURS_PER_DAY;
      let sum = 0;
      CAUSES.forEach((cause, i) => {
        if (checkboxes[i].checked) sum += tideOf(cause, hours);
      });
      return graphY - graphHeight * sum / LARGEST_TIDE;
    };
    penCurve(ctx, left, todayX, tideY, COLOR.curve, 3.2, 1, 1.5);
    penCurve(ctx, todayX, right, tideY, COLOR.curve, 3.2, 0.42, 1.5);

    label(ctx, `${t('predicted')} →`, Math.min(right, todayX + 12), graphY - graphHeight * 1.15, {
      size: 13, alpha: 0.7, italic: true,
    });
    label(ctx, t('sum'), 4, graphY, { size: 13, color: COLOR.curve });
  }

  /* A tick per day on the time axis, and the number of every second day. */
  function drawDayTicks(layout) {
    const { left, graphY, firstDay, lastDay, xOfDay } = layout;
    for (let day = Math.ceil(firstDay); day <= lastDay; day++) {
      const x = xOfDay(day);
      if (x < left + 4) continue;   // would sit on the vertical axis
      stroke(ctx, { color: COLOR.ink, alpha: 0.6 }, () => {
        ctx.moveTo(x, graphY - 3);
        ctx.lineTo(x, graphY + 3);
      });
      if (day % 2 === 0) label(ctx, `${day}`, x, graphY + 16, { size: 11, align: 'center', alpha: 0.55 });
    }
  }

  function draw(dt) {
    const { width, height } = view;
    clear(view);
    if (running) advanceToday(dt);

    // the figure shows a window of days around today; x runs over it from left to right
    const today = parseFloat(todaySlider.value);
    const firstDay = today - DAYS_BEFORE_TODAY;
    const lastDay = today + DAYS_AFTER_TODAY;
    const left = 92;   // room for the names of the causes
    const right = width - 24;
    const xOfDay = (day) => left + (right - left) * (day - firstDay) / (lastDay - firstDay);
    const dayAt = (x) => firstDay + (lastDay - firstDay) * (x - left) / (right - left);

    // the three causes on top, the tide in what is left
    const top = 6;
    const rowHeight = height * 0.13;
    const graphSpace = height - top - rowHeight * 3 - 26;
    const layout = {
      left,
      right,
      top,
      rowHeight,
      firstDay,
      lastDay,
      xOfDay,
      dayAt,
      todayX: xOfDay(today),
      graphY: top + rowHeight * 3 + graphSpace / 2,
      graphHeight: graphSpace * 0.4,
    };

    drawCauses(layout);
    pencilLine(ctx, layout.todayX, top, layout.todayX, height - 20, COLOR.ink, 0.55);
    drawTide(layout);
    label(ctx, t('today'), layout.todayX, height - 6, { size: 13, align: 'center', alpha: 0.85 });
    drawDayTicks(layout);
  }

  /* ---------- start ---------- */

  const periods = CAUSES.map((cause) => cause.period.toFixed(2)).join(',\\ ');
  const amplitudes = CAUSES.map((cause) => cause.amplitude).join(',\\ ');
  renderMath(byId('s7eq'), '\\begin{gathered} '
    + 'h(t) = \\sum_{i=1}^{3} A_i \\cos\\!\\left(\\frac{2\\pi t}{T_i}\\right) \\\\ '
    + `T_i = ${periods}\\ \\mathrm{h} \\\\ A_i = ${amplitudes} \\end{gathered}`);
  setHighlighted(runButton, true);

  return {
    view,
    draw,
    leave() {
      running = false;
      showRunButton();
    },
    translate: showRunButton,
  };
}

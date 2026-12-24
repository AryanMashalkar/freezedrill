// Directs the film and the drill. Every frame is computed from a time, so both can be paused and exported.
const $ = (id) => document.getElementById(id);
const EXPLORER = "https://stellar.expert/explorer/testnet/tx/";
const NAMES = { "batch-payout": "Batch payout", "claim-payout": "Claim payout", timelock: "Timelock" };
const LABEL = {
  FUNDS_STUCK: "Funds stuck", BYSTANDERS_BLOCKED: "Others blocked", INHERENT: "Unavoidable",
  CONTAINED: "Contained", NO_EFFECT: "No effect", NOT_EXERCISED: "Not tested",
};
const still = matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (v) => Math.max(0, Math.min(1, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const out = (k) => 1 - (1 - k) ** 4;
const lerp = (a, b, k) => a + (b - a) * k;
const pulse = (t, at, length) => (t < at || t > at + length ? 0 : (1 - (t - at) / length) ** 2);
const title = (s) => (s === "contract" ? "the contract" : s[0].toUpperCase() + s.slice(1));

/** Value at time t along [time, value] keys, eased between each pair. */
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  const i = keys.findIndex((k) => k[0] > t);
  if (i < 0) return keys.at(-1)[1];
  const [a, b] = [keys[i - 1], keys[i]];
  const k = ease(span(t, a[0], b[0]));
  return Array.isArray(a[1]) ? a[1].map((v, n) => lerp(v, b[1][n], k)) : lerp(a[1], b[1], k);
}

const peopleIn = (report) => Object.keys(report.baseline.parties).filter((n) => n !== "contract");

/** Balances before the first step: the final ones with every flow undone. */
function opening(report) {
  const held = Object.fromEntries(Object.entries(report.baseline.balances).map(([k, v]) => [k, Number(v)]));
  for (const step of report.baseline.steps)
    for (const f of step.flows ?? []) {
      held[f.from] = (held[f.from] ?? 0) + Number(f.amount);
      held[f.to] = (held[f.to] ?? 0) - Number(f.amount);
    }
  return held;
}

const blank = (time) => ({ time, held: {}, flights: [], ice: {}, beam: {}, paid: {}, taken: {}, stage: 1, cold: 0, alarm: 0, shock: 0, fade: 1, hero: null, burst: null });

// ---------------------------------------------------------------- the film

const FILM = 31;
const batch = REPORTS.find((r) => r.scenario === "batch-payout");
const bobCell = batch.cells.find((c) => c.target === "bob" && c.control === "freeze");
const share = Object.fromEntries(Object.entries(batch.baseline.balances).map(([k, v]) => [k, Number(v)]));
const CAST = ["alice", "bob", "carol"];
const TOTAL = CAST.reduce((sum, p) => sum + share[p], 0);

const CAPTIONS = [
  [0.4, 3.9, ["Your contract holds", "other people’s money."]],
  [4.6, 8.3, ["It pays three people", "in one transaction."]],
  [8.8, 12.1, ["Then the issuer", "freezes one wallet."]],
  [12.6, 16.9, ["One refusal cancels", "the whole payment."]],
  [17.3, 21, ["Alice and Carol did", "nothing wrong."]],
  [21.5, 26.6, ["Let each person claim,", "and only Bob waits."]],
];

// Camera keys: position, look-at, field of view.
const SHOTS = [
  [0, [-3.4, 6.2, 21.5, 0, 5.7, 8, 32]],
  [3.9, [1.4, 5.4, 18.5, 0, 5.6, 8, 32]],
  [6, [1.5, 8.6, 19, 0, 1.3, 0, 36]],
  [8.4, [-5.5, 7, 17, 0, 1.3, -0.3, 36]],
  [11.2, [3.4, 5.2, 7.2, 0, 2.3, -3.4, 38]],
  [12.3, [4.2, 5.2, 7.8, 0, 2.4, -3.2, 38]],
  [13.3, [10, 4.6, 9.5, 0, 3.2, -0.3, 38]],
  [14.2, [2, 6.4, 13.5, 0, 3.2, -0.5, 38]],
  [15.2, [-9.5, 4.4, 9.5, 0, 3, -0.5, 38]],
  [16.8, [-6, 5.5, 13, 0, 2.2, -0.5, 36]],
  [18.6, [0, 8.5, 17.5, 0, 0.6, 1, 36]],
  [21, [0, 7.6, 15.5, 0, 0.5, 1.4, 36]],
  [23, [-4.5, 8.6, 17, 0, 1.9, -0.5, 36]],
  [26.4, [4.5, 8, 16.5, 0, 1.9, -0.5, 36]],
  [28.6, [0, 4.5, 22, 0, 8.5, -12, 40]],
  [31, [0, 4.8, 23.5, 0, 9, -12, 40]],
];

function filmState(t) {
  const s = blank(t);
  s.names = CAST;
  s.camera = track(t, SHOTS);
  // Pushes the picture down to leave the sky for the captions.
  s.lift = track(t, [[0, 0], [4, 0], [6, 0.055], [16, 0.055], [18, 0.02], [21, 0.02], [23, 0.055]]);
  s.fade = span(t, 0, 1.2);
  s.stage = out(span(t, 3.8, 5.6)) * (1 - span(t, 27, 28.2));

  if (t < 5.3) {
    const dive = ease(span(t, 3.9, 5.2));
    s.hero = { at: [0, lerp(4.7, 1.2, dive) + Math.sin(dive * Math.PI) * 1.4, lerp(8, 3.2, dive)], spin: t * 2.1 - 0.9, size: Math.max(0.01, 1 - dive * 0.86) };
  }
  s.burst = t > 5.1 && t < 6.6 ? { node: "contract", age: span(t, 5.1, 6.6), color: "#ffb547" } : null;

  const claiming = t >= 21.2;
  const filled = TOTAL * ease(span(t, 5.1, 7));
  s.held.contract = t < 27.8 ? filled : 0;

  s.ice.bob = t < 27 ? ease(span(t, 9.5, 11.4)) : 0;
  s.beam.bob = track(t, [[8.9, 0], [9.6, 0.8], [11.6, 0]]);
  s.cold = span(t, 9, 10.6) * (1 - span(t, 26.5, 27.6));
  s.alarm = span(t, 16.4, 17.4) * (1 - span(t, 20.8, 21.6));
  s.shock = Math.max(pulse(t, 9.55, 0.6) * 0.6, pulse(t, 15.3, 0.9));
  if (t > 9.5 && t < 11) s.burst = { node: "bob", age: span(t, 9.5, 11), color: "#cfefff" };
  if (t > 15.3 && t < 17) s.burst = { node: "bob", age: span(t, 15.3, 17), color: "#ff7a55" };

  // The batch: coins leave, hang in mid-air, hit the ice and all come home.
  if (t > 12.4 && t < 17) {
    const progress = track(t, [[12.4, 0], [13.4, 0.62], [15, 0.68], [15.35, 1], [15.5, 1], [16.9, 0]]);
    for (const p of CAST) s.flights.push({ from: "contract", to: p, amount: share[p], progress, reach: p === "bob" ? 0.86 : 0.93 });
    s.held.contract -= TOTAL;
  }
  // The claim design: Alice and Carol collect, Bob's share stays put.
  if (claiming && t < 27.8) {
    for (const [p, start] of [["alice", 22.2], ["carol", 23.4]]) {
      const progress = ease(span(t, start, start + 1.8));
      s.held.contract -= progress > 0 ? share[p] : 0;
      if (progress > 0 && progress < 1) s.flights.push({ from: "contract", to: p, amount: share[p], progress });
      if (progress >= 1) s.held[p] = share[p];
      s.paid[p] = span(t, start + 1.4, start + 2.2) * (1 - span(t, 26.5, 27.4));
    }
  }
  return s;
}

// ---------------------------------------------------------------- the drill

/** Turns one recorded cell (or the clean run) into a timeline of events. */
function plan(report, cell) {
  const events = [];
  let at = 0.9, struck = false;
  report.baseline.steps.forEach((step, i) => {
    if (cell && !struck && cell.verdict !== "NOT_EXERCISED" && (cell.appliedBefore ?? step.name) === step.name) {
      struck = true;
      events.push({ kind: "strike", at, length: 1.5 });
      at += 1.6;
    }
    const result = cell ? (cell.steps[i] ?? step) : step;
    const length = result.ok ? 1.8 : 2.2;
    events.push({ kind: "step", at, length, step, result });
    at += length + 0.35;
  });
  return { report, cell, events, duration: at + 0.3 };
}

function drillState(run, t, clock) {
  const { report, cell, events } = run;
  const s = blank(clock);
  s.names = peopleIn(report);
  const held = opening(report);
  const apply = (flows) => {
    for (const f of flows) {
      held[f.from] -= Number(f.amount);
      held[f.to] += Number(f.amount);
    }
  };
  for (const e of events) {
    if (t < e.at) continue;
    const k = span(t, e.at, e.at + e.length);
    if (e.kind === "strike") {
      const who = cell.target;
      if (cell.control === "freeze") {
        s.ice[who] = ease(k);
        s.cold = k;
        s.beam[who] = Math.sin(Math.PI * k) * 1.6;
        s.shock = pulse(t, e.at, 0.7) * 0.6;
        if (k < 1) s.burst = { node: who, age: k, color: "#cfefff" };
      } else {
        held[who] = (held[who] ?? 0) * (1 - ease(k));
        s.taken[who] = 1;
        s.shock = pulse(t, e.at, 0.8);
        if (k < 1) s.burst = { node: who, age: k, color: "#ff5a44" };
      }
      continue;
    }
    const flows = e.step.flows ?? [];
    if (e.result.ok) {
      if (k >= 1) apply(flows);
      else {
        for (const f of flows) {
          held[f.from] -= Number(f.amount);
          s.flights.push({ from: f.from, to: f.to, amount: Number(f.amount), progress: ease(k) });
        }
      }
    } else if (k < 1) {
      const progress = track(k, [[0, 0], [0.45, 1], [0.55, 1], [1, 0]]);
      for (const f of flows) {
        // After a clawback there is less to send than the call asks for, or nothing.
        const amount = Math.min(Number(f.amount), Math.max(0, held[f.from]));
        if (amount === 0) continue;
        held[f.from] -= amount;
        s.flights.push({ from: f.from, to: f.to, amount, progress, reach: 0.86 });
      }
      s.shock = Math.max(s.shock, pulse(k, 0.47, 0.3));
    }
  }
  const done = t >= run.duration;
  // The recorded balances have the last word.
  s.held = done ? Object.fromEntries(Object.entries((cell ?? report.baseline).balances).map(([n, v]) => [n, Number(v)])) : held;
  if (done && cell) s.alarm = ["FUNDS_STUCK", "BYSTANDERS_BLOCKED"].includes(cell.verdict) ? 1 : 0;
  const wide = s.names.length > 3;
  // Tall screens have room to spare under the verdict, so the cast sits a little higher.
  s.lift = innerWidth < innerHeight ? -0.03 : 0.035;
  s.camera = [Math.sin(clock * 0.16) * 3.5, wide ? 10 : 9, wide ? 20 : 18, 0, 1.3, -0.3, 36];
  return s;
}

function explain(cell) {
  const who = title(cell.target);
  const did = cell.control === "freeze" ? "froze" : "clawed back from";
  return {
    FUNDS_STUCK: `The issuer ${did} ${who}. ${cell.stuck} that belongs to others stays locked in the contract.`,
    BYSTANDERS_BLOCKED: `The issuer ${did} ${who}, and ${cell.harmed.map(title).join(", ")} lose out.`,
    INHERENT: `The issuer ${did} ${who} itself. Others lose out, and no contract code can prevent that.`,
    CONTAINED: `The issuer ${did} ${who}. Nobody else is affected.`,
    NO_EFFECT: `The issuer ${did} ${who}. Every payment still works.`,
    NOT_EXERCISED: `There was nothing to claw back from ${who}, so this does not count as a pass.`,
  }[cell.verdict];
}

// ---------------------------------------------------------------- the screen

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className: className ?? "", textContent: text ?? "" });
const tags = {};
let world, mode = "film", t = 0, clock = 0, playing = false, last = 0, audio = null, sound = null;
let report = batch, control = "freeze", run = plan(batch, null), castKey = "";

for (const [, , lines] of CAPTIONS) {
  const box = el("p", "caption");
  for (const line of lines) {
    const mask = el("span");
    mask.append(el("b", "", line));
    box.append(mask);
  }
  $("captions").append(box);
}

function tag(name) {
  if (!tags[name]) {
    const box = el("div", "tag");
    box.append(el("span", "", name === "contract" ? "The contract" : title(name)), el("b"), el("i"));
    $("tags").append(box);
    tags[name] = box;
  }
  return tags[name];
}

function drawTags(s, visible) {
  const nodes = ["contract", ...s.names];
  for (const [name, box] of Object.entries(tags)) if (!nodes.includes(name)) box.hidden = true;
  for (const name of nodes) {
    const box = tag(name);
    const at = world.project(name, name === "contract" ? -0.7 : 2.7 + 0.35 * (s.ice[name] ?? 0));
    box.hidden = !visible || !at.ahead;
    box.style.left = `${at.x * 100}%`;
    box.style.top = `${Math.min(at.y, mode === "film" ? 0.86 : 0.74) * 100}%`;
    const flying = s.flights.reduce((sum, f) => (f.progress >= 1 && !f.reach && f.to === name ? sum + f.amount : sum), 0);
    box.querySelector("b").textContent = Math.round((s.held[name] ?? 0) + flying);
    const state = (s.ice[name] ?? 0) > 0.5 ? "frozen" : (s.taken[name] ?? 0) > 0 ? "clawed back" : (s.paid[name] ?? 0) > 0.5 ? "paid" : "";
    box.querySelector("i").textContent = state;
    box.dataset.state = state.split(" ")[0];
  }
}

function drawOverlay(s) {
  const film = mode === "film";
  [...$("captions").children].forEach((box, n) => {
    const [from, to] = CAPTIONS[n];
    box.hidden = !film || s.time < from || s.time > to;
    if (box.hidden) return;
    [...box.children].forEach((mask, i) => {
      const k = out(span(s.time, from + i * 0.18, from + 0.9 + i * 0.18));
      const leave = ease(span(s.time, to - 0.4, to));
      mask.firstChild.style.transform = `translateY(${(1 - k) * 110 - leave * 110}%)`;
    });
  });
  const stuck = film ? out(span(s.time, 17.9, 18.7)) * (1 - span(s.time, 20.7, 21.2)) : 0;
  $("stuck").style.opacity = stuck;
  $("stuck").style.transform = `translateX(-50%) scale(${lerp(1.7, 1, stuck)})`;
  $("title").hidden = !film || s.time < 27.4;
  $("title").style.setProperty("--in", film ? out(span(s.time, 27.4, 29)) : 0);
  $("title").style.setProperty("--sweep", span(s.time, 28, 29.8));
  $("enter").hidden = !film || s.time < 29;
}

function paint() {
  const s = mode === "film" ? filmState(t) : drillState(run, t, clock);
  const key = s.names.join();
  if (key !== castKey) world.cast(s.names), (castKey = key);
  world.render(s);
  drawTags(s, mode === "drill" || (s.time > 6.2 && s.time < 17) || (s.time > 21.6 && s.time < 26.8));
  drawOverlay(s);
  if (mode === "film") $("scrub").value = t;
  else if (t >= run.duration && $("verdict").dataset.done !== "yes") finish();
}

function finish() {
  const { cell } = run;
  $("verdict").dataset.done = "yes";
  $("verdict").className = cell ? cell.verdict : "CONTAINED";
  $("verdict").textContent = cell ? LABEL[cell.verdict] : "Everyone gets paid";
  $("explain").textContent = cell ? explain(cell) : "Nothing is frozen. Now pick someone and run it again.";
  const hash = cell ? cell.controlTx : run.report.baseline.steps.find((x) => x.txHash)?.txHash;
  $("proof").hidden = !hash;
  if (hash) $("proof").href = EXPLORER + hash;
}

/** Contract tabs, freeze or claw back, and who to hit. */
function drawControls() {
  const fill = (parent, items) =>
    $(parent).replaceChildren(
      ...items.map(([text, on, onclick, note, tone]) => {
        const b = el("button", tone ?? "");
        b.type = "button";
        b.ariaPressed = String(on);
        b.append(el("span", "", text));
        if (note) b.append(el("small", "", note));
        b.onclick = onclick;
        return b;
      }),
    );
  fill("contracts", REPORTS.map((r) => [r.label ?? NAMES[r.scenario] ?? r.scenario, r === report, () => { report = r; start(null); }]));
  fill("control", ["freeze", "clawback"].map((c) => [c === "freeze" ? "Freeze" : "Claw back", c === control, () => { control = c; drawControls(); }]));
  fill("targets", ["contract", ...peopleIn(report)].map((target) => {
    const cell = report.cells.find((c) => c.target === target && c.control === control);
    return [target === "contract" ? "Contract" : title(target), cell === run.cell, () => start(cell), LABEL[cell.verdict], cell.verdict];
  }));
}

function start(cell) {
  run = plan(report, cell);
  t = still.matches ? run.duration : 0;
  playing = true;
  $("verdict").dataset.done = "";
  $("verdict").className = "";
  $("verdict").textContent = cell ? `${control === "freeze" ? "Freezing" : "Clawing back"} ${title(cell.target)}` : "A clean run";
  $("explain").textContent = "";
  $("proof").hidden = true;
  $("source").textContent = report.label ? "Replay of your own run on Stellar testnet with a test asset." : "Replay of recorded runs on Stellar testnet with a test asset.";
  drawControls();
  paint();
}

let idle = 0;
function wake() {
  document.body.classList.remove("idle");
  clearTimeout(idle);
  idle = setTimeout(() => playing && mode === "film" && document.body.classList.add("idle"), 2200);
}
for (const type of ["pointermove", "pointerdown", "keydown"]) addEventListener(type, wake);

function setFilm(on) {
  playing = on;
  wake();
  $("play").textContent = on ? "Pause" : t >= FILM ? "Watch again" : "Play";
  sound?.disconnect();
  sound = null;
  if (audio && playing && mode === "film") sound = score(audio, t);
}

function setMode(next) {
  mode = next;
  document.body.dataset.mode = next;
  if (next === "film") {
    t = 0;
    setFilm(true);
    paint();
  } else {
    sound?.disconnect();
    start(null);
  }
}

function resize() {
  world.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 1.5));
}

function frame(now) {
  const dt = Math.min(now - last, 100) / 1000;
  last = now;
  if (!document.hidden && world) {
    clock += dt;
    if (mode === "drill") {
      t = Math.min(run.duration, t + dt);
      paint();
    } else if (playing) {
      t = Math.min(FILM, t + dt);
      paint();
      if (t >= FILM) setFilm(false);
    }
  }
  requestAnimationFrame(frame);
}

$("play").onclick = () => {
  if (t >= FILM) t = 0;
  setFilm(!playing);
  paint();
};
$("scrub").max = FILM;
$("scrub").oninput = () => {
  t = Number($("scrub").value);
  setFilm(playing);
  paint();
};
$("sound").onclick = () => {
  if (audio) {
    audio.close();
    audio = sound = null;
  } else {
    audio = new AudioContext();
    if (t >= FILM) t = 0;
    setFilm(true);
  }
  $("sound").textContent = audio ? "Sound off" : "Sound on";
};
$("enter").onclick = $("skip").onclick = () => setMode("drill");
$("back").onclick = () => setMode("film");
$("clean").onclick = () => start(null);

(async () => {
  try {
    const createWorld = await loadWorld();
    world = createWorld($("world"));
  } catch (error) {
    console.error(error);
    $("loading").textContent = "This page needs WebGL and an internet connection to load the 3D library.";
    return;
  }
  await Promise.all([document.fonts.load('800 80px "Bricolage Grotesque"'), document.fonts.load('600 20px "Figtree"')]).catch(() => {});
  resize();
  addEventListener("resize", () => { resize(); paint(); });
  $("loading").hidden = true;
  // Reduced motion rests on the title card until the viewer presses play.
  if (still.matches) t = FILM;
  setFilm(!still.matches);
  paint();
  // Used by the video export: stop the clock and draw any moment of the film.
  window.film = { duration: FILM, score, seek: (time) => { playing = false; t = time; paint(); } };
  last = performance.now();
  requestAnimationFrame(frame);
})();

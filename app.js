const $ = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const EXPLORER = "https://stellar.expert/explorer/testnet/tx/";
const NAMES = { "batch-payout": "Batch payout", "claim-payout": "Claim payout", timelock: "Timelock" };
const LEADS = {
  "batch-payout": "This contract pays three people in one transaction.",
  "claim-payout": "This contract lets each person collect their own share.",
  timelock: "A public Soroban example that we did not write: funds wait until a claimant collects them.",
};
const LABEL = {
  FUNDS_STUCK: "Funds stuck", BYSTANDERS_BLOCKED: "Others blocked", INHERENT: "Unavoidable",
  CONTAINED: "Contained", NO_EFFECT: "No effect", NOT_EXERCISED: "Not tested",
};

let report = REPORTS[0];
let control = "freeze";
let shown = null; // the cell on screen, null for the baseline
let token = 0; // bumps on every new replay, so an old one stops

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className: className ?? "", textContent: text ?? "" });
const sleep = (ms) => new Promise((done) => setTimeout(done, still.matches ? 0 : ms));
const title = (s) => (s === "contract" ? "the contract" : s[0].toUpperCase() + s.slice(1));
const node = (name) => document.querySelector(`[data-name="${name}"]`);
const cellFor = (target, ctl) => report.cells.find((c) => c.target === target && c.control === ctl);

function setAmount(name, value) {
  const box = node(name);
  if (!box) return;
  box.dataset.value = value;
  box.querySelector(".amt").textContent = value;
  const pile = box.querySelector(".pile");
  const coins = Math.min(20, Math.ceil(value / 5));
  while (pile.children.length > coins) pile.lastChild.remove();
  while (pile.children.length < coins) pile.append(el("i"));
}
const add = (name, delta) => setAmount(name, Number(node(name)?.dataset.value ?? 0) + delta);

function wallet(name, extra = "") {
  const box = el("button", `node ${extra}`);
  box.type = "button";
  box.dataset.name = name;
  const who = el("span", "who");
  who.append(el("b", "", name), el("span", "state"));
  box.append(who, el("span", "amt", "0"), el("span", "pile"), el("span", "ice"));
  if (name === "contract") box.append(el("span", "stamp"));
  box.onclick = () => play(cellFor(name, control));
  return box;
}

/** Balances before the first step: the final ones with every flow undone. */
function opening() {
  const start = Object.fromEntries(Object.entries(report.baseline.balances).map(([k, v]) => [k, Number(v)]));
  for (const step of report.baseline.steps)
    for (const f of step.flows ?? []) {
      start[f.from] = (start[f.from] ?? 0) + Number(f.amount);
      start[f.to] = (start[f.to] ?? 0) - Number(f.amount);
    }
  return start;
}

async function fly(from, to, amount, refused) {
  const a = node(from)?.getBoundingClientRect();
  const b = node(to)?.getBoundingClientRect();
  if (!a || !b || still.matches) return;
  const count = Math.max(1, Math.min(10, Math.ceil(amount / 6)));
  await Promise.all(
    Array.from({ length: count }, (_, i) => {
      const coin = el("span", "coin");
      document.body.append(coin);
      const at = (r, dy = 0) => `translate(${r.x + r.width / 2 - 9}px, ${r.y + r.height / 2 - 9 + dy}px)`;
      coin.style.left = coin.style.top = "0";
      const mid = `translate(${(a.x + a.width / 2 + b.x + b.width / 2) / 2}px, ${(a.y + b.y) / 2 - 40 - (i % 3) * 22}px)`;
      // A refused coin reaches the ice, then falls back where it came from.
      const path = refused ? [at(a), mid, at(b), mid, at(a)] : [at(a), mid, at(b)];
      return coin
        .animate(path.map((transform) => ({ transform })), { duration: refused ? 1300 : 750, delay: i * 55, easing: "cubic-bezier(.45,.05,.35,1)", fill: "both" })
        .finished.then(() => coin.remove(), () => coin.remove());
    }),
  );
}

function note(text, hash) {
  const item = el("li", "", text[0].toUpperCase() + text.slice(1) + " ");
  if (hash) {
    const link = el("a", "", "View transaction");
    link.href = EXPLORER + hash;
    link.target = "_blank";
    link.rel = "noopener";
    item.append(link);
  }
  $("log").append(item);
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

function strike(cell) {
  const box = node(cell.target);
  const freeze = cell.control === "freeze";
  box.classList.add(freeze ? "frozen" : "taken", "shake");
  box.querySelector(".state").textContent = freeze ? "Frozen" : "Clawed back";
  if (!freeze) setAmount(cell.target, 0);
  note(`Issuer ${freeze ? "freezes" : "claws back"} ${title(cell.target)}.`, cell.controlTx);
}

async function play(cell) {
  const id = ++token;
  shown = cell ?? null;
  if (cell) control = cell.control;
  draw();
  document.querySelectorAll(".coin").forEach((c) => c.remove());
  $("log").replaceChildren();
  $("verdict").className = "";
  $("verdict").textContent = "Running…";
  $("explain").textContent = "";
  const stamp = document.querySelector(".stamp");
  stamp.textContent = "";
  stamp.className = "stamp";
  const start = opening();
  for (const box of $("stage").querySelectorAll(".node")) {
    box.classList.remove("frozen", "taken", "shake");
    box.querySelector(".state").textContent = "";
    setAmount(box.dataset.name, start[box.dataset.name] ?? 0);
  }
  await sleep(500);

  let struck = false;
  for (const [i, step] of report.baseline.steps.entries()) {
    if (id !== token) return false;
    if (cell && !struck && cell.verdict !== "NOT_EXERCISED" && (cell.appliedBefore ?? step.name) === step.name) {
      struck = true;
      strike(cell);
      await sleep(900);
    }
    const result = cell ? (cell.steps[i] ?? step) : step;
    const flows = step.flows ?? [];
    if (result.ok) {
      for (const f of flows) add(f.from, -Number(f.amount));
      await Promise.all(flows.map((f) => fly(f.from, f.to, Number(f.amount))));
      if (id !== token) return false;
      for (const f of flows) {
        add(f.to, Number(f.amount));
        node(f.to)?.classList.remove("landed");
        void node(f.to)?.offsetWidth;
        node(f.to)?.classList.add("landed");
      }
      note(`${step.name}: went through.`, result.txHash);
    } else {
      await Promise.all(flows.map((f) => fly(f.from, f.to, Number(f.amount), true)));
      if (id !== token) return false;
      flows.forEach((f) => node(f.from)?.classList.add("shake"));
      note(`${step.name}: refused. ${result.error ?? ""}`, result.txHash);
    }
    await sleep(350);
  }
  if (id !== token) return false;
  // The recorded balances have the last word.
  for (const [name, value] of Object.entries(cell ? cell.balances : report.baseline.balances)) setAmount(name, Number(value));
  $("verdict").className = cell ? cell.verdict : "CONTAINED";
  $("verdict").textContent = cell ? LABEL[cell.verdict] : "Everyone gets paid";
  $("explain").textContent = cell ? explain(cell) : "Nothing is frozen. Now tap a wallet or the contract and run it again.";
  stamp.textContent = cell ? LABEL[cell.verdict] : "All paid";
  stamp.className = `stamp ${cell ? cell.verdict : "CONTAINED"}`;
  return true;
}

/** Buttons and the table; the stage is left alone. */
function draw() {
  const press = (parent, items) =>
    $(parent).replaceChildren(
      ...items.map(([text, on, onclick]) => {
        const b = el("button", "", text);
        b.type = "button";
        b.ariaPressed = String(on);
        b.onclick = onclick;
        return b;
      }),
    );
  press("contracts", REPORTS.map((r) => [NAMES[r.scenario] ?? r.scenario, r === report, () => { load(r); play(null); }]));
  press("control", ["freeze", "clawback"].map((c) => [c === "freeze" ? "Freeze" : "Claw back", c === control, () => { control = c; draw(); }]));

  const cells = [el("span"), el("span", "", "Freeze"), el("span", "", "Claw back")];
  for (const target of new Set(report.cells.map((c) => c.target))) {
    cells.push(el("b", "", target));
    for (const c of ["freeze", "clawback"]) {
      const cell = cellFor(target, c);
      const b = el("button", cell.verdict, LABEL[cell.verdict]);
      b.type = "button";
      b.ariaPressed = String(cell === shown);
      b.ariaLabel = `${c} ${target}: ${LABEL[cell.verdict]}`;
      b.onclick = () => { $("stage").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "center" }); play(cell); };
      cells.push(b);
    }
  }
  $("matrix").replaceChildren(...cells);
}

function load(next) {
  report = next;
  shown = null;
  const names = Object.keys(report.baseline.parties);
  const start = opening();
  // Whoever starts with the money stands on the left, the rest are paid on the right.
  const paid = new Set(report.baseline.steps.flatMap((s) => (s.flows ?? []).map((f) => f.to)));
  const left = names.filter((n) => !paid.has(n));
  const columns = [left, ["contract"], names.filter((n) => paid.has(n))].map((group) => {
    const col = el("div", "col");
    col.append(...group.map((n) => wallet(n, n === "contract" ? "vault" : "")));
    return col;
  });
  $("stage").replaceChildren(...columns);
  Object.entries(start).forEach(([n, v]) => setAmount(n, v));
  $("lead").textContent = LEADS[report.scenario] ?? "";
}

$("replay").onclick = () => play(null);
load(report);

// When the drill first scrolls into view: a clean run, then freeze Bob, unless the viewer has chosen something.
const watch = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  watch.disconnect();
  if (shown || still.matches) return;
  if (!(await play(null))) return;
  const mine = token;
  await sleep(1400);
  if (mine === token) play(cellFor("bob", "freeze"));
}, { threshold: 0.35 });
watch.observe($("stage"));

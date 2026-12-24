// The demo video and the live testnet run. The engine (live.js) is only downloaded when a run is asked for.
(() => {
  const dialog = $("live");
  const video = document.querySelector("#video video");
  const runButtons = [...dialog.querySelectorAll("[data-run]")];
  const opener = document.querySelector('[data-open="live"]');
  let result = null, running = false;

  for (const button of document.querySelectorAll("[data-open]"))
    button.onclick = () => {
      if (mode === "film") setFilm(false);
      $(button.dataset.open).showModal();
    };
  $("video").addEventListener("close", () => video.pause());

  const link = (kind, id, text) => Object.assign(el("a", "", text), { href: `https://stellar.expert/explorer/testnet/${kind}/${id}`, target: "_blank", rel: "noopener" });
  const row = (cells) => {
    const tr = el("tr");
    for (const [content, tone] of cells) {
      const td = el("td", tone);
      td.append(content);
      tr.append(td);
    }
    return tr;
  };

  function show(report) {
    const harmed = report.cells.filter((c) => c.verdict === "FUNDS_STUCK" || c.verdict === "BYSTANDERS_BLOCKED").length;
    $("summary").className = harmed ? "FUNDS_STUCK" : "CONTAINED";
    $("summary").textContent = harmed
      ? `Failed: in ${harmed} cases the issuer's action on one party hurt others.`
      : "Passed: no avoidable harm to anyone but the target.";
    $("advice").replaceChildren(...report.advice.map((text) => el("li", "", text)));
    $("cells").replaceChildren(...report.cells.map((c) => {
      const proof = el("span");
      if (c.controlTx) proof.append(link("tx", c.controlTx, c.control === "freeze" ? "freeze tx" : "clawback tx"), " ");
      proof.append(link("contract", c.contractId, "contract"));
      return row([[c.target === "contract" ? "Contract" : title(c.target)], [c.control === "freeze" ? "Freeze" : "Claw back"], [LABEL[c.verdict], c.verdict], [String(Number(c.stuck))], [proof]]);
    }));
    $("outcome").hidden = false;
  }

  async function run(name) {
    running = true;
    result = null;
    for (const b of runButtons) b.disabled = true;
    $("outcome").hidden = true;
    $("progress").hidden = false;
    $("log").replaceChildren();
    const bar = dialog.querySelector("progress");
    // As many cases as the recorded run of the same scenario judged.
    const total = REPORTS.find((r) => r.scenario === name && !r.label).cells.reduce((n, c) => n + c.points.length, 0);
    bar.removeAttribute("value");
    bar.max = total;
    bar.hidden = false;
    let done = 0;
    let step = "Creating accounts, deploying, and running with nothing frozen (twice)";
    const started = performance.now();
    const tick = () => ($("status").textContent = `${step}. ${Math.round((performance.now() - started) / 1000)} s`);
    tick();
    const timer = setInterval(tick, 1000);
    opener.textContent = "Live run in progress";
    try {
      const { runLive } = await import("./live.js");
      const report = await runLive(name, (message) => {
        const found = /: (freeze|clawback) (\S+) before "(.+)" -> (\S+)$/.exec(message);
        if (!found) return;
        const [, control, target, before, verdict] = found;
        $("log").prepend(el("li", verdict, `${control === "freeze" ? "Froze" : "Clawed back from"} ${title(target)} before ${before}: ${LABEL[verdict]}`));
        bar.value = ++done;
        step = `${done} of ${total} cases done`;
        tick();
      });
      result = { ...report, label: "Your run" };
      $("status").textContent = `Finished in ${Math.round((performance.now() - started) / 1000)} s.`;
      show(result);
    } catch (error) {
      console.error(error);
      $("status").textContent = `The run could not finish: ${error.message}. Testnet is sometimes busy, so try again in a minute. The recorded runs still work.`;
    } finally {
      clearInterval(timer);
      bar.hidden = true;
      running = false;
      for (const b of runButtons) b.disabled = false;
      opener.textContent = "Run it live on testnet";
    }
  }

  for (const b of runButtons) b.onclick = () => !running && run(b.dataset.run);

  $("watch").onclick = () => {
    const at = REPORTS.findIndex((r) => r.label === result.label);
    if (at < 0) REPORTS.push(result);
    else REPORTS[at] = result;
    report = result;
    dialog.close();
    setMode("drill");
    $("contracts").lastElementChild.scrollIntoView({ inline: "end", block: "nearest" });
    const worst = result.cells.find((c) => c.verdict === "FUNDS_STUCK");
    if (worst) {
      control = worst.control;
      start(worst);
    }
  };
})();

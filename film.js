// The launch film. Every frame is a pure function of time, so it can be paused, scrubbed and exported.
(() => {
  const DURATION = 31;
  const canvas = document.getElementById("film");
  const g = canvas.getContext("2d");
  const GOLD = "#ffb547", ICE = "#cfefff", CORAL = "#ff6a55", MINT = "#6fe0a8", TEXT = "#f2f7ff";

  // Figures come from the recorded testnet run, never typed by hand.
  const batch = REPORTS.find((r) => r.scenario === "batch-payout");
  const bob = batch.cells.find((c) => c.target === "bob" && c.control === "freeze");
  const share = Object.fromEntries(Object.entries(batch.baseline.balances).map(([k, v]) => [k, Number(v)]));
  const PEOPLE = ["alice", "bob", "carol"];
  const TOTAL = PEOPLE.reduce((sum, p) => sum + share[p], 0);
  const STUCK = Number(bob.stuck);

  const CAPTIONS = [
    [0.3, 3.9, "Your contract holds\nother people’s money."],
    [4.2, 8.3, "It pays three people\nin one transaction."],
    [8.7, 12.1, "Then the issuer\nfreezes one wallet."],
    [12.5, 16.8, "One refusal cancels\nthe whole payment."],
    [17.2, 21, "Alice and Carol did\nnothing wrong."],
    [21.4, 26.6, "Let each person claim,\nand only Bob waits."],
  ];

  let W = 1600, H = 900, tall = false, scale = 1, ox = 0, oy = 0;
  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    tall = box.height > box.width;
    [W, H] = tall ? [900, 1600] : [1600, 900];
    scale = Math.min(canvas.width / W, canvas.height / H);
    ox = (canvas.width - W * scale) / 2;
    oy = (canvas.height - H * scale) / 2;
  }

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const out = (k) => 1 - (1 - k) ** 4;
  const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
  const rand = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  const vaultAt = () => (tall ? { x: 450, y: 720 } : { x: 520, y: 500 });
  const walletAt = (i) => (tall ? { x: 170 + i * 280, y: 1230 } : { x: 1250, y: 270 + i * 230 });

  function glow(x, y, r, color, alpha) {
    r = Math.max(r, 1);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "transparent");
    g.save();
    g.globalAlpha *= alpha;
    g.globalCompositeOperation = "lighter";
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
  }

  /** A spinning coin with an edge, a lit face and a snowflake stamp. */
  function coin(x, y, r, spin, tilt = 0) {
    const c = Math.cos(spin);
    const w = Math.max(Math.abs(c), 0.08);
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    const depth = r * 0.22 * Math.sin(spin);
    for (let i = 6; i >= 0; i--) {
      g.fillStyle = i ? "#9a5d0c" : "#ffcc6e";
      if (!i) {
        const face = g.createLinearGradient(-r, -r, r, r);
        face.addColorStop(0, "#ffe7b0");
        face.addColorStop(0.45, GOLD);
        face.addColorStop(1, "#b56f10");
        g.fillStyle = face;
      }
      g.beginPath();
      g.ellipse((depth * i) / 6, 0, r * w, r, 0, 0, 7);
      g.fill();
    }
    if (r > 30) {
      g.scale(w, 1);
      g.strokeStyle = "rgba(120,70,0,.55)";
      g.lineWidth = r * 0.05;
      g.beginPath();
      g.arc(0, 0, r * 0.78, 0, 7);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a), py = Math.sin(a);
        g.moveTo(0, 0);
        g.lineTo(px * r * 0.56, py * r * 0.56);
        for (const side of [-0.6, 0.6]) {
          g.moveTo(px * r * 0.34, py * r * 0.34);
          g.lineTo(px * r * 0.34 + Math.cos(a + side) * r * 0.18, py * r * 0.34 + Math.sin(a + side) * r * 0.18);
        }
      }
      g.stroke();
    }
    g.restore();
  }

  function hexagon(x, y, r, turn = Math.PI / 6, jag = 0, seed = 0) {
    g.beginPath();
    const sides = jag ? 14 : 6;
    for (let i = 0; i < sides; i++) {
      const a = turn + (i / sides) * Math.PI * 2;
      const rr = r * (1 + (rand(seed + i) - 0.4) * jag);
      g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
  }

  /** A block of ice with a chipped edge, a little larger than a card. */
  function slab(x, y, w, h) {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    g.beginPath();
    corners.forEach(([ax, ay], side) => {
      const [bx, by] = corners[(side + 1) % 4];
      for (let i = 0; i < 6; i++) {
        const k = i / 6, chip = (rand(side * 7 + i) - 0.4) * 22;
        g.lineTo(x + (lerp(ax, bx, k) * w) / 2 + (ax === bx ? ax * chip : 0), y + (lerp(ay, by, k) * h) / 2 + (ay === by ? ay * chip : 0));
      }
    });
    g.closePath();
  }

  function words(text, x, y, size, color, { weight = 800, align = "center", family = "Bricolage Grotesque", alpha = 1 } = {}) {
    g.save();
    g.globalAlpha *= alpha;
    g.font = `${weight} ${size}px "${family}", sans-serif`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(text, x, y);
    g.restore();
  }

  /** Frost ferns that grow out from a point. */
  function fern(x, y, angle, length, grow, depth, seed) {
    if (depth === 0 || grow <= 0) return;
    const l = length * clamp(grow * 2);
    const ex = x + Math.cos(angle) * l, ey = y + Math.sin(angle) * l;
    g.moveTo(x, y);
    g.lineTo(ex, ey);
    for (const [at, side] of [[0.4, -1], [0.7, 1]])
      fern(x + (ex - x) * at, y + (ey - y) * at, angle + side * (0.85 + rand(seed) * 0.3), length * 0.52, grow - at / 2, depth - 1, seed * 3 + side);
  }

  function backdrop(t, cold, alarm) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b1c3a");
    sky.addColorStop(0.55, "#061022");
    sky.addColorStop(1, "#02050c");
    g.fillStyle = sky;
    g.fillRect(-W, -H, W * 3, H * 3);
    glow(W * 0.3, H * 0.25, W * 0.55, "#1d6fa8", 0.28 + cold * 0.2);
    glow(W * 0.85, H * 0.9, W * 0.5, alarm > 0 ? CORAL : "#7a4a12", 0.16 + alarm * 0.25);
    for (let i = 0; i < 140; i++) {
      const z = 0.3 + rand(i) * 0.7;
      const x = ((rand(i + 9) * W + Math.sin(t * 0.4 + i) * 30 * z) % W + W) % W;
      const y = ((rand(i + 17) * H + t * (12 + 36 * z) * (0.4 + cold)) % H + H) % H;
      g.globalAlpha = 0.12 + z * 0.4;
      g.fillStyle = ICE;
      g.beginPath();
      g.arc(x, y, z * z * 3.2, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function vault(t, held, appear, alarm) {
    if (appear <= 0) return;
    const v = vaultAt();
    const r = 215 * back(appear);
    glow(v.x, v.y, r * 2, alarm > 0.5 ? CORAL : "#2c8fd0", 0.25 + alarm * 0.2);
    const glass = g.createLinearGradient(v.x - r, v.y - r, v.x + r, v.y + r);
    glass.addColorStop(0, "rgba(80,140,200,.34)");
    glass.addColorStop(0.5, "rgba(14,30,56,.88)");
    glass.addColorStop(1, "rgba(60,110,170,.3)");
    hexagon(v.x, v.y, r);
    g.fillStyle = glass;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = alarm > 0.5 ? CORAL : "rgba(207,239,255,.65)";
    g.stroke();
    g.lineWidth = 1.5;
    hexagon(v.x, v.y, r * 0.86, Math.PI / 6 + t * 0.12);
    g.strokeStyle = "rgba(207,239,255,.16)";
    g.stroke();
    for (let i = 0; i < Math.round(held / 5); i++) {
      const row = Math.floor(i / 7), col = i % 7;
      coin(v.x - 105 + col * 35 + (row % 2) * 9, v.y + 118 - row * 24, 17, 0.5 + Math.sin(t * 1.5 + i) * 0.25);
    }
    words("The contract", v.x, v.y - 112, 30, ICE, { weight: 600, family: "Figtree", alpha: 0.85 });
    words(String(Math.round(held)), v.x, v.y - 32, 118, alarm > 0.5 ? CORAL : TEXT);
  }

  function wallet(i, value, appear, ice, t, paid) {
    if (appear <= 0) return;
    const p = walletAt(i);
    const x = p.x + (tall ? 0 : (1 - out(appear)) * 420);
    const y = p.y + (tall ? (1 - out(appear)) * 500 : 0);
    const w = tall ? 250 : 360, h = tall ? 190 : 165;
    g.save();
    g.globalAlpha = clamp(appear * 2);
    if (paid) glow(x, y, 220, MINT, 0.3);
    g.beginPath();
    g.roundRect(x - w / 2, y - h / 2, w, h, 34);
    g.fillStyle = "rgba(14,28,52,.92)";
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = paid ? MINT : "rgba(207,239,255,.28)";
    g.stroke();
    const name = PEOPLE[i][0].toUpperCase() + PEOPLE[i].slice(1);
    words(ice > 0.5 ? `${name} is frozen` : name, x, y - 40, 34, ICE, { weight: 600, family: "Figtree" });
    words(String(Math.round(value)), x, y + 24, 74, paid ? MINT : TEXT);
    if (ice > 0) {
      const grow = out(ice);
      glow(x, y, 300, ICE, 0.22 * grow);
      const sw = (w + 40) * back(ice), sh = (h + 34) * back(ice);
      slab(x, y, sw, sh);
      g.save();
      g.clip();
      const frost = g.createLinearGradient(x - w, y - h, x + w, y + h);
      frost.addColorStop(0, "rgba(225,247,255,.72)");
      frost.addColorStop(0.45, "rgba(120,195,240,.24)");
      frost.addColorStop(0.7, "rgba(235,250,255,.55)");
      frost.addColorStop(1, "rgba(90,160,220,.35)");
      g.fillStyle = frost;
      g.fillRect(x - w, y - w, w * 2, w * 2);
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        g.moveTo(x, y);
        const a = rand(k + 40) * 7;
        g.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w);
        g.lineTo(x + Math.cos(a + 0.3) * w, y + Math.sin(a + 0.3) * w);
        g.fillStyle = `rgba(255,255,255,${0.04 + rand(k) * 0.12})`;
        g.fill();
      }
      g.restore();
      slab(x, y, sw, sh);
      g.lineWidth = 3;
      g.strokeStyle = "rgba(235,250,255,.9)";
      g.stroke();
      g.beginPath();
      for (let k = 0; k < 6; k++) fern(x, y, (k * Math.PI) / 3 + 0.2, w * 0.42, ice, 3, k + 3);
      g.lineWidth = 1.6;
      g.strokeStyle = "rgba(255,255,255,.5)";
      g.stroke();
      words(`${name} is frozen`, x, y - 40, 34, "#fff", { weight: 600, family: "Figtree", alpha: span(ice, 0.5, 1) });
    }
    g.restore();
  }

  function paths(alpha) {
    const v = vaultAt();
    g.save();
    g.globalAlpha = alpha * 0.5;
    g.strokeStyle = ICE;
    g.setLineDash([3, 16]);
    g.lineWidth = 3;
    g.lineCap = "round";
    PEOPLE.forEach((_, i) => {
      const p = walletAt(i), m = mid(v, p, i);
      g.beginPath();
      g.moveTo(v.x, v.y);
      g.quadraticCurveTo(m.x, m.y, p.x, p.y);
      g.stroke();
    });
    g.restore();
  }

  const mid = (a, b, i) => (tall ? { x: (a.x + b.x) / 2 + (i - 1) * 120, y: (a.y + b.y) / 2 } : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 170 + i * 50 });

  /** Coins along the arc to wallet i. `k` gives each coin its own position from 0 (vault) to 1 (wallet). */
  function stream(i, count, k, t) {
    const v = vaultAt(), p = walletAt(i), m = mid(v, p, i);
    for (let n = 0; n < count; n++) {
      const q = k(n);
      if (q <= 0.001 || q >= 0.999) continue;
      const at = (s) => ({
        x: (1 - s) ** 2 * v.x + 2 * (1 - s) * s * m.x + s * s * p.x,
        y: (1 - s) ** 2 * v.y + 2 * (1 - s) * s * m.y + s * s * p.y,
      });
      for (let trail = 3; trail >= 0; trail--) {
        const pos = at(clamp(q - trail * 0.018));
        g.globalAlpha = trail ? 0.14 : 1;
        coin(pos.x, pos.y, 24, t * 9 + n, Math.sin(n) * 0.4);
      }
      g.globalAlpha = 1;
    }
  }

  function burst(x, y, k, color, count = 36, reach = 260) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 1 - k;
    g.strokeStyle = color;
    g.lineWidth = 6 * (1 - k) + 1;
    g.beginPath();
    g.arc(x, y, reach * out(k), 0, 7);
    g.stroke();
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const a = rand(i + 70) * 7, d = reach * (0.4 + rand(i + 90)) * out(k);
      g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      g.lineTo(x + Math.cos(a) * (d + 28 * (1 - k)), y + Math.sin(a) * (d + 28 * (1 - k)));
    }
    g.stroke();
    g.restore();
  }

  /** Where the camera looks at time t: [time, x share, y share, zoom]. */
  function camera(t) {
    const b = walletAt(1), fx = b.x / W, fy = b.y / H;
    const near = tall ? [0.5, 0.62, 1.12] : [0.57, 0.52, 1.13];
    const keys = [[0, 0.5, 0.5, 1], [3.8, 0.5, 0.5, 1.12], [5, 0.5, 0.5, 1], [8.6, 0.5, 0.5, 1.02],
      [10.2, ...near], [12, lerp(near[0], fx, 0.2), lerp(near[1], fy, 0.2), near[2] + 0.04], [13.2, 0.5, 0.5, 1],
      [16.8, 0.5, 0.5, 1.02], [19, 0.5, 0.5, 1.07], [21.6, 0.5, 0.5, 1], [26.4, 0.5, 0.5, 1.04], [27.4, 0.5, 0.5, 1], [31, 0.5, 0.5, 1.03]];
    let i = keys.findIndex((k) => k[0] > t);
    if (i < 0) return keys.at(-1).slice(1);
    i = Math.max(i, 1);
    const a = keys[i - 1], c = keys[i], k = ease(span(t, a[0], c[0]));
    return [1, 2, 3].map((n) => lerp(a[n], c[n], k));
  }

  function render(t) {
    const cold = span(t, 8.8, 10.5) * (1 - span(t, 26.4, 27.4));
    const alarm = span(t, 16.6, 17.3) * (1 - span(t, 20.8, 21.6));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#02050c";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, ox, oy);
    backdrop(t, cold, alarm);

    const [cx, cy, zoom] = camera(t);
    const hit = Math.max(1 - span(t, 13.3, 14.2), 0) * (t > 13.3 ? 1 : 0) + Math.max(1 - span(t, 9.5, 10), 0) * (t > 9.5 ? 0.5 : 0);
    g.save();
    g.translate(W / 2 + Math.sin(t * 71) * 16 * hit, H / 2 + Math.cos(t * 57) * 12 * hit);
    g.scale(zoom, zoom);
    g.translate(-cx * W, -cy * H);

    // Scene 1: one coin, up close. It then drops into the contract.
    if (t < 5.4) {
      const fall = ease(span(t, 3.9, 5.2)), v = vaultAt();
      const x = lerp(W / 2, v.x, fall), y = lerp(H / 2 + (tall ? 120 : 90), v.y, fall) - Math.sin(fall * Math.PI) * 160;
      const r = lerp(190 * back(span(t, 0, 1.4)), 20, fall);
      glow(x, y, r * 3.4, GOLD, 0.3 * (1 - fall));
      if (t < 5.2) coin(x, y, Math.max(r, 1), t * 2.4, Math.sin(t) * 0.1);
    }

    if (t >= 4.2 && t < 27.4) {
      const fade = 1 - span(t, 26.6, 27.4);
      g.globalAlpha = fade;
      const claimScene = t >= 21.2;
      const claim = [ease(span(t, 22.4, 23.6)), 0, ease(span(t, 23.6, 24.8))];
      const gone = claimScene ? claim[0] * share.alice + claim[2] * share.carol : 0;
      const filled = TOTAL * ease(span(t, 4.9, 6.4));
      paths(span(t, 6.6, 7.4) * fade);
      g.globalAlpha = fade;
      vault(t, filled - gone, span(t, 4.2, 5.2), alarm);
      burst(vaultAt().x, vaultAt().y, span(t, 5.1, 6.1), GOLD);
      PEOPLE.forEach((p, i) => {
        g.save();
        const value = claimScene ? claim[i] * share[p] : 0;
        const shakeX = i === 1 && t > 13.3 && t < 14.3 ? Math.sin(t * 60) * 14 * (1 - span(t, 13.3, 14.3)) : 0;
        g.translate(shakeX, 0);
        wallet(i, value, span(t, 5.6 + i * 0.25, 6.8 + i * 0.25) * fade, i === 1 ? span(t, 9.5, 11.2) : 0, t, claimScene && claim[i] >= 1);
        g.restore();
        // The batch: coins fly, Bob's hit the ice, and every coin goes home.
        if (t > 12.3 && t < 16.4) stream(i, 8, (n) => ease(span(t, 12.4 + n * 0.09, 13.3 + n * 0.09)) * (1 - ease(span(t, 14.3 + n * 0.09, 15.5 + n * 0.09))) * (i === 1 ? 0.88 : 0.93), t);
        // The claim design: Alice and Carol collect, Bob's share waits.
        if (claimScene && i !== 1) stream(i, 9, (n) => span(t, 22.2 + i * 0.6 + n * 0.1, 23.1 + i * 0.6 + n * 0.1), t);
      });
      // The beam that freezes Bob.
      const beam = span(t, 8.9, 9.6) * (1 - span(t, 10.2, 11));
      if (beam > 0) {
        const p = walletAt(1);
        g.save();
        g.globalCompositeOperation = "lighter";
        const light = g.createLinearGradient(p.x, -200, p.x, p.y);
        light.addColorStop(0, "rgba(207,239,255,0)");
        light.addColorStop(1, `rgba(207,239,255,${0.6 * beam})`);
        g.fillStyle = light;
        g.beginPath();
        g.moveTo(p.x - 30, -200);
        g.lineTo(p.x + 30, -200);
        g.lineTo(p.x + 190 * beam, p.y);
        g.lineTo(p.x - 190 * beam, p.y);
        g.fill();
        g.restore();
      }
      burst(walletAt(1).x, walletAt(1).y, span(t, 9.5, 10.6), ICE);
      burst(walletAt(1).x - (tall ? 0 : 160), walletAt(1).y - (tall ? 90 : 20), span(t, 13.3, 14.4), CORAL, 60, 330);
      g.globalAlpha = 1;
    }
    g.restore();

    // Titles sit above the camera, so they never drift.
    for (const [from, to, text] of CAPTIONS) {
      if (t < from || t > to) continue;
      const lines = text.split("\n"), size = tall ? 70 : 72;
      const leaving = span(t, to - 0.35, to);
      lines.forEach((line, i) => {
        const k = out(span(t, from + i * 0.18, from + 0.8 + i * 0.18));
        const x = tall ? W / 2 : 90, y = (tall ? 200 : 118) + i * size * 1.08;
        g.save();
        g.beginPath();
        g.rect(-50, y - size * 0.62, W + 100, size * 1.24);
        g.clip();
        g.shadowColor = "rgba(0,0,0,.8)";
        g.shadowBlur = 24;
        words(line, x, y + (1 - k) * size * 1.3 - leaving * size * 1.3, size, TEXT, { align: tall ? "center" : "left" });
        g.restore();
      });
    }

    const big = out(span(t, 18, 18.8)) * (1 - span(t, 20.8, 21.3));
    if (big > 0) {
      words(`${STUCK} stuck`, tall ? W / 2 : vaultAt().x, H - (tall ? 130 : 95), (tall ? 150 : 115) * lerp(1.5, 1, big), CORAL, { alpha: big });
    }

    // Title card.
    const end = span(t, 27.2, 28.4);
    if (end > 0) {
      const y = H / 2 - (tall ? 110 : 80);
      glow(W / 2, y, 700, "#2c8fd0", 0.35 * end);
      coin(W / 2, y - (tall ? 270 : 190), 90 * back(end), t * 2, 0);
      const size = tall ? 140 : 190;
      words("FreezeDrill", W / 2, y + (1 - out(end)) * 60, size, TEXT, { alpha: end });
      words("Find this before your users do.", W / 2, y + size * 0.8, tall ? 44 : 50, ICE, { alpha: span(t, 28.1, 29), weight: 600, family: "Figtree" });
      burst(W / 2, y, span(t, 27.3, 28.8), ICE, 80, 900);
    }

    // Frost creeping in from the edges while something is frozen.
    g.setTransform(1, 0, 0, 1, 0, 0);
    const edge = g.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.45, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.72);
    edge.addColorStop(0, "transparent");
    edge.addColorStop(1, `rgba(${Math.round(lerp(0, 150, cold))},${Math.round(lerp(2, 205, cold))},${Math.round(lerp(8, 245, cold))},${lerp(0.7, 0.34, cold)})`);
    g.fillStyle = edge;
    g.fillRect(0, 0, canvas.width, canvas.height);
  }

  /** The score, written against any audio context so the export gets the same sound. */
  function score(audio, offset) {
    const master = audio.createGain();
    master.gain.value = 0.5;
    master.connect(audio.destination);
    const at = (t) => audio.currentTime + t - offset;
    const env = (t, attack, decay, level) => {
      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.0001, Math.max(0, at(t)));
      gain.gain.exponentialRampToValueAtTime(level, Math.max(0.001, at(t + attack)));
      gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(0.002, at(t + attack + decay)));
      gain.connect(master);
      return gain;
    };
    const tone = (t, type, from, to, attack, decay, level) => {
      if (t + attack + decay <= offset) return;
      const osc = audio.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(from, Math.max(0, at(t)));
      osc.frequency.exponentialRampToValueAtTime(to, Math.max(0.001, at(t + attack + decay)));
      osc.connect(env(t, attack, decay, level));
      osc.start(Math.max(0, at(t)));
      osc.stop(at(t + attack + decay) + 0.05);
    };
    const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    noise.getChannelData(0).forEach((_, i, d) => (d[i] = rand(i) * 2 - 1));
    const hiss = (t, from, to, attack, decay, level, q = 1) => {
      if (t + attack + decay <= offset) return;
      const source = audio.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = q;
      filter.frequency.setValueAtTime(from, Math.max(0, at(t)));
      filter.frequency.exponentialRampToValueAtTime(to, Math.max(0.001, at(t + attack + decay)));
      source.connect(filter).connect(env(t, attack, decay, level));
      source.start(Math.max(0, at(t)));
      source.stop(at(t + attack + decay) + 0.05);
    };
    for (const f of [55, 82.4, 110.6]) { tone(0, "triangle", f, f, 3, 14, 0.14); tone(17, "triangle", f * 0.94, f * 0.94, 1, 9, 0.14); }
    for (let t = 0.6; t < 27; t += t < 12 ? 1 : 0.5) tone(t, "sine", 90, 40, 0.01, 0.25, 0.28);
    for (const t of [3.8, 8.4, 21, 26.8]) hiss(t, 250, 4000, 0.45, 0.35, 0.3);
    tone(5.1, "sine", 660, 990, 0.01, 1, 0.18);
    for (let i = 0; i < 26; i++) hiss(9.5 + rand(i) * 1.5, 3000 + rand(i + 3) * 5000, 5000, 0.005, 0.07, 0.22, 9);
    tone(13.3, "sine", 160, 28, 0.01, 1.6, 0.9);
    hiss(13.3, 1200, 120, 0.01, 0.9, 0.6);
    tone(18, "sawtooth", 72, 68, 0.05, 2.4, 0.22);
    [523, 659, 784].forEach((f, i) => tone(23.1 + i * 0.6, "sine", f, f, 0.02, 1.2, 0.2));
    for (const f of [130.8, 196, 261.6, 392]) tone(27.3, "triangle", f, f, 0.05, 3.4, 0.18);
    tone(27.3, "sine", 120, 35, 0.01, 1.4, 0.7);
    return master;
  }

  window.film = { DURATION, CAPTIONS, render, resize, score };
})();

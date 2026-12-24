// The score, synthesised. It writes to any audio context, so the video export gets the same sound.
function score(audio, offset) {
  const rand = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const master = audio.createGain();
  master.gain.value = 0.5;
  master.connect(audio.destination);
  const at = (t) => Math.max(0, audio.currentTime + t - offset);
  const env = (t, attack, decay, level) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, at(t));
    gain.gain.exponentialRampToValueAtTime(level, at(t + attack) + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, at(t + attack + decay) + 0.002);
    gain.connect(master);
    return gain;
  };
  const tone = (t, type, from, to, attack, decay, level) => {
    if (t + attack + decay <= offset) return;
    const osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at(t));
    osc.frequency.exponentialRampToValueAtTime(to, at(t + attack + decay) + 0.001);
    osc.connect(env(t, attack, decay, level));
    osc.start(at(t));
    osc.stop(at(t + attack + decay) + 0.05);
  };
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  noise.getChannelData(0).forEach((_, i, data) => (data[i] = rand(i) * 2 - 1));
  const hiss = (t, from, to, attack, decay, level, q = 1) => {
    if (t + attack + decay <= offset) return;
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at(t));
    filter.frequency.exponentialRampToValueAtTime(to, at(t + attack + decay) + 0.001);
    source.connect(filter).connect(env(t, attack, decay, level));
    source.start(at(t));
    source.stop(at(t + attack + decay) + 0.05);
  };
  for (const f of [55, 82.4, 110.6]) {
    tone(0, "triangle", f, f, 3, 12.5, 0.14);
    tone(17, "triangle", f * 0.94, f * 0.94, 1, 9, 0.14);
  }
  // Heartbeat, which stops for the slow-motion moment.
  for (let t = 0.6; t < 27; t += t < 12 ? 1 : 0.5) if (t < 13.4 || t > 15.2) tone(t, "sine", 90, 40, 0.01, 0.25, 0.28);
  for (const t of [3.8, 8.4, 12.4, 21, 26.8]) hiss(t, 250, 4000, 0.45, 0.35, 0.3);
  tone(5.1, "sine", 660, 990, 0.01, 1, 0.18);
  for (let i = 0; i < 30; i++) hiss(9.5 + rand(i) * 1.7, 3000 + rand(i + 3) * 5000, 5000, 0.005, 0.07, 0.22, 9);
  hiss(13.4, 4000, 200, 1.6, 0.3, 0.16, 3);
  tone(13.4, "sine", 220, 55, 1.5, 0.3, 0.2);
  tone(15.3, "sine", 160, 28, 0.01, 1.8, 0.9);
  hiss(15.3, 1800, 100, 0.01, 1.1, 0.7);
  tone(17.9, "sawtooth", 72, 68, 0.05, 2.6, 0.22);
  [523, 659, 784].forEach((f, i) => tone(23.4 + i * 0.6, "sine", f, f, 0.02, 1.2, 0.2));
  for (const f of [130.8, 196, 261.6, 392]) tone(27.4, "triangle", f, f, 0.05, 3.4, 0.18);
  tone(27.4, "sine", 120, 35, 0.01, 1.4, 0.7);
  return master;
}

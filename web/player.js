// Plays the film: clock, buttons, sound and the hand-over to the live drill.
(() => {
  const hero = document.getElementById("hero");
  const bar = document.getElementById("scrub");
  const playButton = document.getElementById("play");
  const soundButton = document.getElementById("sound");
  const end = document.getElementById("end");
  const caption = document.getElementById("caption");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  let t = 0, playing = false, last = 0, audio = null, sound = null, visible = true, spoken = "";

  function paint() {
    film.render(t);
    bar.value = t;
    end.hidden = t < 29;
    const line = film.CAPTIONS.find(([from, to]) => t >= from && t <= to)?.[2].replace("\n", " ") ?? (t > 27.5 ? "FreezeDrill. Find this before your users do." : "");
    if (line !== spoken) caption.textContent = spoken = line;
  }

  function score() {
    sound?.disconnect();
    sound = null;
    if (audio && playing) sound = film.score(audio, t);
  }

  function set(on) {
    playing = on;
    playButton.textContent = on ? "Pause" : t >= film.DURATION ? "Watch again" : "Play";
    last = performance.now();
    score();
  }

  function frame(now) {
    if (playing && visible) {
      t = Math.min(film.DURATION, t + Math.min(now - last, 100) / 1000);
      paint();
      if (t >= film.DURATION) set(false);
    }
    last = now;
    requestAnimationFrame(frame);
  }

  function seek(to) {
    t = to;
    paint();
    score();
  }

  playButton.onclick = () => {
    if (t >= film.DURATION) t = 0;
    set(!playing);
    paint();
  };
  soundButton.onclick = () => {
    if (audio) {
      audio.close();
      audio = sound = null;
    } else {
      audio = new AudioContext();
      if (t >= film.DURATION) t = 0;
      set(true);
    }
    soundButton.textContent = audio ? "Sound off" : "Sound on";
  };
  bar.max = film.DURATION;
  bar.oninput = () => { seek(Number(bar.value)); };

  addEventListener("resize", () => { film.resize(); paint(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (audio) visible ? audio.resume() : audio.suspend();
  }, { threshold: 0.2 }).observe(hero);

  film.resize();
  Promise.all([document.fonts.load('800 80px "Bricolage Grotesque"'), document.fonts.load('600 30px "Figtree"')])
    .catch(() => {})
    .then(() => {
      // Reduced motion: rest on the title card until the viewer asks for the film.
      if (still.matches) t = film.DURATION;
      paint();
      set(!still.matches);
      requestAnimationFrame(frame);
    });
})();

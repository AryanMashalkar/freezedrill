// The 3D world. It draws whatever state it is given, so the film and the drill share it.
// A classic script with dynamic imports, so index.html also works when opened straight from disk.
window.loadWorld = async () => {
const THREE = await import("three");
const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
const { Reflector } = await import("three/addons/objects/Reflector.js");
const { EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js");
const { RenderPass } = await import("three/addons/postprocessing/RenderPass.js");
const { UnrealBloomPass } = await import("three/addons/postprocessing/UnrealBloomPass.js");
const { ShaderPass } = await import("three/addons/postprocessing/ShaderPass.js");
const { OutputPass } = await import("three/addons/postprocessing/OutputPass.js");

const UNIT = 2; // one coin stands for this much of the test asset

const rand = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v) => Math.max(0, Math.min(1, v));

const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.03; a *= .5; } return v; }`;

/** The face of a coin: a raised rim and a snowflake. */
function coinFace() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  g.translate(128, 128);
  g.lineWidth = 12;
  g.beginPath(); g.arc(0, 0, 108, 0, 7); g.stroke();
  g.lineWidth = 9;
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(0, -78);
    g.moveTo(0, -46); g.lineTo(-20, -66);
    g.moveTo(0, -46); g.lineTo(20, -66);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030a16, 0.021);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 300);

  // Sky with aurora curtains.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(150, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { time: { value: 0 }, alarm: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform float time, alarm; varying vec3 d; ${NOISE}
        void main(){
          float h = d.y;
          vec3 col = mix(vec3(.012,.035,.075), vec3(.001,.003,.012), smoothstep(0.,.55,h));
          float a = atan(d.x, -d.z);
          for(int i=0;i<3;i++){
            float fi = float(i);
            float base = .07 + fi*.07 + .08*fbm(vec2(a*2.2+fi*7., time*.05));
            float curtain = smoothstep(base-.015, base+.015, h) * exp(-(h-base)*9.);
            float rays = .25 + .75*pow(fbm(vec2(a*22.+fi*13.+fbm(vec2(a*3.,time*.1))*4., time*.12)), 2.)*2.;
            vec3 tint = mix(vec3(.05,.55,.45), vec3(.12,.25,.75), fi/2.);
            tint = mix(tint, vec3(.85,.09,.04), alarm);
            col += tint * curtain * rays * .55;
          }
          col += vec3(.8,.9,1.) * step(.9985, hash(floor(vec2(a*260., h*260.)))) * smoothstep(.02,.3,h) * .7;
          gl_FragColor = vec4(col,1.);
        }`,
    }),
  );
  scene.add(sky);

  // A frozen lake: a true reflection under dark, scratched ice that carries the frost.
  const lake = new Reflector(new THREE.PlaneGeometry(220, 220), { textureWidth: 1024, textureHeight: 1024, color: 0x6a7f99 });
  lake.rotation.x = -Math.PI / 2;
  scene.add(lake);
  const ice = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { frostAt: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) } },
    vertexShader: "varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }",
    fragmentShader: `uniform vec3 frostAt[6]; varying vec3 w; ${NOISE}
      void main(){
        float grain = fbm(w.xz*.55);
        vec3 col = vec3(.004,.012,.026) + grain*vec3(.006,.016,.03);
        float alpha = .86 + grain*.1;
        for(int i=0;i<6;i++){
          float amount = frostAt[i].z; if(amount <= 0.) continue;
          vec2 p = w.xz - frostAt[i].xy;
          float r = length(p), a = atan(p.y, p.x);
          float edge = amount*6.5*(.7 + .6*fbm(vec2(a*4., 3.)));
          float inside = smoothstep(edge, edge*.35, r);
          float ferns = pow(1. - abs(fbm(vec2(a*14. + fbm(p*2.)*3., r*.9))*2.-1.), 9.);
          float cracks = pow(1. - abs(fbm(p*1.7)*2.-1.), 14.);
          col += inside * (vec3(.3,.55,.75)*ferns*.8 + vec3(.5,.75,.95)*cracks*.5 + vec3(.04,.1,.17));
          col += vec3(.5,.8,1.) * smoothstep(.35, 0., abs(r-edge*.8)) * amount * (1.-amount) * 2.;
        }
        float far = smoothstep(16., 70., length(w.xz));
        gl_FragColor = vec4(mix(col, vec3(.008,.022,.045), far), mix(alpha, 1., far));
      }`,
  });
  const skin = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), ice);
  skin.rotation.x = -Math.PI / 2;
  skin.position.y = 0.012;
  scene.add(skin);

  // Distant ice ranges: two arcs of ridged noise, the farther one taller and hazier.
  const noise2 = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const at = (a, b) => rand(a * 57.31 + b * 113.97);
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    return (at(i, j) * (1 - su) + at(i + 1, j) * su) * (1 - sv) + (at(i, j + 1) * (1 - su) + at(i + 1, j + 1) * su) * sv;
  };
  const ridged = (x, y) => {
    let sum = 0, amp = 0.55, weight = 1, scale = 1;
    for (let o = 0; o < 5; o++) {
      let n = 1 - Math.abs(noise2(x * scale, y * scale) * 2 - 1);
      n *= n * weight;
      weight = clamp(n * 1.8);
      sum += n * amp;
      amp *= 0.5;
      scale *= 2.1;
    }
    return sum;
  };
  const range = (inner, outer, height, seed, haze) => {
    const around = 360, across = 40;
    const points = [], index = [];
    for (let j = 0; j <= across; j++) {
      const v = j / across, d = inner + (outer - inner) * v;
      for (let i = 0; i <= around; i++) {
        const a = -2.6 + (i / around) * 5.2;
        const x = Math.sin(a) * d, z = -Math.cos(a) * d;
        const massif = 0.35 + 0.65 * noise2(a * 3.1 + seed, seed * 0.7);
        const h = Math.pow(Math.sin(Math.PI * v), 0.9) * Math.pow(ridged(x * 0.085 + seed, z * 0.085), 1.35) * massif * height;
        points.push(x, h - 0.15, z);
      }
    }
    for (let j = 0; j < across; j++) {
      for (let i = 0; i < around; i++) {
        const p = j * (around + 1) + i, q = p + around + 1;
        index.push(p, p + 1, q, p + 1, q + 1, q);
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    shape.setIndex(index);
    shape.computeVertexNormals();
    scene.add(new THREE.Mesh(shape, new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { peak: { value: height }, haze: { value: haze } },
      vertexShader: `varying vec3 w; varying vec3 n;
        void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; n = normal; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `uniform float peak, haze; varying vec3 w; varying vec3 n; ${NOISE}
        void main(){
          vec3 up = normalize(n); if (up.y < 0.) up = -up;
          float grain = fbm(w.xz * .9 + w.y * .7);
          float high = w.y / peak + (grain - .5) * .55;
          float snow = smoothstep(.16, .42, high) * smoothstep(.45, .8, up.y + (fbm(w.xz * 2.3) - .5) * .5);
          float moon = max(dot(up, normalize(vec3(-.75, .5, .35))), 0.);
          vec3 rock = vec3(.006,.016,.034) + vec3(.02,.05,.09) * moon;
          vec3 white = vec3(.045,.11,.2) + vec3(.42,.6,.78) * moon * moon;
          vec3 col = mix(rock, white, snow);
          col += vec3(.0,.09,.08) * max(up.x, 0.) * (.4 + snow);
          vec3 air = vec3(.008,.03,.058);
          col = mix(col, air, clamp(haze + (1. - smoothstep(0., peak * .45, w.y)) * .55, 0., 1.));
          gl_FragColor = vec4(col, 1.);
        }`,
    })));
  };
  range(46, 68, 13, 3.7, 0.08);
  range(70, 104, 27, 11.2, 0.42);

  const key = new THREE.DirectionalLight(0xffe2b8, 1.6);
  key.position.set(6, 9, 8);
  const rim = new THREE.DirectionalLight(0x58c8ff, 2.4);
  rim.position.set(-9, 5, -8);
  scene.add(key, rim, new THREE.HemisphereLight(0x2a5a90, 0x02040a, 0.6));

  // Coins. The same pool is re-placed every frame.
  const face = coinFace();
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2a62e, metalness: 1, roughness: 0.3, emissive: 0x1c0d00, envMapIntensity: 1.15 });
  const stamped = gold.clone();
  stamped.bumpMap = face;
  stamped.bumpScale = 6;
  const disc = new THREE.CylinderGeometry(0.34, 0.34, 0.085, 48);
  const coins = new THREE.InstancedMesh(disc, [gold, stamped, stamped], 240);
  coins.frustumCulled = false;
  scene.add(coins);
  const hero = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 96), [gold, stamped, stamped]);
  const heroRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.09, 16, 96), gold);
  heroRim.rotation.x = Math.PI / 2;
  hero.add(heroRim);
  scene.add(hero);

  const glass = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec3 local, eye; void main(){ local = position; vec4 m = modelViewMatrix*vec4(position,1.); eye = -m.xyz; gl_Position = projectionMatrix*m; }",
    fragmentShader: `varying vec3 local, eye; ${NOISE}
      void main(){
        vec3 n = normalize(cross(dFdx(eye), dFdy(eye)));
        float rim = pow(1. - abs(dot(n, normalize(eye))), 2.2);
        vec2 p = vec2(local.x + local.z*.7, local.y);
        float veins = pow(1. - abs(fbm(p*2.6)*2. - 1.), 12.);
        float frost = smoothstep(.45, .85, fbm(p*1.3 + 7.)) * smoothstep(1.4, 0., local.y);
        float glint = pow(max(0., dot(reflect(-normalize(eye), n), normalize(vec3(-.5,.7,.5)))), 24.);
        vec3 col = mix(vec3(.04,.2,.42), vec3(.62,.86,1.), rim) + veins*vec3(.35,.6,.8) + frost*.35 + glint*.8;
        gl_FragColor = vec4(col, clamp(.2 + rim*.6 + veins*.3 + frost*.35 + glint, 0., .94));
      }`,
  });
  const edge = new THREE.LineBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0.55 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x2b4a70, metalness: 0.8, roughness: 0.22 });
  const beamMaterial = (color) =>
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 0 } },
      vertexShader: "varying vec2 u; varying vec3 n, e; void main(){ u = uv; vec4 m = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; e = -m.xyz; gl_Position = projectionMatrix*m; }",
      fragmentShader: "uniform vec3 color; uniform float strength; varying vec2 u; varying vec3 n, e; void main(){ float soft = pow(abs(dot(normalize(n), normalize(e))), 2.); gl_FragColor = vec4(color, strength*soft*(1.-u.y*.85)*.55); }",
    });
  const beam = (color, top, bottom) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, 16, 32, 1, true), beamMaterial(color));
    m.position.y = 8;
    scene.add(m);
    return m;
  };

  // The contract: a dais with a ring of light.
  const vault = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.7, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x162a44, metalness: 0.35, roughness: 0.75 }));
  base.position.y = 0.35;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7fd4ff }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.72;
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.02, 8, 160), new THREE.MeshBasicMaterial({ color: 0x2f8fd0 }));
  const vaultLight = new THREE.PointLight(0xffa838, 7, 10, 1.6);
  vaultLight.position.set(0, 2.6, 0.6);
  vault.add(base, halo, hoop, vaultLight);
  const vaultBeam = beam(0x66ccff, 0.6, 2.2);
  scene.add(vault);

  /** Six-sided crystals crowding round a pillar. */
  function crystals(seed) {
    const cluster = new THREE.Group();
    for (let i = 0; i < 11; i++) {
      const k = seed * 31 + i;
      const height = 1.5 + rand(k) * 1.6, radius = 0.34 + rand(k + 1) * 0.3;
      const shape = new THREE.LatheGeometry([new THREE.Vector2(radius * 0.8, 0), new THREE.Vector2(radius, height * 0.72), new THREE.Vector2(0.001, height)], 6);
      const crystal = new THREE.Mesh(shape, glass);
      crystal.add(new THREE.LineSegments(new THREE.EdgesGeometry(shape, 12), edge));
      const a = (i / 11) * Math.PI * 2 + rand(k + 2) * 0.4, d = 0.75 + rand(k + 3) * 0.55;
      crystal.position.set(Math.sin(a) * d, -0.1, Math.cos(a) * d);
      crystal.rotation.set(Math.cos(a) * 0.22, rand(k + 4) * 3, -Math.sin(a) * 0.22);
      cluster.add(crystal);
    }
    return cluster;
  }

  /** A person: a pillar, and the ice that can swallow it. */
  function makePillar(index) {
    const group = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.3, 1.5, 6), stone);
    post.position.y = 0.75;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4d9fd0 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.52;
    group.add(post, ring);
    const lamp = new THREE.MeshBasicMaterial({ color: 0x2f86c4 });
    for (let i = 0; i < 6; i++) {
      // A slit of light down the middle of each face, leaning with the taper.
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.02), lamp);
      slit.position.set(Math.sin(a) * 1.025, 0.75, Math.cos(a) * 1.025);
      slit.rotation.set(-0.142, a, 0, "YXZ");
      group.add(slit);
    }
    const block = crystals(index);
    block.visible = false;
    group.add(block);
    const shards = [];
    for (let i = 0; i < 34; i++) {
      const s = index * 50 + i;
      const tall = i < 9;
      const length = tall ? 2 + rand(s) * 1.7 : 0.6 + rand(s) * 1.1;
      const geo = new THREE.CylinderGeometry(0.02, tall ? 0.34 : 0.22, length, 5);
      geo.translate(0, length / 2, 0);
      const shard = new THREE.Mesh(geo, glass);
      const a = rand(s + 1) * Math.PI * 2;
      // Tall spears stay behind the pillar so the person's coins stay in view.
      const d = tall ? 1.15 + rand(s + 2) * 0.5 : 1.25 + rand(s + 2) * 1.2;
      const angle = tall ? Math.PI + (i / 8 - 0.5) * 2.9 : a;
      shard.position.set(Math.sin(angle) * d, 0, Math.cos(angle) * d);
      shard.rotation.set(Math.cos(angle) * (0.12 + rand(s + 3) * 0.4), rand(s + 4) * 3, -Math.sin(angle) * (0.12 + rand(s + 3) * 0.4));
      shard.userData.delay = rand(s + 6) * 0.45;
      shard.visible = false;
      group.add(shard);
      shards.push(shard);
    }
    const glow = new THREE.PointLight(0x6fd0ff, 0, 9, 1.6);
    glow.position.set(0, 2.4, 1.2);
    group.add(glow);
    scene.add(group);
    return { group, shards, glow, ring, lamp, block, cold: beam(0xbfe9ff, 0.12, 1.5), warm: beam(0x7dffc0, 0.04, 0.5) };
  }
  const pillars = Array.from({ length: 5 }, (_, i) => makePillar(i));

  // Snow.
  const flakes = 1400;
  const snowAt = new Float32Array(flakes * 3);
  const snow = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(snowAt, 3)),
    new THREE.PointsMaterial({ color: 0xbfe2ff, size: 0.05, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  snow.frustumCulled = false;
  scene.add(snow);

  // Sparks for impacts.
  const sparks = 260;
  const sparkAt = new Float32Array(sparks * 3);
  const spray = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(sparkAt, 3)),
    new THREE.PointsMaterial({ size: 0.06, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  spray.frustumCulled = false;
  scene.add(spray);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(640, 360), 0.46, 0.6, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, cold: { value: 0 }, alarm: { value: 0 }, shock: { value: 0 }, fade: { value: 1 } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, cold, alarm, shock, fade; varying vec2 u; ${NOISE}
      void main(){
        vec2 c = u - .5; float r = dot(c,c);
        vec2 split = c * (r*.012 + shock*.02);
        vec3 col = vec3(texture2D(tDiffuse, u+split).r, texture2D(tDiffuse, u).g, texture2D(tDiffuse, u-split).b);
        vec3 streak = vec3(0.);
        for(int i=1;i<=14;i++){
          float o = float(i)*.011;
          vec3 both = texture2D(tDiffuse, u+vec2(o,0.)).rgb + texture2D(tDiffuse, u-vec2(o,0.)).rgb;
          streak += max(both - 1.35, 0.) * (1. - float(i)/15.);
        }
        col += dot(streak, vec3(.33)) * vec3(.16,.42,.9) * .22;
        float lum = dot(col, vec3(.21,.72,.07));
        col = mix(col, mix(col, vec3(lum)*vec3(.72,.95,1.25), .5), cold*.6);
        col = mix(col, col*vec3(1.15,.82,.8), alarm*.6);
        float frost = smoothstep(.16, .5, r + .2*fbm(u*9.) - .1) * cold;
        col += vec3(.35,.55,.7) * frost * (.35 + .65*fbm(u*vec2(60.,34.))) * .6;
        col *= 1. - r*.85;
        col += (hash(u*vec2(1920.,1080.) + fract(time)*91.) - .5) * .035;
        col += shock*shock*.25;
        gl_FragColor = vec4(col*fade, 1.);
      }`,
  });
  composer.addPass(grade);

  const matrix = new THREE.Object3D();
  let layout = { nodes: {}, names: [] };
  let aspect = 16 / 9;

  /** Put the people in a line behind the contract. */
  function cast(names) {
    const gap = names.length > 3 ? 4.6 : 5.6;
    layout = { names, nodes: { contract: new THREE.Vector3(0, 0, 3.2) } };
    names.forEach((name, i) => {
      const x = (i - (names.length - 1) / 2) * gap;
      layout.nodes[name] = new THREE.Vector3(x, 0, -3.4 + Math.abs(x) * 0.12);
    });
    pillars.forEach((p, i) => {
      const on = i < names.length;
      p.group.visible = on;
      p.cold.visible = p.warm.visible = on;
      if (!on) return;
      const at = layout.nodes[names[i]];
      p.group.position.copy(at);
      p.cold.position.set(at.x, 8, at.z);
      p.warm.position.set(at.x, 8, at.z);
    });
    vault.position.copy(layout.nodes.contract);
    vaultBeam.position.set(vault.position.x, 8, vault.position.z);
  }

  /** Where the nth coin of a node rests. */
  function seat(node, n, out) {
    const at = layout.nodes[node];
    const isVault = node === "contract";
    const piles = isVault ? 7 : 3;
    const pile = n % piles, level = Math.floor(n / piles);
    const a = (pile / (piles - (isVault ? 1 : 0))) * Math.PI * 2;
    const r = isVault ? (pile === 6 ? 0 : 1.15) : 0.46;
    return out.set(at.x + Math.cos(a) * r, (isVault ? 0.75 : 1.55) + level * 0.092, at.z + Math.sin(a) * r);
  }

  const from = new THREE.Vector3(), to = new THREE.Vector3(), turn = new THREE.Euler();
  let used = 0;
  function place(position, rx, ry, rz) {
    if (used >= 240) return;
    matrix.position.copy(position);
    matrix.rotation.copy(turn.set(rx, ry, rz));
    matrix.updateMatrix();
    coins.setMatrixAt(used++, matrix.matrix);
  }

  function render(s) {
    const t = s.time;
    sky.material.uniforms.time.value = t;
    sky.material.uniforms.alarm.value = s.alarm;

    const [cx, cy, cz, lx, ly, lz, fov] = s.camera;
    // Narrow screens step back so the whole cast stays in frame.
    const back = Math.max(1, Math.min(3.3, 1.55 / aspect));
    // A narrow screen stands farther back, so it needs thinner air to see as much.
    scene.fog.density = 0.021 / Math.sqrt(back);
    const shake = s.shock * s.shock * 0.22;
    camera.position.set(lx + (cx - lx) * back, ly + (cy - ly) * back, lz + (cz - lz) * back);
    camera.position.x += Math.sin(t * 83) * shake + Math.sin(t * 0.7) * 0.05;
    camera.position.y += Math.cos(t * 67) * shake + Math.cos(t * 0.9) * 0.04;
    camera.fov = fov;
    camera.lookAt(lx, ly, lz);
    camera.setViewOffset(1000 * aspect, 1000, 0, -1000 * (s.lift ?? 0), 1000 * aspect, 1000);

    hero.visible = !!s.hero;
    if (s.hero) {
      hero.position.set(...s.hero.at);
      hero.rotation.set(Math.PI / 2, 0, s.hero.spin, "YXZ");
      hero.rotation.set(Math.PI / 2 + Math.sin(t * 0.8) * 0.08, 0, s.hero.spin);
      hero.scale.setScalar(s.hero.size);
    }

    // Coins at rest, then coins in the air.
    used = 0;
    const stacked = {};
    for (const [node, amount] of Object.entries(s.held)) {
      if (!layout.nodes[node]) continue;
      stacked[node] = Math.max(0, Math.round(amount / UNIT));
      for (let n = 0; n < stacked[node]; n++) place(seat(node, n, from), 0, n * 0.7, 0);
    }
    const air_ = {};
    for (const f of s.flights) {
      if (!layout.nodes[f.from] || !layout.nodes[f.to]) continue;
      const count = Math.max(1, Math.round(f.amount / UNIT));
      for (let n = 0; n < count; n++) {
        // Coins leave one after another. A refused coin only gets as far as `reach`.
        const q = clamp(f.progress * 1.6 - (n / count) * 0.6) * (f.reach ?? 1);
        seat(f.from, (air_[f.from] ?? 0) + (stacked[f.from] ?? 0), from);
        seat(f.to, (air_[f.to] ?? 0) + (stacked[f.to] ?? 0), to);
        air_[f.from] = (air_[f.from] ?? 0) + 1;
        if (f.to !== f.from) air_[f.to] = (air_[f.to] ?? 0) + 1;

        const air = Math.sin(Math.PI * clamp(q));
        from.lerp(to, q);
        from.y += air * (3.2 + (n % 4) * 0.35);
        from.x += Math.sin(n * 2.4) * air * 0.45;
        from.z += Math.cos(n * 1.7) * air * 0.45;
        const flying = q > 0.001 && q < 0.999;
        place(from, flying ? t * 5 + n : 0, n * 0.7, flying ? t * 3 + n * 2 : 0);
      }
    }
    coins.count = used;
    coins.instanceMatrix.needsUpdate = true;

    ice.uniforms.frostAt.value.forEach((v) => v.set(0, 0, 0));
    layout.names.forEach((name, i) => {
      const p = pillars[i], frozen = s.ice[name] ?? 0;
      p.shards.forEach((shard) => {
        const k = clamp((frozen - shard.userData.delay) / 0.45);
        shard.visible = k > 0;
        const pop = 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
        shard.scale.set(Math.min(1, k * 2), Math.max(0.001, pop), Math.min(1, k * 2));
      });
      const grown = clamp((frozen - 0.25) / 0.75);
      p.block.visible = grown > 0;
      p.block.scale.setScalar(Math.max(0.001, 1 + 2.4 * (grown - 1) ** 3 + 1.4 * (grown - 1) ** 2));
      p.lamp.color.set((s.paid[name] ?? 0) > 0.3 ? 0x5affb0 : (s.taken[name] ?? 0) > 0 ? 0xff5a44 : 0x2f86c4);
      p.glow.intensity = frozen * 9;
      p.cold.material.uniforms.strength.value = s.beam[name] ?? 0;
      p.warm.material.uniforms.strength.value = s.paid[name] ?? 0;
      p.ring.material.color.set((s.paid[name] ?? 0) > 0.3 ? 0x7dffc0 : (s.taken[name] ?? 0) > 0 ? 0xff5a44 : 0x4d9fd0);
      if (frozen > 0) ice.uniforms.frostAt.value[i].set(layout.nodes[name].x, layout.nodes[name].z, frozen);
    });
    const contractIce = s.ice.contract ?? 0;
    if (contractIce > 0) ice.uniforms.frostAt.value[5].set(vault.position.x, vault.position.z, contractIce);

    const hot = Math.max(s.alarm, s.taken.contract ?? 0);
    halo.material.color.set(0x7fd4ff).lerp(new THREE.Color(0xff3b22), hot).multiplyScalar(1.05);
    vaultLight.color.set(0xffa838).lerp(new THREE.Color(0xff2a10), hot);
    hoop.position.y = 1.9 + Math.sin(t * 0.8) * 0.15;
    hoop.rotation.set(Math.PI / 2 + Math.sin(t * 0.33) * 0.2, Math.cos(t * 0.27) * 0.18, t * 0.2);
    hoop.material.color.set(0x2f8fd0).lerp(new THREE.Color(0xff3b22), hot);
    vault.visible = s.stage > 0.01;
    vault.scale.setScalar(Math.max(0.001, s.stage));
    pillars.forEach((p, i) => { p.group.visible = i < layout.names.length && s.stage > 0.05; });
    vaultBeam.material.uniforms.strength.value = (0.2 * s.stage + contractIce * 0.6) * clamp((Math.hypot(camera.position.x, camera.position.z - vault.position.z) - 9) / 6);
    vaultBeam.material.uniforms.color.value.set(0x66ccff).lerp(new THREE.Color(0xff3b22), hot);
    pillars.forEach((p, i) => { p.group.position.y = i < layout.names.length ? -3 * (1 - clamp(s.stage * 1.6 - i * 0.15)) : 0; });

    for (let i = 0; i < flakes; i++) {
      snowAt[i * 3] = (rand(i) - 0.5) * 44 + Math.sin(t * 0.5 + i) * 0.5;
      snowAt[i * 3 + 1] = 13 - ((rand(i + 1) * 13 + t * (0.3 + rand(i + 2) * 0.6 + s.cold)) % 13);
      snowAt[i * 3 + 2] = (rand(i + 3) - 0.6) * 36;
    }
    snow.geometry.attributes.position.needsUpdate = true;

    const b = s.burst;
    spray.visible = !!b && b.age > 0 && b.age < 1;
    if (spray.visible) {
      const at = layout.nodes[b.node];
      for (let i = 0; i < sparks; i++) {
        const a = rand(i) * 7, up = rand(i + 1), speed = (1 + rand(i + 2) * 5) * (1 - (1 - b.age) ** 3);
        sparkAt[i * 3] = at.x + Math.cos(a) * speed * (1 - up * 0.5);
        sparkAt[i * 3 + 1] = 1.9 + up * speed - b.age * b.age * 3;
        sparkAt[i * 3 + 2] = at.z + Math.sin(a) * speed * (1 - up * 0.5);
      }
      spray.material.color.set(b.color);
      spray.material.opacity = 1 - b.age;
      spray.geometry.attributes.position.needsUpdate = true;
    }

    grade.uniforms.time.value = t;
    grade.uniforms.cold.value = s.cold;
    grade.uniforms.alarm.value = s.alarm;
    grade.uniforms.shock.value = s.shock;
    grade.uniforms.fade.value = s.fade;
    composer.render();
  }

  function resize(width, height, ratio) {
    aspect = width / height;
    camera.aspect = aspect;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
  }

  /** Screen position of a point above a node, for the HTML name tags. */
  const probe = new THREE.Vector3();
  function project(node, height) {
    probe.copy(layout.nodes[node]).setY(height).project(camera);
    return { x: (probe.x + 1) / 2, y: (1 - probe.y) / 2, ahead: probe.z < 1 };
  }

  return { cast, render, resize, project };
}

return createWorld;
};

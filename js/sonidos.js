const ruido = (() => {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let salida;
  let blanco;
  let soplido = null;

  function despertar() {
    if (!Contexto) return;
    if (!ctx) {
      ctx = new Contexto();
      salida = ctx.createDynamicsCompressor();
      const volumen = ctx.createGain();
      volumen.gain.value = 0.7;
      salida.connect(volumen).connect(ctx.destination);
      blanco = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = blanco.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    prepararMuestras();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  for (const gesto of ["pointerdown", "pointerup", "keydown"]) addEventListener(gesto, despertar, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  });

  const hay = () => ctx && ctx.state !== "closed" && !document.hidden;
  const azar = (a, b) => a + Math.random() * (b - a);

  function envolvente(t, vol, ataque, dura) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + dura);
    g.connect(salida);
    return g;
  }
  function roce({ en = 0, f = 2000, hasta = f, q = 1, dura = 0.05, vol = 0.3, ataque = 0.002, tipo = "bandpass" }) {
    if (!hay()) return;
    const t = ctx.currentTime + en;
    const n = ctx.createBufferSource();
    n.buffer = blanco;
    const filtro = ctx.createBiquadFilter();
    filtro.type = tipo;
    filtro.Q.value = q;
    filtro.frequency.setValueAtTime(f, t);
    filtro.frequency.exponentialRampToValueAtTime(hasta, t + ataque + dura);
    n.connect(filtro).connect(envolvente(t, vol, ataque, dura));
    n.start(t, Math.random());
    n.stop(t + ataque + dura + 0.05);
  }
  function nota({ en = 0, f = 440, hasta = f, dura = 0.1, vol = 0.2, ataque = 0.002, tipo = "sine" }) {
    if (!hay()) return;
    const t = ctx.currentTime + en;
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(hasta, t + ataque + dura);
    o.connect(envolvente(t, vol, ataque, dura));
    o.start(t);
    o.stop(t + ataque + dura + 0.05);
  }
  const clac = (en, tono, vol) => {
    roce({ en, f: 2600 * tono, q: 1.6, dura: 0.028, vol });
    nota({ en, f: 320 * tono, hasta: 140 * tono, dura: 0.05, vol: vol * 0.7, tipo: "triangle" });
  };
  const campana = (en, f, vol = 0.14) => {
    nota({ en, f, dura: 0.7, vol });
    nota({ en, f: f * 2.76, dura: 0.3, vol: vol * 0.35 });
  };

  const MUESTRAS = {
    piano: [37, 41, 45, 49, 53, 57, 61, 65, 69, 73, 77, 81, 85, 89],
    glock: [67, 72, 79, 84, 91, 96],
    violin: [55, 57, 59, 62, 66, 69, 72, 76],
    cello: [36, 40, 43, 47, 50, 53],
    cascabeles: [1, 2],
    trompa: [46, 50, 53, 57, 60, 74],
    spic: [40, 43, 47, 50, 53, 57, 60],
    timbal: [1, 2, 3, 4, 5, 6],
    platillo: [1, 2],
  };
  const BASE = new URL("../muestras/", document.currentScript?.src || location.href);
  const crudas = {};
  for (const [ins, notas] of Object.entries(MUESTRAS)) for (const n of notas) {
    crudas[`${ins}_${n}`] = fetch(new URL(`${ins}_${n}.mp3`, BASE), { priority: "low" }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  }
  const muestras = {};
  let muestrasListas = false;
  let descodificando = null;
  function prepararMuestras() {
    if (descodificando || !ctx) return;
    descodificando = Promise.all(Object.entries(MUESTRAS).flatMap(([ins, notas]) => notas.map(async (n) => {
      const datos = await crudas[`${ins}_${n}`];
      if (!datos) return;
      try {
        const b = await new Promise((ok, mal) => ctx.decodeAudioData(datos, ok, mal));
        (muestras[ins] ||= []).push([n, b]);
      } catch {}
    }))).then(() => {
      for (const l of Object.values(muestras)) l.sort((a, b) => a[0] - b[0]);
      muestrasListas = Object.keys(MUESTRAS).every((k) => muestras[k]?.length);
    });
  }
  const aMidi = (f) => 69 + 12 * Math.log2(f / 440);
  function tocarMuestra(g, ins, nota, t, vol, { dura = 0, suelta = 0.3, ataque = 0 } = {}) {
    const lista = muestras[ins];
    if (!lista) return;
    let [n, b] = lista[0];
    for (const m of lista) if (Math.abs(m[0] - nota) < Math.abs(n - nota)) [n, b] = m;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = 2 ** ((nota - n) / 12);
    const e = ctx.createGain();
    if (ataque) {
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(vol, t + ataque);
    } else e.gain.setValueAtTime(vol, t);
    let fin = t + b.duration / s.playbackRate.value;
    if (dura) {
      e.gain.setValueAtTime(vol, t + Math.max(dura, ataque));
      e.gain.setTargetAtTime(0, t + Math.max(dura, ataque), suelta / 3);
      fin = Math.min(fin, t + Math.max(dura, ataque) + suelta * 1.5);
    }
    s.connect(e).connect(g);
    s.start(t);
    s.stop(fin);
  }

  const HZ = { C: 523.25, D: 587.33, E: 659.26, F: 698.46, G: 783.99 };
  const MELODIA = (
    "E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 " +
    "E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4"
  ).split(" ").map((n) => [HZ[n[0]], Number(n.slice(1))]);
  const BAJOS = "CCCCFCGGCCCCFCGC".split("").map((n) => HZ[n] / 4);
  const PULSO = 0.34;
  let villa = null;
  let esperaMuestras = 0;
  let finBanda = 0;

  const NEGRA = 60 / 72;
  const COMPAS = NEGRA * 4;
  const hz = (s) => {
    const m = /^([A-G])(#?)(\d)$/.exec(s);
    return 440 * 2 ** ((12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) - 69) / 12);
  };
  const ACORDES = [
    "A2 E3 A3 C4 E4", "F2 C3 F3 A3 C4", "C3 G3 C4 E4 G4", "G2 D3 G3 B3 D4",
    "A2 E3 A3 C4 E4", "F2 C3 F3 A3 C4", "C3 G3 C4 E4 G4", "E2 B2 E3 G#3 D4",
    "A2 E3 A3 C4 E4", "F2 C3 F3 A3 C4", "C3 G3 C4 E4 G4", "G2 D3 G3 B3 D4",
    "F2 C3 F3 A3 C4", "G2 D3 G3 B3 D4", "C3 G3 C4 E4 G4", "F2 C3 F3 A3 C4",
    "C3 G3 C4 E4 G4",
  ].map((a) => a.split(" ").map(hz));
  const CANTO = [
    "0 E5 1, 1 D5 .5, 1.5 C5 .5, 2 D5 1, 3 E5 1", "0 F5 1.5, 1.5 E5 .5, 2 C5 2", "0 G4 1, 1 C5 1, 2 E5 1, 3 D5 1", "0 D5 2.5, 2.5 B4 1.5",
    "0 A4 1, 1 C5 1, 2 E5 1.5, 3.5 D5 .5", "0 C5 1, 1 A4 1, 2 F5 2", "0 E5 1.5, 1.5 D5 .5, 2 C5 1, 3 G4 1", "0 G#4 2, 2 B4 1, 3 D5 1",
    "0 C5 2.5, 2.5 B4 .5, 3 E5 1", "0 A5 1.5, 1.5 G5 .5, 2 F5 1, 3 E5 1", "0 G5 2, 2 E5 1, 3 C5 1", "0 D5 3",
    "0 C5 .5, .5 F5 .5, 1 A5 1, 2 G5 1, 3 F5 1", "0 G5 1, 1 A5 1, 2 B5 1, 3 D6 1", "0 E6 2, 2 D6 1, 3 C6 1", "0 A5 2, 2 G5 2",
    "0 C6 4",
  ].map((c) => c.split(", ").map((n) => { const [en, nota, d] = n.split(" "); return [+en, hz(nota), +d]; }));
  const FUERZA = [[0, 0.55], [5, 0.7], [12, 0.55], [24, 0.6], [27, 0.7], [38, 0.65], [42, 0.85], [46, 1], [50, 0.85], [56, 0.7]];
  const fuerza = (t) => {
    for (let i = 1; i < FUERZA.length; i++) if (t <= FUERZA[i][0]) { const [a, b] = [FUERZA[i - 1], FUERZA[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]); }
    return 0.7;
  };
  let banda = null;
  let sala = null;
  function cajitaBanda(g, t, f, dura, vol) {
    for (const [k, a, d] of [[1, 1, dura], [2, 0.3, dura * 0.35], [5.4, 0.08, 0.25]]) {
      const o = ctx.createOscillator();
      o.type = k === 1 ? "triangle" : "sine";
      o.frequency.value = f * k;
      const e = ctx.createGain();
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(vol * a, t + 0.01);
      e.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3);
      o.connect(e).connect(g);
      o.start(t);
      o.stop(t + d + 0.4);
    }
  }
  function cuerdasBanda(g, t, notas, dura, vol) {
    const e = ctx.createGain();
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 1100;
    filtro.Q.value = 0.4;
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vol, t + Math.min(1.2, dura * 0.4));
    e.gain.setValueAtTime(vol, t + dura - 0.2);
    e.gain.linearRampToValueAtTime(0, t + dura + 0.9);
    e.connect(filtro).connect(g);
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 4.8;
    vg.gain.value = 3;
    vib.connect(vg);
    vib.start(t);
    vib.stop(t + dura + 1);
    for (const f of notas) for (const d of [-7, 0, 6]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = d;
      vg.connect(o.detune);
      o.connect(e);
      o.start(t);
      o.stop(t + dura + 1);
    }
  }
  const melodia = (lista) => lista.map((c) => c.split(", ").map((n) => { const [en, nota, d] = n.split(" "); return [+en, hz(nota), +d]; }));
  const NANA = melodia([
    "0 A4 2, 2 C5 1, 3 B4 1", "0 A4 3, 3 G4 1", "0 E4 2, 2 G4 1, 3 C5 1", "0 B4 3, 3 D5 1",
    "0 C5 2, 2 E5 1, 3 D5 1", "0 C5 3, 3 A4 1", "0 G4 2, 2 E4 1, 3 G4 1", "0 G#4 3, 3 B4 1",
    "0 A4 2, 2 C5 1, 3 E5 1", "0 F5 2, 2 E5 1, 3 C5 1", "0 E5 2, 2 D5 1, 3 C5 1", "0 D5 4",
    "0 C5 1, 1 F5 1, 2 A5 2", "0 G5 1, 1 B4 1, 2 D5 1, 3 G5 1", "0 E5 2, 2 G5 1, 3 C6 1", "0 A5 2, 2 F5 1, 3 A5 1",
    "0 C5 4",
  ]);
  const COPLA = melodia([
    "0 E5 .5, .5 E5 .5, 1 D5 .5, 1.5 C5 1, 2.5 A4 1.5", "0 C5 .5, .5 C5 .5, 1 A4 .5, 1.5 C5 1, 2.5 D5 1.5", "0 E5 .5, .5 E5 .5, 1 G5 .5, 1.5 E5 1, 2.5 C5 1.5", "0 D5 1.5, 1.5 B4 .5, 2 D5 2",
    "0 E5 .5, .5 E5 .5, 1 D5 .5, 1.5 C5 1, 2.5 E5 1.5", "0 F5 .5, .5 F5 .5, 1 E5 .5, 1.5 C5 1, 2.5 A4 1.5", "0 G4 .5, .5 C5 .5, 1 E5 .5, 1.5 D5 1, 2.5 C5 1.5", "0 B4 2, 2 G#4 2",
    "0 A4 .5, .5 C5 .5, 1 E5 .5, 1.5 A5 1, 2.5 G5 1.5", "0 F5 .5, .5 A5 .5, 1 G5 .5, 1.5 F5 1, 2.5 E5 1.5", "0 E5 .5, .5 G5 .5, 1 E5 .5, 1.5 D5 1, 2.5 C5 1.5", "0 D5 3",
    "0 A5 1, 1 G5 .5, 1.5 F5 .5, 2 C5 2", "0 B4 .5, .5 D5 .5, 1 G5 1, 2 A5 1, 3 B5 1", "0 C6 1.5, 1.5 G5 .5, 2 E5 2", "0 F5 1, 1 A5 1, 2 G5 2",
    "0 C6 4",
  ]);
  const osc = (g, tipo, f, t, fin) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(g); o.start(t); o.stop(fin); return o; };
  const envolver = (g, t, vol, ataque, cae, fin) => {
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vol, t + ataque);
    e.gain.setTargetAtTime(0.0001, t + ataque, cae);
    e.gain.setValueAtTime(e.gain.value, fin - 0.02);
    e.connect(g);
    return e;
  };
  function pianoBanda(g, t, f, dura, vol) {
    const fin = t + Math.min(dura + 1.2, 5);
    const e = ctx.createGain();
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(Math.min(9000, f * 9), t);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), fin);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vol, t + 0.006);
    e.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.4);
    e.gain.setTargetAtTime(0.0001, t + dura, 0.35);
    e.connect(filtro).connect(g);
    for (const [k, a] of [[1, 1], [2, 0.45], [3, 0.18], [4, 0.1]]) {
      const ga = ctx.createGain();
      ga.gain.value = a;
      ga.connect(e);
      osc(ga, "sine", f * k * (1 + (k - 1) * 0.0008), t, fin);
    }
  }
  function campanita(g, t, f, vol) {
    for (const [k, a, d] of [[1, 1, 0.5], [2.76, 0.35, 0.18], [5.4, 0.12, 0.08]]) osc(envolver(g, t, vol * a, 0.003, d, t + 2.2), "sine", f * k, t, t + 2.2);
  }
  function cascabel(g, t, vol) {
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = 7500;
    filtro.Q.value = 1.5;
    filtro.connect(g);
    for (let k = 0; k < 3; k++) {
      const n = ctx.createBufferSource();
      n.buffer = blanco;
      const e = envolver(filtro, t + k * 0.012, vol * (1 - k * 0.25), 0.002, 0.03, t + 0.25);
      n.connect(e);
      n.start(t + k * 0.012, azar(0, 1.5), 0.2);
    }
  }
  function pizzicato(g, t, f, vol) {
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = f * 4;
    filtro.connect(g);
    osc(envolver(filtro, t, vol, 0.004, 0.12, t + 0.7), "triangle", f, t, t + 0.7);
  }
  function pulsada(g, t, f, vol, cae = 0.5, brillo = 6) {
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(f * brillo, t);
    filtro.frequency.exponentialRampToValueAtTime(f * 1.5, t + cae);
    filtro.connect(g);
    const e = envolver(filtro, t, vol, 0.003, cae, t + cae * 5);
    osc(e, "sawtooth", f, t, t + cae * 5);
    const s = ctx.createGain();
    s.gain.value = 0.6;
    s.connect(e);
    osc(s, "sine", f, t, t + cae * 5);
  }
  function flauta(g, t, f, dura, vol, soplo = true) {
    const fin = t + dura + 0.5;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vol, t + 0.07);
    e.gain.setValueAtTime(vol * 0.85, t + Math.max(0.08, dura - 0.05));
    e.gain.linearRampToValueAtTime(0, t + dura + 0.25);
    e.connect(g);
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 5.2;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(9, t + Math.min(0.6, dura));
    vib.connect(vg);
    vib.start(t);
    vib.stop(fin);
    vg.connect(osc(e, "sine", f, t, fin).detune);
    const ar = ctx.createGain();
    ar.gain.value = soplo ? 0.12 : 0.22;
    ar.connect(e);
    vg.connect(osc(ar, "triangle", f * (soplo ? 2 : 1), t, fin).detune);
    if (soplo) {
      const n = ctx.createBufferSource();
      n.buffer = blanco;
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = f * 2;
      filtro.Q.value = 3;
      const ng = ctx.createGain();
      ng.gain.value = 0.18;
      n.connect(filtro).connect(ng).connect(e);
      n.start(t, azar(0, 1), dura + 0.3);
    }
  }
  const VERSIONES = {
    real(g, c, t, v, fin, [bajo, ...resto]) {
      const largo = fin ? 5 : COMPAS + 0.1;
      tocarMuestra(g, "cello", aMidi(bajo), t, 0.16 * v * v, { dura: largo, suelta: 1.4, ataque: 0.5 });
      for (const f of resto.slice(1, 4)) tocarMuestra(g, "violin", aMidi(f), t, 0.07 * v * v, { dura: largo, suelta: 1.4, ataque: 0.9 });
      if (!fin) [bajo, resto[0], resto[1], resto[2], resto[3], resto[2], resto[1], resto[0]].forEach((f, i) => tocarMuestra(g, "piano", aMidi(f), t + (i * NEGRA) / 2, (i ? 0.1 : 0.16) * v, { dura: NEGRA * 1.6, suelta: 0.7 }));
      else [bajo, ...resto].forEach((f, i) => tocarMuestra(g, "piano", aMidi(f), t + i * 0.07, 0.16, { dura: 4.5, suelta: 1.5 }));
      for (const [en, f, d] of CANTO[c]) {
        tocarMuestra(g, "piano", aMidi(f), t + en * NEGRA, 0.3 * v, { dura: d * NEGRA + 0.15, suelta: 0.6 });
        tocarMuestra(g, "glock", aMidi(f), t + en * NEGRA, 0.1 * v);
      }
      if (c >= 12 && !fin) for (let k = 0; k < 8; k++) tocarMuestra(g, "cascabeles", 1 + (k % 2), t + (k * NEGRA) / 2, (k % 2 ? 0.05 : 0.09) * v);
      if (fin) tocarMuestra(g, "cascabeles", 1, t, 0.1);
    },
    cajita(g, c, t, v, fin, [bajo, ...resto]) {
      cuerdasBanda(g, t, [bajo, ...resto.slice(1, 4)], fin ? 4.5 : COMPAS, 0.035 * v * v);
      if (!fin) [resto[1], resto[2], resto[3], resto[2]].forEach((f, i) => cajitaBanda(g, t + i * NEGRA, f * 2, 1.2, 0.025 * v));
      for (const [en, f, d] of CANTO[c]) cajitaBanda(g, t + en * NEGRA, f, d * NEGRA + 0.4, 0.09 * v);
    },
    piano(g, c, t, v, fin, [bajo, ...resto]) {
      pianoBanda(g, t, bajo, fin ? 4 : COMPAS, 0.16 * v);
      if (!fin) [resto[0], resto[1], resto[2], resto[3], resto[2], resto[1], resto[0], resto[1]].forEach((f, i) => pianoBanda(g, t + (i * NEGRA) / 2, f, NEGRA * 0.9, 0.05 * v));
      else resto.forEach((f, i) => pianoBanda(g, t + i * 0.08, f, 4, 0.06 * v));
      for (const [en, f, d] of CANTO[c]) pianoBanda(g, t + en * NEGRA, f, d * NEGRA, 0.13 * v);
    },
    campanillas(g, c, t, v, fin, [bajo, ...resto]) {
      cuerdasBanda(g, t, [bajo, ...resto.slice(1, 4)], fin ? 4.5 : COMPAS, 0.018 * v * v);
      if (!fin) {
        for (const [en, f] of [[0, bajo], [1, resto[0]], [2, bajo], [3, resto[0]]]) pizzicato(g, t + en * NEGRA, f, 0.11 * v);
        if (c >= 2) for (let k = 0; k < 8; k++) cascabel(g, t + (k * NEGRA) / 2, (k % 2 ? 0.05 : 0.09) * v);
      } else {
        pizzicato(g, t, bajo, 0.12);
        for (let k = 0; k < 10; k++) cascabel(g, t + k * 0.05, 0.08 * (1 - k / 10));
        resto.forEach((f, i) => campanita(g, t + 0.15 + i * 0.09, f * 2, 0.05));
      }
      for (const [en, f] of CANTO[c]) campanita(g, t + en * NEGRA, f, 0.1 * v);
    },
    nana(g, c, t, v, fin, [bajo, ...resto]) {
      cuerdasBanda(g, t, [bajo, ...resto.slice(1, 4)], fin ? 4.5 : COMPAS, 0.016 * v * v);
      if (!fin) [bajo, resto[0], resto[1], resto[2], resto[3], resto[2], resto[1], resto[0]].forEach((f, i) => pulsada(g, t + (i * NEGRA) / 2, f, 0.05 * v, 0.45, 4));
      else [bajo, ...resto].forEach((f, i) => pulsada(g, t + i * 0.12, f, 0.06, 0.9, 4));
      for (const [en, f, d] of NANA[c]) flauta(g, t + en * NEGRA, f, d * NEGRA, 0.1 * v);
    },
    guitarra(g, c, t, v, fin, [bajo, ...resto]) {
      if (!fin) {
        const toque = [bajo, resto[2], resto[1], resto[3], resto[0], resto[2], resto[1], resto[3]];
        toque.forEach((f, i) => pulsada(g, t + (i * NEGRA) / 2, f, (i % 4 === 0 ? 0.075 : 0.05) * v, i % 4 === 0 ? 0.6 : 0.35, 7));
      } else [bajo, ...resto].forEach((f, i) => pulsada(g, t + i * 0.035, f, 0.07, 1, 7));
      for (const [en, f, d] of COPLA[c]) flauta(g, t + en * NEGRA, f, d * NEGRA * 0.92, 0.085 * v, false);
    },
  };
  function compasBanda() {
    if (!banda) return;
    const tocar = VERSIONES[banda.estilo] || VERSIONES.cajita;
    while (banda.c < ACORDES.length && banda.t0 + banda.c * COMPAS < ctx.currentTime + 1.2) {
      const c = banda.c++;
      const t = Math.max(banda.t0 + c * COMPAS, ctx.currentTime + 0.01);
      tocar(banda.g, c, t, fuerza(c * COMPAS), c === ACORDES.length - 1, ACORDES[c]);
    }
    if (banda.c >= ACORDES.length) clearInterval(banda.reloj);
  }
  function sonar(f, t, dura, vol, tipo) {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(villa.g);
    o.start(t);
    o.stop(t + dura + 0.05);
  }
  const VILLANCICO_MIAU = true;
  function miau(g, t, f, dura, vol) {
    const d = Math.max(0.15, dura);
    const fin = t + d + 0.06;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vol, t + 0.025);
    e.gain.setValueAtTime(vol, t + d * 0.75);
    e.gain.linearRampToValueAtTime(0, fin);
    e.connect(g);
    const boca = [[0.32, 4], [0.22, 7]].map(([a, q]) => {
      const b = ctx.createBiquadFilter();
      b.type = "bandpass";
      b.Q.value = q;
      const ga = ctx.createGain();
      ga.gain.value = a * 6;
      b.connect(ga).connect(e);
      return b;
    });
    for (const [k, f1, f2] of [[0, 320, 1200], [0.18, 380, 2700], [0.4, 950, 1600], [0.78, 800, 1300], [1, 450, 850]]) {
      const en = t + k * d;
      boca[0].frequency[k ? "linearRampToValueAtTime" : "setValueAtTime"](f1, en);
      boca[1].frequency[k ? "linearRampToValueAtTime" : "setValueAtTime"](f2, en);
    }
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 6.5;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(d > 0.4 ? 22 : 8, t + d);
    vib.connect(vg);
    vib.start(t);
    vib.stop(fin);
    for (const [tipo, a] of [["sawtooth", 1], ["triangle", 0.8]]) {
      const o = ctx.createOscillator();
      o.type = tipo;
      o.frequency.setValueAtTime(f * 0.9, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, t + Math.min(0.08, d * 0.3));
      o.frequency.setValueAtTime(f * 1.02, t + d * 0.65);
      o.frequency.exponentialRampToValueAtTime(f * 0.84, fin);
      vg.connect(o.detune);
      const ga = ctx.createGain();
      ga.gain.value = a;
      o.connect(ga);
      for (const b of boca) ga.connect(b);
      o.start(t);
      o.stop(fin);
    }
  }
  function programar() {
    if (!villa || !hay()) return;
    while (villa.t < ctx.currentTime + 0.4) {
      const [f, tiempos] = MELODIA[villa.i];
      if (VILLANCICO_MIAU) {
        miau(villa.g, villa.t, f, tiempos * PULSO * 0.92, 0.065);
        if (muestrasListas) tocarMuestra(villa.g, "glock", aMidi(f) + 12, villa.t, 0.035);
      } else if (muestrasListas) {
        tocarMuestra(villa.g, "piano", aMidi(f), villa.t, 0.2, { dura: tiempos * PULSO + 0.15, suelta: 0.5 });
        tocarMuestra(villa.g, "glock", aMidi(f) + 12, villa.t, 0.07);
      } else {
        sonar(f, villa.t, 0.5 + tiempos * 0.25, 0.09, "triangle");
        sonar(f * 2, villa.t, 0.25, 0.025, "sine");
      }
      for (let k = 0; k < tiempos; k += 0.5) {
        const p = villa.pulsos + k;
        const bajo = BAJOS[Math.floor(p / 4) % BAJOS.length];
        if (p % 2 !== 0) continue;
        if (muestrasListas) tocarMuestra(villa.g, "piano", aMidi(bajo), villa.t + k * PULSO, 0.13, { dura: PULSO * 1.8, suelta: 0.4 });
        else sonar(bajo, villa.t + k * PULSO, 0.6, 0.06, "sine");
      }
      villa.t += tiempos * PULSO;
      villa.pulsos += tiempos;
      if (++villa.i === MELODIA.length) { villa.i = 0; villa.pulsos = 0; villa.t += PULSO * 2; }
    }
  }

  return {
    preparar: despertar,
    sacar: () => roce({ f: 900, hasta: 3200, q: 0.8, dura: 0.22, ataque: 0.05, vol: 0.16 }),
    guardar: () => { roce({ f: 2600, hasta: 900, q: 0.8, dura: 0.12, ataque: 0.02, vol: 0.12 }); clac(0.1, 0.8, 0.3); },
    girar: () => roce({ f: 350, hasta: 1100, q: 0.7, dura: 0.35, ataque: 0.15, vol: 0.14 }),
    iman: () => clac(0, 1.6, 0.12),
    meter: () => { roce({ f: 1800, hasta: 700, q: 1, dura: 0.12, ataque: 0.02, vol: 0.2 }); clac(0.12, 0.9, 0.35); clac(0.3, 0.55, 0.55); },
    expulsar: () => { clac(0, 0.7, 0.45); nota({ en: 0.03, f: 190, hasta: 420, dura: 0.14, vol: 0.08, tipo: "triangle" }); },
    tecla: () => { clac(0, 1.1, 0.35); clac(0.07, 1.5, 0.12); },
    papel: () => { for (let i = 0; i < 5; i++) roce({ en: i * 0.4 + azar(0, 0.08), f: 3600, hasta: 5200, q: 0.9, dura: 0.14, ataque: 0.05, vol: 0.08 }); },
    flores: (n) => [0, 0.09, 0.18].forEach((en, i) => nota({ en, f: 330 * 2 ** ((n * 2 + i * 4) / 12), hasta: 520 * 2 ** ((n * 2 + i * 4) / 12), dura: 0.09, vol: 0.14 })),
    palanca: () => { for (let i = 0; i < 6; i++) roce({ en: i * 0.04, f: 2100 + i * 160, q: 3, dura: 0.018, vol: 0.3 }); nota({ en: 0.28, f: 95, hasta: 60, dura: 0.16, vol: 0.4, tipo: "triangle" }); },
    enganche: () => { clac(0, 0.5, 0.6); nota({ f: 95, hasta: 48, dura: 0.2, vol: 0.5, tipo: "triangle" }); },
    granada: () => { nota({ f: azar(150, 240), hasta: 70, dura: 0.08, vol: azar(0.1, 0.22), tipo: "triangle" }); roce({ f: azar(400, 900), q: 0.8, dura: 0.04, vol: 0.1, tipo: "lowpass" }); },
    llave: () => { for (let i = 0; i < 9; i++) campana(0.25 + i * 0.09 + azar(0, 0.05), azar(2300, 4600), 0.05 * (1 - i / 11)); },
    cerradura: () => { clac(0, 1.3, 0.35); clac(0.14, 0.6, 0.6); nota({ en: 0.14, f: 120, hasta: 60, dura: 0.16, vol: 0.35, tipo: "triangle" }); [659, 831, 988, 1319].forEach((f, i) => campana(0.6 + i * 0.13, f, 0.08)); },
    brindis: () => { nota({ f: 260, hasta: 900, dura: 0.05, vol: 0.4, tipo: "triangle" }); roce({ f: 900, q: 0.7, dura: 0.06, vol: 0.4 }); roce({ en: 0.08, f: 6500, q: 0.6, dura: 1.6, ataque: 0.1, vol: 0.07 }); campana(1.15, 2093, 0.09); campana(1.19, 2637, 0.08); },
    carraca: () => roce({ f: 2300, q: 3, dura: 0.016, vol: 0.22 }),
    rodillo: () => roce({ f: azar(1300, 1700), q: 4, dura: 0.014, vol: 0.12 }),
    parar: (i) => { nota({ f: 150 + i * 25, hasta: 70, dura: 0.12, vol: 0.45, tipo: "triangle" }); clac(0, 0.8 + i * 0.1, 0.3); },
    nada: () => { nota({ en: 0.1, f: 330, hasta: 300, dura: 0.16, vol: 0.12, tipo: "triangle" }); nota({ en: 0.3, f: 247, hasta: 200, dura: 0.3, vol: 0.12, tipo: "triangle" }); },
    premio: () => {
      [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => campana(0.1 + i * 0.11, f));
      for (let i = 0; i < 26; i++) campana(0.9 + i * 0.05 + azar(0, 0.03), azar(1900, 3400), 0.035);
    },
    voz: (gato) => { const f = ({ negro: 400, morena: 335, clara: 372, narra: 340 }[gato] || 590) * azar(0.88, 1.16); nota({ f, hasta: f * 1.12, dura: 0.045, ataque: 0.006, vol: 0.11, tipo: "triangle" }); },
    maullar(gato, en = 0) {
      const f = gato === "negro" ? 520 : 690;
      nota({ en, f: f * 0.8, hasta: f * 1.25, ataque: 0.04, dura: 0.12, vol: 0.12, tipo: "triangle" });
      nota({ en: en + 0.12, f: f * 1.25, hasta: f * 0.72, ataque: 0.03, dura: 0.26, vol: 0.14, tipo: "triangle" });
      nota({ en: en + 0.12, f: f * 2.5, hasta: f * 1.44, ataque: 0.03, dura: 0.16, vol: 0.04 });
    },
    cartel: () => { nota({ en: 0.3, f: 170, hasta: 80, dura: 0.12, vol: 0.4, tipo: "triangle" }); clac(0.3, 0.7, 0.4); clac(0.5, 0.9, 0.15); },
    zarpazo: () => { roce({ f: 1500, hasta: 3800, q: 0.8, dura: 0.12, ataque: 0.01, vol: 0.22 }); nota({ en: 0.03, f: 240, hasta: 110, dura: 0.1, vol: 0.25, tipo: "triangle" }); },
    patitas: () => { nota({ f: 210, hasta: 90, dura: 0.09, vol: 0.3 }); roce({ f: 700, q: 0.7, dura: 0.06, vol: 0.12, tipo: "lowpass" }); },
    cajita: (notas) => notas.forEach(([en, f, dura, vol]) => { nota({ en, f, dura, vol, ataque: 0.012, tipo: "triangle" }); nota({ en, f: f * 2, dura: dura * 0.35, vol: vol * 0.3 }); }),
    idea: () => { campana(0, 1047, 0.08); campana(0.08, 1568, 0.08); },
    brotar: () => { nota({ f: 180, hasta: 620, dura: 0.16, vol: 0.2, tipo: "triangle" }); clac(0.16, 0.7, 0.3); },
    beso: () => { nota({ f: 1250, hasta: 1900, dura: 0.07, vol: 0.12, tipo: "sine" }); roce({ en: 0.02, f: 3200, q: 1.4, dura: 0.03, vol: 0.12 }); campana(0.12, 2093, 0.04); },
    pillada: () => { nota({ f: 988, dura: 0.07, vol: 0.1, tipo: "square" }); nota({ en: 0.09, f: 1319, dura: 0.28, vol: 0.1, tipo: "square" }); },
    desplegar: (n) => { for (let i = 0; i < 7; i++) roce({ en: azar(0, 0.6), f: azar(2200, 3600) + n * 180, hasta: azar(3800, 5600), q: 1.1, dura: azar(0.05, 0.13), ataque: 0.02, vol: azar(0.05, 0.11) }); },
    guitarra: (desde = 0) => [[220, 330, 440, 523], [196, 294, 392, 494], [175, 262, 349, 440], [165, 247, 330, 415, 494, 659]].forEach((acorde, a) => acorde.forEach((f, i) => {
      const en = desde + a * 0.78 + i * 0.1;
      nota({ en, f, dura: a === 3 ? 2 : 0.9, vol: 0.13, tipo: "triangle" });
      nota({ en, f: f * 2, dura: 0.35, vol: 0.04 });
      roce({ en, f: 2800, q: 1, dura: 0.012, vol: 0.05 });
    })),
    epica() {
      if (!hay()) return;
      if (!muestrasListas) return ruido.guitarra(6.8);
      const g = ctx.createGain();
      g.gain.value = 1;
      g.connect(salida);
      const t0 = ctx.currentTime + 0.05;
      const P = 0.6;
      const en = (compas, pulso = 0) => t0 + (compas * 3 + pulso) * P;
      const acordes = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]];
      acordes.forEach(([r], c) => {
        [0, 0, 7, 0, 12, 7].forEach((s, k) => tocarMuestra(g, "spic", r + s - 12 + (c === 3 && k > 3 ? 12 : 0), en(c, k / 2), (k % 2 ? 0.09 : 0.13) * (0.65 + c * 0.17)));
        tocarMuestra(g, "trompa", r, en(c), 0.1 + c * 0.02, { dura: 3 * P - 0.05, suelta: 0.25, ataque: 0.12 });
        tocarMuestra(g, "trompa", r + (c === 1 || c === 2 ? 7 : 3) + (c === 3 ? 1 : 0), en(c), 0.07 + c * 0.015, { dura: 3 * P - 0.05, suelta: 0.25, ataque: 0.15 });
        if (c < 3) {
          tocarMuestra(g, "timbal", c === 0 ? 1 : 2, en(c), 0.32);
          tocarMuestra(g, "timbal", 4, en(c, 2), 0.14);
          tocarMuestra(g, "timbal", 4, en(c, 2.5), 0.17);
        }
      });
      [[0, 0, 62, 2], [0, 2, 69, 1], [1, 0, 70, 1], [1, 1, 69, 1], [1, 2, 67, 1], [2, 0, 67, 1], [2, 1, 64, 0.5], [2, 1.5, 65, 0.5], [2, 2, 67, 1], [3, 0, 69, 3]].forEach(([c, p, n, d]) =>
        tocarMuestra(g, "trompa", n, en(c, p), 0.19 + c * 0.03, { dura: d * P - 0.04, suelta: 0.18, ataque: 0.04 }));
      tocarMuestra(g, "timbal", 6, en(3), 0.3, { dura: 3 * P, suelta: 0.05, ataque: 3 * P });
      tocarMuestra(g, "platillo", 2, en(4) - 1.1, 0.16, { dura: 1.15, suelta: 0.1 });
      const fin = en(4);
      [50, 57, 62, 66, 69].forEach((n, i) => tocarMuestra(g, "trompa", n, fin, i > 2 ? 0.26 : 0.2, { dura: 1.8, suelta: 0.9, ataque: 0.03 }));
      [38, 50].forEach((n) => tocarMuestra(g, "spic", n, fin, 0.16));
      tocarMuestra(g, "timbal", 1, fin, 0.4);
      tocarMuestra(g, "platillo", 1, fin, 0.28);
    },
    anochecer: () => [1319, 988, 831, 659, 831, 988, 1319, 1661].forEach((f, i) => campana(0.9 + i * 0.36, f, 0.06)),
    musicaPrologo(si, calma = false, desde = 0, estilo = "cajita") {
      if (!si) {
        if (!banda) return;
        const g = banda.g;
        if (calma && banda.c >= ACORDES.length) {
          finBanda = banda.t0 + (ACORDES.length - 1) * COMPAS + 4.5;
          setTimeout(() => g.disconnect(), (finBanda - ctx.currentTime + 3) * 1000);
          banda = null;
          return;
        }
        clearInterval(banda.reloj);
        g.gain.setTargetAtTime(0, ctx.currentTime, calma ? 0.6 : 0.08);
        setTimeout(() => g.disconnect(), calma ? 4000 : 800);
        banda = null;
        return;
      }
      if (banda) return true;
      if (!hay() || ctx.state !== "running") return false;
      if (estilo === "real" && !muestrasListas) {
        prepararMuestras();
        esperaMuestras ||= performance.now();
        if (performance.now() - esperaMuestras < 5000) return false;
        estilo = "cajita";
      }
      if (!sala) {
        const largo = ctx.sampleRate * 2.8;
        const ir = ctx.createBuffer(2, largo, ctx.sampleRate);
        for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 2.6; }
        sala = ctx.createConvolver();
        sala.buffer = ir;
        const mojado = ctx.createGain();
        mojado.gain.value = 0.35;
        sala.connect(mojado).connect(salida);
      }
      const g = ctx.createGain();
      const seco = ctx.createGain();
      seco.gain.value = 0.8;
      g.connect(seco).connect(salida);
      g.connect(sala);
      const c = Math.max(0, Math.ceil(desde / COMPAS - 0.05));
      banda = { t0: ctx.currentTime + 0.05 + c * COMPAS - desde, c, g, estilo, reloj: setInterval(compasBanda, 250) };
      compasBanda();
      return true;
    },
    compasPrologo(reloj) {
      if (!banda || !ctx) return;
      const t0 = ctx.currentTime + 0.05 - reloj;
      if (t0 > banda.t0 + 0.04) banda.t0 = t0;
    },
    restoPrologo: () => (ctx ? Math.max(0, finBanda - ctx.currentTime) : 0),
    villancico(si) {
      if (!si) {
        if (!villa) return;
        clearInterval(villa.reloj);
        villa.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        const g = villa.g;
        setTimeout(() => g.disconnect(), 600);
        villa = null;
        return;
      }
      if (villa || !hay()) return;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
      g.connect(salida);
      villa = { t: ctx.currentTime + 0.2, i: 0, pulsos: 0, g, reloj: setInterval(programar, 100) };
      programar();
    },
    soplo(si) {
      if (si === Boolean(soplido) || (si && !hay())) return;
      const t = ctx.currentTime;
      if (si) {
        const n = ctx.createBufferSource();
        n.buffer = blanco;
        n.loop = true;
        const filtro = ctx.createBiquadFilter();
        filtro.type = "bandpass";
        filtro.frequency.value = 4200;
        filtro.Q.value = 0.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.014, t + 0.5);
        n.connect(filtro).connect(g).connect(salida);
        n.start(t);
        soplido = { n, g };
      } else {
        soplido.g.gain.setTargetAtTime(0, t, 0.06);
        soplido.n.stop(t + 0.5);
        soplido = null;
      }
    },
  };
})();

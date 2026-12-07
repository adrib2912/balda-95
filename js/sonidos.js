// Sonidos de objetos (tapa, teclas, papel, palanca...) fabricados con Web Audio, sin archivos.
// El navegador no deja sonar nada hasta el primer toque: antes de eso, estas funciones no hacen nada.
const ruido = (() => {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let salida;
  let blanco; // dos segundos de ruido blanco, la materia prima de casi todo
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
  // Ráfaga de ruido filtrado: roces, golpes secos, crujidos.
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

  /* Villancico del radiocasete en la intro: «Jingle Bells» (de dominio público) como una cajita de música, con un bajo suave. */
  const HZ = { C: 523.25, D: 587.33, E: 659.26, F: 698.46, G: 783.99 };
  const MELODIA = (
    "E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 " +
    "E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4"
  ).split(" ").map((n) => [HZ[n[0]], Number(n.slice(1))]);
  const BAJOS = "CCCCFCGGCCCCFCGC".split("").map((n) => HZ[n] / 4); // un acorde por compás de cuatro tiempos
  const PULSO = 0.34; // segundos por tiempo
  let villa = null; // { t, i, pulsos, g, reloj }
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
  function programar() {
    if (!villa || !hay()) return;
    while (villa.t < ctx.currentTime + 0.4) {
      const [f, tiempos] = MELODIA[villa.i];
      sonar(f, villa.t, 0.5 + tiempos * 0.25, 0.09, "triangle");
      sonar(f * 2, villa.t, 0.25, 0.025, "sine"); // el brillo de la púa
      for (let k = 0; k < tiempos; k += 0.5) {
        const p = villa.pulsos + k;
        if (p % 2 === 0) sonar(BAJOS[Math.floor(p / 4) % BAJOS.length], villa.t + k * PULSO, 0.6, 0.06, "sine");
      }
      villa.t += tiempos * PULSO;
      villa.pulsos += tiempos;
      if (++villa.i === MELODIA.length) { villa.i = 0; villa.pulsos = 0; villa.t += PULSO * 2; } // un respiro y vuelta a empezar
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
    // Los gatitos: vocecita con cada letra, maullido y gestos.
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
    // Cajita de música del prólogo: [segundos, frecuencia, duración, volumen] por nota.
    cajita: (notas) => notas.forEach(([en, f, dura, vol]) => { nota({ en, f, dura, vol, ataque: 0.012, tipo: "triangle" }); nota({ en, f: f * 2, dura: dura * 0.35, vol: vol * 0.3 }); }),
    idea: () => { campana(0, 1047, 0.08); campana(0.08, 1568, 0.08); },
    brotar: () => { nota({ f: 180, hasta: 620, dura: 0.16, vol: 0.2, tipo: "triangle" }); clac(0.16, 0.7, 0.3); },
    beso: () => { nota({ f: 1250, hasta: 1900, dura: 0.07, vol: 0.12, tipo: "sine" }); roce({ en: 0.02, f: 3200, q: 1.4, dura: 0.03, vol: 0.12 }); campana(0.12, 2093, 0.04); },
    pillada: () => { nota({ f: 988, dura: 0.07, vol: 0.1, tipo: "square" }); nota({ en: 0.09, f: 1319, dura: 0.28, vol: 0.1, tipo: "square" }); },
    // La maqueta de papel: láminas que se levantan, unas notas de guitarra y las luces de la noche.
    desplegar: (n) => { for (let i = 0; i < 7; i++) roce({ en: azar(0, 0.6), f: azar(2200, 3600) + n * 180, hasta: azar(3800, 5600), q: 1.1, dura: azar(0.05, 0.13), ataque: 0.02, vol: azar(0.05, 0.11) }); },
    guitarra: () => [[220, 330, 440, 523], [196, 294, 392, 494], [175, 262, 349, 440], [165, 247, 330, 415, 494, 659]].forEach((acorde, a) => acorde.forEach((f, i) => {
      const en = a * 0.78 + i * 0.1;
      nota({ en, f, dura: a === 3 ? 2 : 0.9, vol: 0.13, tipo: "triangle" });
      nota({ en, f: f * 2, dura: 0.35, vol: 0.04 });
      roce({ en, f: 2800, q: 1, dura: 0.012, vol: 0.05 });
    })),
    anochecer: () => [1319, 988, 831, 659, 831, 988, 1319, 1661].forEach((f, i) => campana(0.9 + i * 0.36, f, 0.06)),
    // El villancico de fondo de la intro: suena hasta que Adri le da a parar.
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
      g.connect(salida);
      villa = { t: ctx.currentTime + 0.2, i: 0, pulsos: 0, g, reloj: setInterval(programar, 100) };
      programar();
    },
    // Zumbido de la cinta corriendo, muy bajito.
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

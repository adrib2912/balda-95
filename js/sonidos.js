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

  return {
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
    carraca: () => roce({ f: 2300, q: 3, dura: 0.016, vol: 0.22 }),
    rodillo: () => roce({ f: azar(1300, 1700), q: 4, dura: 0.014, vol: 0.12 }),
    parar: (i) => { nota({ f: 150 + i * 25, hasta: 70, dura: 0.12, vol: 0.45, tipo: "triangle" }); clac(0, 0.8 + i * 0.1, 0.3); },
    nada: () => { nota({ en: 0.1, f: 330, hasta: 300, dura: 0.16, vol: 0.12, tipo: "triangle" }); nota({ en: 0.3, f: 247, hasta: 200, dura: 0.3, vol: 0.12, tipo: "triangle" }); },
    premio: () => {
      [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => campana(0.1 + i * 0.11, f));
      for (let i = 0; i < 26; i++) campana(0.9 + i * 0.05 + azar(0, 0.03), azar(1900, 3400), 0.035);
    },
    caer: () => { nota({ f: 130, hasta: 48, dura: 0.22, vol: 0.6 }); roce({ f: 500, q: 0.7, dura: 0.07, vol: 0.25, tipo: "lowpass" }); },
    crujir: () => { for (let i = 0; i < 9; i++) roce({ en: azar(0, 0.16), f: azar(900, 3200), q: 2, dura: azar(0.01, 0.03), vol: azar(0.15, 0.4) }); nota({ f: 170, hasta: 80, dura: 0.08, vol: 0.25, tipo: "triangle" }); },
    abrir: () => { ruido.crujir(); for (let i = 0; i < 16; i++) nota({ en: 0.35 + azar(0, 0.7), f: azar(700, 1300), hasta: 400, dura: 0.03, vol: 0.07 }); [392, 523, 659, 784, 1047].forEach((f, i) => campana(0.45 + i * 0.12, f, 0.12)); },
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

// El guardián vive dentro del último lomo: acompaña su desplazamiento y el scroll.
// Dormido es un solo dibujo con respiración CSS; no hay bucle 3D en reposo.
import * as THREE from "three";
import { crearGato } from "./gatos3d.js";

export function crearGuardian(lomo, { gato = "naranja", frases = [] } = {}, alSalir) {
  const figura = document.createElement("span");
  figura.className = "guardian";
  figura.setAttribute("aria-hidden", "true");
  const lienzo = document.createElement("canvas");
  figura.append(lienzo);
  lomo.append(figura);
  const voz = document.createElement("span");
  voz.className = "guardian-voz";
  voz.hidden = true;
  voz.setAttribute("role", "status");
  lomo.append(voz);
  let frase = 0, silencio;
  function callar() { voz.hidden = true; clearTimeout(silencio); }
  function hablar() {
    if (!frases.length) return;
    if (voz.hidden) voz.textContent = frases[frase++ % frases.length];
    voz.hidden = false;
    clearTimeout(silencio);
    silencio = setTimeout(callar, 2600);
  }
  const reducido = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer, modelo, escena, camara;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
    renderer.setSize(144, 144, false);
    renderer.toneMapping = THREE.NeutralToneMapping;
    escena = new THREE.Scene();
    camara = new THREE.OrthographicCamera(-0.65, 0.65, 0.97, -0.33, 0.1, 10);
    camara.position.set(0, 0.7, 4);
    camara.lookAt(0, 0.32, 0);
    escena.add(new THREE.HemisphereLight("#fffaf3", "#b3a6a2", 2.5));
    const luz = new THREE.DirectionalLight("#fff0dd", 2.6);
    luz.position.set(-2, 4, 5);
    escena.add(luz);
    modelo = crearGato(gato === "negro" ? "negro" : "naranja", 1, true);
    escena.add(modelo.raiz);
  } catch {
    renderer?.dispose();
    renderer = null;
    // Sin WebGL sigue habiendo gato y exactamente la misma protección.
    lienzo.replaceWith(document.createTextNode("🐈"));
    figura.classList.add("guardian-plano");
  }

  let condicion = false, visible = false, libre = false;
  let accion = null, transcurrido = 0, antes = 0, cuadro = 0;
  let recorrido = 0, tardaPaseo = 2.4;
  const objetivo = new THREE.Vector3(0, 0.4, 4);
  const pasear = (salida) => {
    const x = -salida * recorrido;
    // Compensa la inclinación del último lomo: las patas siguen sobre la balda.
    figura.style.translate = `${x}px ${x * Math.tan(Math.PI / 36)}px`;
  };
  function dibujar(despierto = 0, estira = 0, bostezo = 0, salida = 0) {
    pasear(salida);
    if (!renderer) return;
    const camina = salida > 0;
    modelo.raiz.position.set(0, camina ? Math.abs(Math.sin(transcurrido * 10)) * 0.022 : 0, 0);
    modelo.raiz.rotation.set(0, camina ? -1.35 : -0.15, camina ? Math.sin(transcurrido * 10) * 0.035 : 0);
    modelo.raiz.scale.set(1.08, 1, 1);
    objetivo.set(camina ? -2 : 0, 0.4, camina ? 0 : 4);
    modelo.pintar(1, transcurrido, {
      objetivo, habla: bostezo, cara: despierto > 0.45 ? "sospecha" : "dormido",
      inclina: -despierto * 0.15, rapidez: 8, quieto: !camina,
      tumbado: 1 - despierto, estira,
    });
    renderer.render(escena, camara);
  }
  function terminar() {
    libre = true;
    accion = null;
    figura.remove();
    callar();
    voz.remove();
    renderer?.dispose();
    escena?.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    observador.disconnect();
    document.removeEventListener("visibilitychange", despertar);
    alSalir();
  }
  function pintar(ms) {
    cuadro = 0;
    if (!visible || document.hidden || !accion) return;
    const dt = antes ? Math.min((ms - antes) / 1000, 0.08) : 0;
    if (antes && dt < 1 / 24) { cuadro = requestAnimationFrame(pintar); return; }
    antes = ms;
    transcurrido += dt;
    const t = transcurrido;
    if (accion === "salir") {
      if (t >= 1.8 + tardaPaseo || reducido.matches) return terminar();
      const levantado = THREE.MathUtils.smoothstep(t, 0, 0.7);
      const estira = Math.sin(THREE.MathUtils.clamp((t - 0.6) / 1.1, 0, 1) * Math.PI);
      const sale = THREE.MathUtils.smoothstep(t, 1.8, 1.8 + tardaPaseo);
      if (sale > 0) figura.classList.add("caminando");
      dibujar(levantado, estira, estira * 0.8, sale);
    } else {
      if (t >= 1.8 || reducido.matches) {
        accion = null;
        figura.classList.remove("despierto");
        dibujar();
        comprobar();
        return;
      }
      const gesto = Math.sin(Math.min(1, t / 1.8) * Math.PI);
      dibujar(gesto * 0.55, gesto * 0.25, Math.sin(Math.min(1, t / 1.1) * Math.PI) * 0.65);
    }
    cuadro = requestAnimationFrame(pintar);
  }
  function arrancar(tipo) {
    if (tipo === "salir") {
      recorrido = figura.getBoundingClientRect().right + 24;
      tardaPaseo = Math.max(2.4, Math.min(6, recorrido / 140));
    }
    accion = tipo;
    transcurrido = antes = 0;
    figura.classList.add("despierto");
    if (!cuadro) cuadro = requestAnimationFrame(pintar);
  }
  function comprobar() {
    if (!libre && condicion && enEstanteria && visible && accion !== "salir") { callar(); arrancar("salir"); }
  }
  function despertar() {
    antes = 0;
    if (visible && !document.hidden && accion && !cuadro) cuadro = requestAnimationFrame(pintar);
  }
  // No se dibuja fuera de pantalla, durante los vales o con la pestaña oculta.
  let enPantalla = false, enEstanteria = false, escenaVisible = false;
  function visibilidad() {
    visible = enPantalla && escenaVisible;
    if (!visible) callar();
    figura.classList.toggle("pausado", !visible);
    comprobar();
    despertar();
  }
  const observador = new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; visibilidad(); });
  observador.observe(lomo);
  document.addEventListener("visibilitychange", despertar);
  dibujar();
  return {
    actualizar(cumple, enBalda, seVe) { condicion = cumple; enEstanteria = enBalda; escenaVisible = seVe; visibilidad(); },
    reaccionar() {
      // El toque puede llegar justo después de un scroll o de cambiar el tamaño,
      // antes de que IntersectionObserver haya comunicado la nueva posición.
      const r = lomo.getBoundingClientRect();
      enPantalla = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      visibilidad();
      if (libre || !visible || accion === "salir") return;
      hablar();
      if (!accion) arrancar("reaccionar");
    },
  };
}

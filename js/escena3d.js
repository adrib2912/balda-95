// Lo común a las sorpresas en 3D (ramo y granada): luz, cámara, giro con el dedo y bucle de pintado.
import * as THREE from "three";
import { RoomEnvironment } from "./three/RoomEnvironment.js";

// Azar con semilla fija: las cosas salen siempre igual.
export function crearAzar(semilla) {
  return (a = 0, b = 1) => {
    semilla = (semilla * 16807) % 2147483647;
    return a + (b - a) * (semilla / 2147483647);
  };
}

// Crece, se pasa un poco y vuelve.
export const muelle = (t) => (t <= 0 ? 0.001 : t >= 1.4 ? 1 : 1 - Math.exp(-5.5 * t) * Math.cos(8.5 * t));

// encuadre: { ancho, alto, centro } en unidades del modelo (medio ancho y medio alto),
// e inclinacion de la cámara en radianes. Se puede cambiar en marcha.
export function crearEscena(lienzo, { encuadre, giro = 0, alPintar }) {
  encuadre = { inclinacion: 0.42, ...encuadre };
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.6;
  const camara = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const sol = new THREE.DirectionalLight("#fff3dd", 2.4);
  sol.position.set(-2, 5, 4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  sol.shadow.radius = 4;
  sol.shadow.normalBias = 0.02;
  escena.add(sol);
  const grupo = new THREE.Group();
  escena.add(grupo);

  const malla = (geometria, material, padre = grupo, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometria, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  const copias = (geometria, material, n, padre, colocar, sombra = true) => {
    const m = new THREE.InstancedMesh(geometria, material, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      colocar(o, i);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = sombra;
    m.receiveShadow = true;
    m.frustumCulled = false;
    padre.add(m);
    return m;
  };

  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const vista = { ...encuadre };
  let activo = false;
  let antes = 0;
  let inercia = 0;
  const dedo = { id: null, x: 0, y: 0, recorrido: 0, mango: null };
  const rayo = new THREE.Raycaster();

  function medir() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
  }
  function encuadrar() {
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const d = Math.max(vista.alto / tan, vista.ancho / (tan * camara.aspect)) + 0.9;
    camara.position.set(0, vista.centro + Math.sin(vista.inclinacion) * d, Math.cos(vista.inclinacion) * d);
    camara.lookAt(0, vista.centro, 0);
  }
  new ResizeObserver(medir).observe(lienzo);

  lienzo.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary) return;
    lienzo.setPointerCapture(e.pointerId);
    const r = lienzo.getBoundingClientRect();
    rayo.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camara);
    Object.assign(dedo, { id: e.pointerId, x: e.clientX, y: e.clientY, recorrido: 0, mango: api.agarrar?.(rayo.ray) || null });
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo.id) return;
    const dx = e.clientX - dedo.x;
    dedo.x = e.clientX;
    if (dedo.mango) {
      dedo.recorrido = Math.max(dedo.recorrido, Math.abs(e.clientY - dedo.y));
      dedo.mango.mover((e.clientY - dedo.y) / lienzo.clientHeight);
      return;
    }
    dedo.recorrido += Math.abs(dx);
    giro += dx * 0.01;
    inercia = dx * 0.35;
  });
  const soltar = (e) => {
    if (e.pointerId !== dedo.id) return;
    dedo.id = null;
    dedo.mango?.soltar();
    if (e.type === "pointerup" && dedo.recorrido < 8) lienzo.dispatchEvent(new Event("toque"));
  };
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);

  const api = {
    grupo, malla, copias, encuadre, camara, escena, sol, renderer,
    filmar: null, // (camara, giro): lleva la cámara en vez del encuadre de siempre
    ponerGiro(a) { giro = a; inercia = 0; },
    agarrar: null, // (rayo) => { mover(dy), soltar() } si el dedo cae en algo que se puede coger
    ritmo: 0.22, // giro solo, en radianes por segundo
    activar(si) {
      if (si && !activo) {
        antes = performance.now() / 1000;
        medir();
        requestAnimationFrame(pintar);
      }
      activo = si;
    },
  };

  function pintar(ms) {
    if (!activo) return;
    requestAnimationFrame(pintar);
    const dt = Math.min(Math.max(ms / 1000 - antes, 0), 0.05);
    antes = ms / 1000;
    // Con "reducir movimiento" todo llega a su sitio de golpe.
    alPintar(quieto.matches ? 9 : dt);
    for (const k in vista) vista[k] = quieto.matches ? encuadre[k] : THREE.MathUtils.damp(vista[k], encuadre[k], 3, dt);
    if (!api.filmar) encuadrar();
    if (dedo.id === null) {
      inercia = THREE.MathUtils.damp(inercia, quieto.matches ? 0 : api.ritmo, 2.5, dt);
      giro += inercia * dt;
    }
    if (api.filmar) api.filmar(camara, giro);
    else grupo.rotation.y = giro;
    renderer.render(escena, camara);
  }
  return api;
}

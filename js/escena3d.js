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

// Lo que no se mueve por dentro se dibuja de una vez: sus piezas se funden en una por material.
// hondo: también las de dentro de los grupos. salvo: grupos que se mueven y se dejan tal cual.
// Quedan aparte las transparentes, las que llevan algo colgado y las que no tienen lo que pide su material.
export function juntar(padre, { hondo = false, salvo = [] } = {}) {
  padre.updateMatrixWorld(true);
  const deVuelta = padre.matrixWorld.clone().invert();
  const juntas = new Map();
  const quitar = [];
  const m = new THREE.Matrix4();
  const copia = new THREE.Matrix4();
  const mirar = (o) => {
    if (salvo.includes(o)) return;
    if (o.isMesh && !o.children.length && !Array.isArray(o.material) && !o.material.transparent && o.visible) {
      const material = o.material;
      const nombres = ["position", "normal", ...(material.map ? ["uv"] : []), ...(material.vertexColors ? ["color"] : [])];
      if (nombres.every((k) => o.geometry.attributes[k])) {
        const clave = material.uuid + o.castShadow + o.receiveShadow;
        if (!juntas.has(clave)) juntas.set(clave, { material, nombres, sombra: o.castShadow, recibe: o.receiveShadow, piezas: [] });
        const base = new THREE.Matrix4().multiplyMatrices(deVuelta, o.matrixWorld);
        for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
          if (o.isInstancedMesh) m.multiplyMatrices(base, (o.getMatrixAt(i, copia), copia));
          else m.copy(base);
          juntas.get(clave).piezas.push(o.geometry.clone().applyMatrix4(m));
        }
        quitar.push(o);
        return;
      }
    }
    if (o === padre || hondo) for (const h of o.children) mirar(h);
  };
  mirar(padre);
  for (const o of quitar) o.removeFromParent();
  for (const { material, nombres, sombra, recibe, piezas } of juntas.values()) {
    const datos = Object.fromEntries(nombres.map((k) => [k, []]));
    const indices = [];
    let base = 0;
    for (const g of piezas) {
      for (const k of nombres) for (const v of g.attributes[k].array) datos[k].push(v);
      const n = g.attributes.position.count;
      if (g.index) for (const i of g.index.array) indices.push(base + i);
      else for (let i = 0; i < n; i++) indices.push(base + i);
      base += n;
      g.dispose();
    }
    const g = new THREE.BufferGeometry();
    for (const k of nombres) g.setAttribute(k, new THREE.Float32BufferAttribute(datos[k], k === "uv" ? 2 : 3));
    g.setIndex(indices);
    const malla = new THREE.Mesh(g, material);
    Object.assign(malla, { castShadow: sombra, receiveShadow: recibe, matrixAutoUpdate: false });
    padre.add(malla);
  }
}

// Calidad: 0 la mejor. Baja sola si los fotogramas llegan tarde, y vale para todas las escenas.
const NIVELES = [{ puntos: 2, pelo: 1 }, { puntos: 1.5, pelo: 0.8 }, { puntos: 1.2, pelo: 0.65 }, { puntos: 1, pelo: 0.5 }];
let nivel = matchMedia("(pointer: coarse)").matches ? 1 : 0;
const alCambiar = new Set();
export function seguirCalidad(f) { alCambiar.add(f); f(NIVELES[nivel]); }
const ritmo = { suma: 0, n: 0, previa: 0, fijo: false, descanso: 20 };
function vigilar(ms) {
  if (ritmo.fijo || ms > 250 || ritmo.descanso-- > 0) return;
  ritmo.suma += ms;
  if (++ritmo.n < 40) return;
  const media = ritmo.suma / ritmo.n;
  Object.assign(ritmo, { suma: 0, n: 0, descanso: 8 });
  if (ritmo.previa && media > ritmo.previa * 0.92) { // bajar no ha servido (p. ej. ahorro de batería): se deshace
    ritmo.fijo = true;
    nivel--;
  } else if (media > 21 && nivel < NIVELES.length - 1) {
    ritmo.previa = media;
    nivel++;
  } else {
    ritmo.previa = 0;
    return;
  }
  for (const f of alCambiar) f(NIVELES[nivel]);
}

// encuadre: { ancho, alto, centro } en unidades del modelo (medio ancho y medio alto),
// inclinacion de la cámara en radianes y lado (cuánto mira hacia la derecha). Se puede cambiar en marcha.
export function crearEscena(lienzo, { encuadre, giro = 0, alPintar }) {
  encuadre = { inclinacion: 0.42, lado: 0, ...encuadre };
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderer.debug.checkShaderErrors = false; // preguntar si hay errores obliga a esperar a la tarjeta gráfica
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  escena.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.6;
  const camara = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const sol = new THREE.DirectionalLight("#fff3dd", 2.4);
  sol.position.set(-2, 5, 4);
  sol.castShadow = true;
  const sombra = nivel ? 1024 : 2048;
  sol.shadow.mapSize.set(sombra, sombra);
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
  let cuadro = 0;
  let caliente = false;
  const dedo = { id: null, x: 0, y: 0, recorrido: 0, mango: null };
  const rayo = new THREE.Raycaster();

  function medir() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, NIVELES[nivel].puntos));
    renderer.setSize(w, h, false);
    // El lienzo puede asomar por debajo de su sitio: ahí se ve más escena, sin que cambie el encuadre.
    const sitio = Math.min(h, lienzo.parentElement.clientHeight || h);
    camara.aspect = w / sitio;
    camara.userData.deMas = h / sitio;
    camara.setViewOffset(w, sitio, 0, 0, w, h);
    if (activo) renderer.render(escena, camara); // cambiar de tamaño lo borra
  }
  function encuadrar() {
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const d = Math.max(vista.alto / tan, vista.ancho / (tan * camara.aspect)) + 0.9;
    camara.userData.centro = vista.centro;
    camara.position.set(vista.lado, vista.centro + Math.sin(vista.inclinacion) * d, Math.cos(vista.inclinacion) * d);
    camara.lookAt(vista.lado, vista.centro, 0);
  }
  new ResizeObserver(medir).observe(lienzo);
  seguirCalidad(medir);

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
      dedo.mango.mover((e.clientY - dedo.y) / (lienzo.clientHeight / (camara.userData.deMas || 1)));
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
    giroMeta: null, // si es un número, gira hasta ahí y no hace caso al dedo
    sombras: 2, // cada cuántos fotogramas se rehacen las sombras; 0 para dejarlas quietas
    agarrar: null, // (rayo) => { mover(dy), soltar() } si el dedo cae en algo que se puede coger
    sinPintar: false, // con el telón echado no hace falta dibujar
    // Dibuja una vez todo, también lo escondido, en un solo punto: así nada se carga a mitad de una animación.
    precalentar() {
      const cambiados = [];
      escena.traverse((o) => {
        if (o.isLight) return;
        cambiados.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      });
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(escena, camara);
      renderer.setScissorTest(false);
      for (const [o, visible, frustumCulled] of cambiados) Object.assign(o, { visible, frustumCulled });
      renderer.shadowMap.needsUpdate = true;
    },
    // Lo mismo, pero antes de enseñar la escena y dejando respirar al navegador.
    async calentar() {
      await Promise.race([renderer.compileAsync(escena, camara).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
      if (caliente) return;
      caliente = true;
      api.precalentar();
    },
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
    vigilar(ms - antes * 1000);
    const dt = Math.min(Math.max(ms / 1000 - antes, 0), 0.05);
    antes = ms / 1000;
    // Con "reducir movimiento" todo llega a su sitio de golpe.
    alPintar(quieto.matches ? 9 : dt);
    for (const k in vista) vista[k] = quieto.matches ? encuadre[k] : THREE.MathUtils.damp(vista[k], encuadre[k], 3, dt);
    if (!api.filmar) encuadrar();
    if (api.giroMeta !== null) {
      giro = quieto.matches ? api.giroMeta : THREE.MathUtils.damp(giro, api.giroMeta, 4, dt);
      inercia = 0;
    } else if (dedo.id === null) {
      inercia = THREE.MathUtils.damp(inercia, quieto.matches ? 0 : api.ritmo, 2.5, dt);
      giro += inercia * dt;
    }
    if (api.filmar) api.filmar(camara, giro);
    else grupo.rotation.y = giro;
    if (!caliente) {
      caliente = true;
      api.precalentar();
    }
    if (api.sinPintar) return;
    if (api.sombras && cuadro++ % api.sombras === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(escena, camara);
  }
  return api;
}

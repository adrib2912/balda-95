import * as THREE from "three";
import { crearEscena, muelle } from "./escena3d.js?v=6470871e96";
import { crearGato } from "./gatos3d.js?v=6470871e96";
import { crearPersona } from "./personas3d.js?v=6470871e96";
import { crearSalon } from "./muebles3d.js?v=6470871e96";
import { iluminar } from "./ventana3d.js?v=6470871e96";
import { relleno } from "./peluche.js?v=6470871e96";
import { crearRamo } from "./flores3d.js?v=6470871e96";
import { CARTEL_RAMO, FIN_RAMO, MUSICA_RAMO, NOTA_RAMO, ZARPAZOS, estadoRamo } from "./guion-ramo.js?v=6470871e96";

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const DE_PIE = 0.345;
const TELE = v3(0, 1.45, 3.3);
const ENTRADA = v3(-2.3, DE_PIE, 0.5);
const ADRI = v3(-1.05, DE_PIE, 0.95);
const RUMBO_ADRI = 0.45;
const SOFA = v3(-0.3, 0.6, 0.02);
const FRENTE = v3(-0.22, DE_PIE, 0.88);
const RUMBO_MARIA = -0.45;
const RESPALDO = v3(-0.8, 1.22, -0.6);
const JUNTO_RAMO = v3(-1.5, 0, 1.25);
const CHISPA = v3(-0.62, 0, 1.32);
const SIESTA = v3(0.4, 0.6, 0.1);
const POMPA = v3(0.32, 0, 1.22);
const ALFOMBRA = 0.03;
const PIERNA_ADRI = v3(-0.86, 0, 1.12);
const PIERNA_MARIA = v3(-0.02, 0, 1.06);
const PLANOS = [
  [0, [-0.45, 0.95, 0.5, 0.06, 0.13, 1, 1.05, 0.9]],
  [3.0, [-1.0, 0.9, 0.85, 0.06, 0.12, 1, 0.95, 0.85]],
  [5.6, [-0.8, 0.9, 0.9, 0.04, 0.12, 1, 0.92, 0.85]],
  [9.4, [-0.36, 0.84, 0.95, 0.02, 0.13, 1, 1.0, 0.9]],
];
const plano = (t) => PLANOS.findLast(([desde]) => t >= desde)[1];

export function crear(lienzo, { vale }) {
  const s = crearEscena(lienzo, { encuadre: { ancho: 1, alto: 1, centro: 1 }, alPintar });
  s.giroMeta = 0;
  const { escena, grupo, sol } = s;
  const avisar = (tipo, detail) => lienzo.dispatchEvent(new CustomEvent(tipo, { detail }));



  escena.background = new THREE.Color("#232a55");
  iluminar(s);
  Object.assign(sol.shadow.camera, { left: -3.4, right: 3, top: 3.8, bottom: -2.6 });
  sol.shadow.camera.updateProjectionMatrix();
  const luzArbol = new THREE.PointLight("#ffb35c", 5, 5, 1.6);
  luzArbol.position.set(-1.5, 1.7, 0.4);
  const luzTele = new THREE.PointLight("#ffc090", 3.5, 7, 1.4);
  luzTele.position.set(0, 1.2, 2.5);
  grupo.add(luzArbol, luzTele);
  const salon = crearSalon(s, [], false);



  const maria = crearPersona("morena", { articulada: true, ligera: true });
  const adri = crearPersona("clara", { ligera: true });
  for (const p of [maria, adri]) p.raiz.rotation.order = "YXZ";
  const chispa = crearGato("naranja", -1, true);
  const pompa = crearGato("negro", 1, true);
  for (const g of [chispa, pompa]) g.raiz.scale.setScalar(0.62);
  grupo.add(maria.raiz, adri.raiz, chispa.raiz, pompa.raiz);

  const { ramo, petalo } = crearRamo(s);
  const portador = new THREE.Group();
  portador.rotation.order = "YXZ";
  portador.scale.setScalar(0.22);
  ramo.position.y = 0.85;
  portador.add(ramo);
  grupo.add(portador);
  const petalos = Array.from({ length: 4 }, (_, i) => {
    const m = new THREE.Mesh(petalo.geometria, petalo.material);
    m.scale.setScalar(0.34);
    m.visible = false;
    m.castShadow = true;
    grupo.add(m);
    return { m, i, t: -1, desde: new THREE.Vector3() };
  });

  const lienzoCorazon = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }).getContext("2d");
  Object.assign(lienzoCorazon, { fillStyle: "#ff4f7f", font: "700 104px system-ui, sans-serif", textAlign: "center", textBaseline: "middle" });
  lienzoCorazon.fillText("♥︎", 64, 70);
  const texCorazon = new THREE.CanvasTexture(lienzoCorazon.canvas);
  texCorazon.colorSpace = THREE.SRGBColorSpace;
  const besito = new THREE.Sprite(new THREE.SpriteMaterial({ map: texCorazon, transparent: true, depthWrite: false }));
  besito.visible = false;
  grupo.add(besito);



  let ahora = [...plano(0)];
  const mirar = new THREE.Vector3();
  const dir = new THREE.Vector3();
  s.filmar = (camara) => {
    const [x, y, z, dx, dy, dz, ancho, alto] = ahora;
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const d = Math.max(alto / tan, ancho / (tan * camara.aspect));
    mirar.set(x, y, z);
    dir.set(dx, dy, dz).normalize();
    camara.position.copy(mirar).addScaledVector(dir, d);
    camara.lookAt(mirar);
  };



  const tmp = Array.from({ length: 8 }, () => new THREE.Vector3());
  const [caraMaria, caraAdri, manoA, manoM, flores, meta, metaGato, haciaRamo] = tmp;
  const enLocal = (persona, v, x, y, z) => persona.raiz.localToWorld(v.set(x, y, z));
  const caraDe = (p, v) => v.copy(p.raiz.position).setY(p.raiz.position.y + 0.72);
  const bamboleo = { z: 0, v: 0 };
  const gatos = [
    { gato: chispa, nombre: "naranja", golpe: 9, haPegado: false },
    { gato: pompa, nombre: "negro", golpe: 9, haPegado: false },
  ];
  const sucedido = new Set();
  const unaVez = (k, f) => { if (!sucedido.has(k)) { sucedido.add(k); f(); } };
  let T = 0;
  let dados = 0;
  let primero = true;

  function zarpar(g, dt, quieto) {
    g.golpe += quieto ? 9 : dt;
    const u = g.golpe;
    const coge = u < 0.28 ? Math.sin((u / 0.28) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.28) / 0.08);
    const va = Math.sin(clamp((u - 0.28) / 0.55, 0, 1) * Math.PI);
    if (u > 0.5 && !g.haPegado) {
      g.haPegado = true;
      bamboleo.v += (g.nombre === "naranja" ? 1 : -1) * 1.4;
      ruido.zarpazo();
      navigator.vibrate?.(20);
      if (!sucedido.has("petalos")) soltarPetalos();
    }
    return { coge, va };
  }
  function soltarPetalos() {
    sucedido.add("petalos");
    for (const p of petalos) {
      portador.localToWorld(p.desde.set(Math.sin(p.i * 2.3) * 0.5, 1.75, Math.cos(p.i * 2.3) * 0.5));
      p.t = -p.i * 0.12;
    }
  }
  function caerPetalos(dt, quieto) {
    for (const p of petalos) {
      if (p.t === -1 && !sucedido.has("petalos")) continue;
      p.t += quieto ? 9 : dt;
      const u = Math.max(0, p.t);
      p.m.visible = p.t >= 0;
      const y = Math.max(ALFOMBRA, p.desde.y - u * 0.42);
      const cae = y > ALFOMBRA;
      p.m.position.set(p.desde.x + Math.sin(u * 4.5 + p.i) * 0.07 - u * 0.05, y, p.desde.z + Math.cos(u * 3.7 + p.i) * 0.05);
      if (cae) p.m.rotation.set(-1.2 + Math.sin(u * 6 + p.i) * 0.6, u * 2 + p.i, Math.cos(u * 5) * 0.5);
      else p.m.rotation.set(-Math.PI / 2 + 0.25, p.i * 1.7, 0);
    }
  }

  function alPintar(dt) {
    const quieto = dt > 1;
    if (primero) {
      primero = false;
      avisar("ambiente", "maqueta salon noche");
      dt = Math.min(dt, 0.016);
    }
    T = quieto ? FIN_RAMO + 1 : T + dt;
    const e = estadoRamo(T);
    const reloj = quieto ? 0 : T;

    ahora = quieto ? [...plano(T)] : ahora.map((v, k) => damp(v, plano(T)[k], 1.3, dt));
    salon.pintar(reloj, { haciaTele: false, aviso: false });
    luzTele.intensity = 3.2 + (quieto ? 0 : Math.sin(T * 9) * 0.5 + Math.sin(T * 23) * 0.4);


    const andando = e.andar > 0 && e.andar < 1 && !quieto;
    const zancada = (T - 0.5) * 7;
    adri.raiz.position.lerpVectors(ENTRADA, ADRI, e.andar);
    if (andando) adri.raiz.position.y += Math.abs(Math.sin(zancada)) * 0.045;
    adri.raiz.rotation.set((andando ? 0.14 : 0.06) * (1 - e.ensenar), lerp(1.22, RUMBO_ADRI, smoothstep(T, 3.1, 3.8)), -e.juntas * 0.03);


    const lev = e.levantar;
    maria.raiz.position.lerpVectors(SOFA, FRENTE, lev);
    maria.raiz.position.y += Math.sin(lev * Math.PI) * 0.16;
    maria.raiz.rotation.set(0, lerp(lerp(0.1, -0.35, e.mira), RUMBO_MARIA, lev), e.juntas * 0.03);
    caraDe(maria, caraMaria);
    caraDe(adri, caraAdri);
    const despues = quieto ? -1 : T - FIN_RAMO - 0.8;
    const cicloBeso = despues - 1.5;
    const enBeso = cicloBeso > 0 ? cicloBeso % 6.5 : -1;
    const beso = enBeso >= 0 && enBeso < 1.3 ? Math.sin((enBeso / 1.3) * Math.PI) : 0;
    if (enBeso >= 0 && enBeso < 0.5) unaVez("beso" + Math.floor(cicloBeso / 6.5), () => ruido.beso());
    maria.raiz.rotation.z += beso * 0.09;
    besito.visible = enBeso >= 0 && enBeso < 1.8;
    if (besito.visible) {
      besito.position.lerpVectors(caraMaria, caraAdri, 0.5).add(v3(0, 0.3 + enBeso * 0.22, 0.12));
      besito.scale.setScalar(0.16 * muelle(enBeso * 1.4));
      besito.material.opacity = Math.min(1, (1.8 - enBeso) * 2);
    }

    const giro = lerp(-2.31, 1.2, e.ensenar);
    const radio = lerp(0.3, 0.33, e.ensenar);
    enLocal(adri, meta, Math.sin(giro) * radio, lerp(0.1, 0.17, e.ensenar), Math.cos(giro) * radio);
    const sorprendida = T > 5.1 && T < 5.7;
    const frenteConFrente = T > 8.9 && T < 10.4;
    adri.pintar(dt, reloj, {
      objetivo: e.aceptar > 0.5 || T < 5 ? caraMaria : flores.copy(portador.position).setY(portador.position.y + 0.3).lerp(caraMaria, e.ensenar),
      depie: 1, paso: andando ? zancada : null, quieto,
      cara: T < 5.1 ? "pillo" : T < 5.9 ? "sorpresa" : "ilusion", habla: sorprendida ? 0.6 : 0,
      feliz: (T > 6.6 && T < 7.8) || frenteConFrente || beso > 0.3, inclina: -Math.sin(e.ensenar * Math.PI) * 0.1 - e.juntas * 0.08 - beso * 0.06,
      manos: [meta, meta], pesoManos: 1 - e.aceptar,
    });
    enLocal(maria, manoM, lerp(-0.2, 0.17, e.juntas), lerp(0.14, 0.13, e.juntas), lerp(0.22, 0.2, e.juntas));
    const oh = T > 6.2 && T < 6.9 ? Math.sin(((T - 6.2) / 0.7) * Math.PI) * 0.7 : 0;
    maria.pintar(dt, reloj, {
      objetivo: T < 5.3 ? TELE : e.ensenar > 0.2 && e.aceptar < 0.5 ? flores.copy(portador.position).setY(portador.position.y + 0.35) : caraAdri,
      depie: smoothstep(lev, 0.1, 0.6), quieto,
      cara: T < 5.3 ? "cansada" : T > 5.9 && T < 6.9 ? "sorpresa" : e.timida > 0.2 ? "timida" : "ilusion", habla: oh,
      feliz: frenteConFrente || beso > 0.3, inclina: -e.timida * 0.18 + e.juntas * 0.08 + beso * 0.14, timida: Math.max(e.timida, beso),
      manos: [manoM, manoM], pesoManos: e.aceptar,
    });


    adri.manos[0].getWorldPosition(manoA);
    maria.manos[1].getWorldPosition(manoM);
    if (!quieto) for (let i = 0; i < 2; i++) {
      bamboleo.v += (-70 * bamboleo.z - 2.6 * bamboleo.v) * (dt / 2);
      bamboleo.z += bamboleo.v * (dt / 2);
    }
    portador.position.lerpVectors(manoA, manoM, e.aceptar);
    portador.rotation.set(
      lerp(lerp(-0.3, 0.35, e.ensenar), -0.15, e.aceptar),
      lerp(adri.raiz.rotation.y, maria.raiz.rotation.y, e.aceptar),
      lerp(0.35, 0, e.ensenar) * (1 - e.aceptar) - 0.45 * e.juntas + bamboleo.z * 0.55);
    flores.copy(portador.position).setY(portador.position.y + 0.3);
    caerPetalos(dt, quieto);


    for (const [t0, nombre] of ZARPAZOS) {
      if (T < t0 || sucedido.has(t0)) continue;
      sucedido.add(t0);
      dados++;
      if (!quieto) Object.assign(gatos.find((g) => g.nombre === nombre), { golpe: 0, haPegado: false });
    }
    if (quieto && !sucedido.has("petalos")) soltarPetalos();
    const posan = e.posan;
    for (const g of gatos) {
      const { gato, nombre } = g;
      const r = gato.raiz;
      const { coge, va } = zarpar(g, dt, quieto);
      let tumbado = 0, estira = 0, feliz = false, cara = "normal";
      if (nombre === "naranja") {
        const u = e.salta;
        r.position.lerpVectors(RESPALDO, JUNTO_RAMO, u).lerp(CHISPA, e.acercaChispa);
        r.position.y += Math.sin(u * Math.PI) * 0.45 + (quieto ? 0 : Math.abs(Math.sin(e.acercaChispa * Math.PI * 3)) * 0.12);
        r.rotation.y = lerp(lerp(lerp(0, -0.6, smoothstep(u, 0, 0.3)), 0.55, smoothstep(u, 0.6, 1)), 0.7, e.acercaChispa);
        cara = T > 2.6 && T < 3.6 ? "sorpresa" : T >= 3.6 && T < 5.6 ? "pillo" : "ilusion";
        meta.copy(T < 1.2 ? TELE : T < 2.6 ? caraAdri : flores);
        if (u === 1) unaVez("cae", () => !quieto && ruido.patitas());
      } else {
        const u = e.bajaPompa;
        r.position.lerpVectors(SIESTA, POMPA, u);
        r.position.y += Math.sin(u * Math.PI) * 0.3;
        r.rotation.y = lerp(-0.5, -0.7, u);
        tumbado = 1 - e.despierta;
        estira = Math.sin(e.despierta * Math.PI);
        feliz = e.despierta < 0.35;
        cara = T > 9.2 && T < 10.3 ? "sorpresa" : T >= 10.3 ? "ilusion" : "normal";
        meta.copy(T < 9.2 ? TELE : flores);
        if (e.despierta > 0.3) unaVez("maullido", () => !quieto && ruido.maullar("negro"));
        if (u === 1) unaVez("baja", () => !quieto && ruido.patitas());
      }
      const turno = despues - (nombre === "negro" ? 3.6 : 0);
      let mimo = 0, frota = 0;
      if (turno > 0 && g.golpe > 0.9) {
        const u = turno % 7.2;
        mimo = smoothstep(u, 0, 0.8) * (1 - smoothstep(u, 3.4, 4.2));
        frota = u > 0.8 && u < 3.4 ? Math.sin((u - 0.8) * 5.5) : 0;
        r.position.lerp(nombre === "naranja" ? PIERNA_ADRI : PIERNA_MARIA, mimo);
        r.position.x += frota * 0.045 * mimo;
        r.rotation.y = lerp(r.rotation.y, nombre === "naranja" ? 1.5 : -1.5, mimo);
        if (mimo > 0.6) {
          feliz = true;
          meta.copy(nombre === "naranja" ? caraAdri : caraMaria);
          unaVez("mimo" + nombre + Math.floor(turno / 7.2), () => ruido.maullar(nombre, 0.05));
        }
      }
      r.rotation.z = frota * 0.1 * mimo;
      haciaRamo.copy(flores).sub(r.position).setY(0);
      const lejos = haciaRamo.length();
      if (lejos > 0.001) r.position.addScaledVector(haciaRamo, (va * Math.min(0.16, Math.max(0, lejos - 0.2))) / lejos);
      r.position.y += va * 0.3;
      const aplasta = coge * 0.22 - va * 0.1;
      r.scale.set(0.62 * (1 + aplasta * 0.5), 0.62 * (1 - aplasta), 0.62 * (1 + aplasta * 0.5));
      if (posan > 0 && mimo < 0.5) { meta.lerp(metaGato.copy(s.camara.position), posan); feliz = posan > 0.6; }
      gato.pintar(dt, reloj, { objetivo: meta, habla: g.golpe < 0.8 ? va : 0, cara: g.golpe < 1 ? "ilusion" : cara, feliz, inclina: posan * (nombre === "naranja" ? 0.12 : -0.12), rapidez: 6, quieto, tumbado, estira });
    }


    if (T > 5.3) unaVez("pillada", () => !quieto && ruido.pillada());
    if (T > 6.1) unaVez("idea", () => !quieto && ruido.idea());
    if (T >= MUSICA_RAMO) unaVez("cancion", () => avisar("cancion"));
    if (T >= NOTA_RAMO) unaVez("nota", () => avisar("nota"));
    if (T >= CARTEL_RAMO) unaVez("cartel", () => { avisar("cartel"); if (!quieto) ruido.cartel(); });
    if (T >= FIN_RAMO) unaVez("fin", () => avisar("fin"));
    lienzo.dataset.momento = e.momento;
    s.sombras = quieto ? 0 : 3;
  }

  return {
    activar(si) {
      relleno.value = si ? 0.3 : 0.52;
      s.activar(si);
    },
    calentar: s.calentar,
    tocar() {
      const g = gatos[dados % 2];
      if (T >= FIN_RAMO && gatos.every(({ golpe }) => golpe > 0.9)) {
        Object.assign(g, { golpe: 0, haPegado: false });
        dados++;
      }
      return false;
    },
  };
}

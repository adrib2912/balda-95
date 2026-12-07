// Una ventana de verdad: hueco en la pared, dos hojas con sus cristales, repisa y cortinas, y Madrid nevando detrás.
// La misma sale en el salón y, en foto (css/ventana.webp), en la estantería. Origen: el centro del borde de abajo del marco.
import * as THREE from "three";
import { crearAzar, crearEscena } from "./escena3d.js";
import { RoundedBoxGeometry } from "./three/RoundedBoxGeometry.js";

const GRUESO = 0.16; // de la pared
const MARCO = 0.055;
export const VISTA = { ancho: 1.5, alto: 1.4, lejos: 0.66, baja: 0.21 }; // la lámina de Madrid, detrás de la ventana de la estantería
export const VENTANA = { ancho: 0.84, alto: 0.92 };

// Contorno del hueco, para recortarlo en la pared
export function hueco({ x, y, ancho, alto }) {
  const [a, b, d, e] = [x - ancho / 2 + MARCO, x + ancho / 2 - MARCO, y + MARCO, y + alto - MARCO];
  return new THREE.Path([[a, d], [a, e], [b, e], [b, d]].map(([u, v]) => new THREE.Vector2(u, v)));
}

// La vista de Madrid (css/madrid.webp), una sola vez para todas: la ventana del salón y el fondo del prólogo.
let vista = null;
export function vistaMadrid() {
  if (!vista) {
    vista = new THREE.TextureLoader().load("css/madrid.webp");
    vista.colorSpace = THREE.SRGBColorSpace;
  }
  return vista;
}

export function crearVentanas(huecos, padre, malla, { z = 0, sinVista = false } = {}) {
  const azar = crearAzar(31);
  const textura = (w, h, pintar) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
    pintar(c);
    const t = new THREE.CanvasTexture(c.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const mate = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
  const blanco = mate("#f6efe3", { roughness: 0.5 });
  const canto = mate("#d9cfc0");
  const laton = mate("#e0b45c", { metalness: 0.85, roughness: 0.28 });
  const nieveMat = mate("#eef2ff", { roughness: 0.95, emissive: "#8ea0e0", emissiveIntensity: 0.25 });
  // Pliegues de la tela pintados y también en relieve
  const tela = mate("#f3e3cf", { roughness: 0.95, side: THREE.DoubleSide, emissive: "#6b4a38", emissiveIntensity: 0.18 });
  const madrid = sinVista ? null : vistaMadrid();
  const matVista = new THREE.MeshBasicMaterial({ map: madrid, toneMapped: false });
  // Cristal: un reflejo cálido de la habitación en diagonal y escarcha en las esquinas
  const vidrio = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: textura(256, 384, (c) => {
    const g = c.createLinearGradient(0, 40, 256, 300);
    for (const [t, a] of [[0, 0.03], [0.3, 0.03], [0.32, 0.12], [0.44, 0.09], [0.46, 0.02], [0.52, 0.02], [0.53, 0.07], [0.58, 0.05], [0.6, 0.01], [1, 0.02]]) g.addColorStop(t, `rgba(255, 236, 214, ${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 384);
    for (const [x, y] of [[0, 384], [256, 384], [0, 0], [256, 0]]) {
      const abajo = y > 0;
      const d = c.createRadialGradient(x, y, 0, x, y, abajo ? 96 : 58);
      d.addColorStop(0, `rgba(232, 240, 255, ${abajo ? 0.62 : 0.4})`);
      d.addColorStop(0.5, "rgba(226, 236, 255, 0.2)");
      d.addColorStop(1, "rgba(226, 236, 255, 0)");
      c.fillStyle = d;
      c.fillRect(0, 0, 256, 384);
      c.strokeStyle = "rgba(255, 255, 255, 0.14)";
      c.lineWidth = 1;
      for (let i = 0; i < 26; i++) { // agujas de hielo
        const a = Math.atan2(192 - y, 128 - x) + azar(-0.75, 0.75);
        const [r0, r1] = [azar(4, 36), azar(40, abajo ? 92 : 60)];
        c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.stroke();
      }
    }
  }) });
  const nieve = sinVista ? [] : [1, 0.6].map((k, i) => {
    const t = textura(256, 256, (c) => {
      for (let n = 0; n < 30; n++) {
        const [x, y, r] = [azar(8, 248), azar(8, 248), azar(2, 4.2) * (i ? 0.7 : 1.25)];
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255, 255, 255, ${k})`);
        g.addColorStop(0.5, `rgba(255, 255, 255, ${k * 0.75})`);
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
  const copos = nieve.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));

  for (const { x, y, ancho, alto } of huecos) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    padre.add(g);
    const caja = (w, h, d, m, px, py, pz, r = 0.008) => malla(new RoundedBoxGeometry(w, h, d, 2, r), m, g, px, py, pz);
    const plano = (w, h, m, px, py, pz) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(px, py, pz);
      g.add(p);
      return p;
    };
    const [w, h] = [ancho - MARCO * 2, alto - MARCO * 2]; // el hueco
    const medio = alto / 2;
    // Lo de fuera, bastante más atrás: al acercarse se mueve distinto que el marco
    if (!sinVista) {
      const k = Math.max(ancho / VENTANA.ancho, alto / VENTANA.alto);
      plano(VISTA.ancho * k, VISTA.alto * k, matVista, 0, (VISTA.alto / 2 - VISTA.baja) * k, -VISTA.lejos * k);
      copos.forEach((m, i) => {
        const p = plano(ancho * 1.5, alto * 1.4, m, 0, medio, -0.24 - i * 0.2);
        const uv = p.geometry.attributes.uv;
        for (let n = 0; n < uv.count; n++) uv.setXY(n, uv.getX(n) * ancho * 1.7 + i * 0.3, uv.getY(n) * alto * 1.6);
      });
    }
    // Grueso de la pared
    for (const l of [-1, 1]) malla(new THREE.PlaneGeometry(GRUESO, h).rotateY(-l * Math.PI / 2), canto, g, l * w / 2, medio, -GRUESO / 2);
    malla(new THREE.PlaneGeometry(w, GRUESO).rotateX(Math.PI / 2), canto, g, 0, MARCO + h, -GRUESO / 2);
    malla(new THREE.PlaneGeometry(w, GRUESO).rotateX(-Math.PI / 2), canto, g, 0, MARCO, -GRUESO / 2);
    // Marco por dentro de la habitación, con su moldura
    for (const l of [-1, 1]) {
      caja(MARCO + 0.012, alto + 0.012, 0.03, blanco, l * (ancho - MARCO) / 2, medio, 0.013);
      caja(0.014, alto + 0.02, 0.044, blanco, l * (ancho / 2 + 0.002), medio, 0.018, 0.005);
    }
    caja(ancho, MARCO + 0.012, 0.03, blanco, 0, alto - MARCO / 2, 0.013);
    caja(ancho + 0.05, 0.022, 0.06, blanco, 0, alto + 0.01, 0.024);
    // Dos hojas metidas en el hueco, cada una con su travesaño
    const [hoja, liston] = [w / 2, 0.034];
    const travesaño = MARCO + h * 0.47;
    for (const l of [-1, 1]) {
      const cx = (l * hoja) / 2;
      for (const q of [-1, 1]) caja(liston, h, 0.04, blanco, cx + q * (hoja - liston) / 2, medio, -0.065);
      caja(hoja, liston, 0.04, blanco, cx, MARCO + h - liston / 2, -0.065);
      caja(hoja, liston * 1.3, 0.04, blanco, cx, MARCO + liston * 0.65, -0.065);
      caja(hoja, 0.018, 0.03, blanco, cx, travesaño, -0.065, 0.005);
      for (const [a, b] of [[MARCO + liston * 1.3, travesaño], [travesaño, MARCO + h - liston]]) plano(hoja - liston * 2, b - a, vidrio, cx, (a + b) / 2, -0.07).renderOrder = 3;
      // Nieve amontonada por fuera, sobre los listones
      for (const [base, gordo] of [[MARCO + liston * 1.3, 0.03], [travesaño + 0.009, 0.013]]) {
        const s = new THREE.Shape();
        const n = hoja - liston * 2;
        s.moveTo(-n / 2, 0);
        for (let i = 0; i <= 14; i++) {
          const u = i / 14;
          s.lineTo(-n / 2 + n * u, gordo * (0.45 + 0.55 * Math.abs(u - 0.5) * 2 + 0.2 * Math.sin(u * 9 + base * 20 + l)));
        }
        s.lineTo(n / 2, 0);
        malla(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), nieveMat, g, cx, base, -0.115).castShadow = false;
      }
    }
    caja(0.03, h, 0.05, blanco, 0, medio, -0.055);
    // Manilla
    caja(0.018, 0.06, 0.012, laton, 0, MARCO + h * 0.34, -0.025, 0.005);
    caja(0.012, 0.05, 0.012, laton, 0, MARCO + h * 0.34 - 0.022, -0.006, 0.005);
    // Repisa, con su apoyo debajo
    caja(ancho + 0.1, 0.032, 0.17, blanco, 0, MARCO - 0.02, 0.05, 0.01);
    caja(ancho + 0.02, 0.045, 0.03, blanco, 0, 0.002, 0.014);
    // Barra y cortinas recogidas a los lados
    const barra = alto + 0.095;
    malla(new THREE.CylinderGeometry(0.011, 0.011, ancho + 0.44, 14).rotateZ(Math.PI / 2), laton, g, 0, barra, 0.1);
    for (const l of [-1, 1]) {
      malla(new THREE.SphereGeometry(0.024, 16, 12), laton, g, l * (ancho / 2 + 0.23), barra, 0.1);
      const largo = barra + 0.05;
      const paño = new THREE.PlaneGeometry(1, 1, 44, 16);
      const p = paño.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5; // de dentro a fuera
        const v = 0.5 - p.getY(i); // de arriba abajo
        const abre = 0.19 + 0.035 * v;
        const pliegue = Math.sin(u * 31 + Math.sin(v * 2.4 + l) * 0.5) * (0.014 + 0.01 * v) + Math.sin(u * 13 + 1) * 0.007;
        p.setXYZ(i, l * (ancho / 2 - 0.022 + (u - 0.12 * v) * abre + 0.004 * Math.sin(v * 5)), barra + 0.012 - v * largo, 0.1 + pliegue);
      }
      if (l < 0) paño.setIndex([...paño.index.array].reverse());
      paño.computeVertexNormals();
      malla(paño, tela, g);
      for (let i = 0; i < 6; i++) malla(new THREE.TorusGeometry(0.016, 0.0028, 6, 18).rotateY(Math.PI / 2), laton, g, l * (ancho / 2 - 0.012 + i * 0.036), barra - 0.004, 0.1).castShadow = false;
    }
  }
  return {
    pintar(t) { nieve.forEach((m, k) => m.offset.set(Math.sin(t * 0.4 + k) * 0.04, t * (0.085 - k * 0.035))); },
  };
}

// Solo para herramientas/ventana.mjs: la foto de la ventana que va en la portada, vista de frente y con la misma luz.
// Ocupa FOTO.ancho × FOTO.alto unidades, con el borde de abajo del marco a FOTO.baja del final.
export const FOTO = { ancho: 1.32, alto: 1.14, baja: 0.08 };
export function fotografiar(lienzo) {
  const K = 1000;
  Object.assign(lienzo.style, { width: `${FOTO.ancho * K}px`, height: `${FOTO.alto * K}px` });
  const s = crearEscena(lienzo, { encuadre: { ancho: 1, alto: 1, centro: 1 }, alPintar() {} });
  iluminar(s);
  const tele = new THREE.PointLight("#ffc090", 3.3, 7, 1.4); // el resplandor de la tele, como llega a la estantería
  tele.position.set(-3.1, -1.07, 3.45);
  const grupo = new THREE.Group();
  s.grupo.add(grupo, tele);
  crearVentanas([{ x: 0, y: 0, ...VENTANA }], grupo, s.malla, { sinVista: true });
  s.escena.background = null;
  s.renderer.setPixelRatio(1);
  s.renderer.setSize(FOTO.ancho * K, FOTO.alto * K, false);
  // De frente y desde la altura de los ojos en la portada: un poco por debajo de la ventana
  const d = 3.7;
  const [abajo, arriba] = [-FOTO.baja, FOTO.alto - FOTO.baja];
  const ojo = -0.25;
  const camara = new THREE.PerspectiveCamera();
  camara.position.set(0, ojo, d);
  camara.projectionMatrix.makePerspective(-FOTO.ancho / 2 / d, FOTO.ancho / 2 / d, (arriba - ojo) / d, (abajo - ojo) / d, 1, 20);
  camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
  s.renderer.shadowMap.needsUpdate = true;
  s.renderer.render(s.escena, camara);
  return lienzo;
}

// La luz de noche del salón: lámpara y reflejos. La usan el salón y la foto.
export function iluminar({ escena, sol }) {
  escena.environmentIntensity = 0.32;
  sol.color.set("#ffe4c8");
  sol.intensity = 1.5;
  sol.position.set(-2.6, 5, 5);
  escena.add(new THREE.HemisphereLight("#ffe0c2", "#5a4a7a", 0.75));
}

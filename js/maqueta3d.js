// Granada en papel recortado, vista desde el Mirador de San Nicolás. Se levanta como un libro desplegable y anochece.
import * as THREE from "three";
import { crearAzar } from "./escena3d.js";
import { apertura, crearGato } from "./gatos3d.js";
import { crearHotel, crearLlave, HOTEL } from "./llave3d.js";
import { relleno } from "./peluche.js";
import { casilla, dibujarLamina, Recortable } from "./papel.js";

const { clamp, damp, smoothstep, lerp } = THREE.MathUtils;
const PISO = 0.135; // grosor de cada lámina del terreno
const FIN_VUELO = 11;

// llave: { hotel, detalle } de contenido.js, si la hay.
export function crearMaqueta(s, llave) {
  const { escena, sol } = s;
  const azar = crearAzar(41);
  const raiz = new THREE.Group();
  escena.add(raiz);
  const { mapa, luces, grano } = dibujarLamina();

  /* ---------- Papel: un solo material con la lámina entera ---------- */

  const uLuz = { value: 0 }; // ventanas encendidas, de 0 a 1
  const uFoco = { value: 0 }; // focos a los pies de la Alhambra
  const papel = (foco, extra = {}) => {
    const m = new THREE.MeshLambertMaterial({ map: mapa, emissiveMap: luces, emissive: "#ffffff", side: THREE.DoubleSide, alphaTest: 0.5, ...extra });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLuz, uFoco });
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float turno; varying float vTurno; varying float vAlto;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTurno = turno; vAlto = position.y;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uLuz; uniform float uFoco; varying float vTurno; varying float vAlto;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance *= 1.5 * smoothstep(vTurno * 0.85, vTurno * 0.85 + 0.12, uLuz);
          ${foco ? "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.27) * uFoco * mix(1.15, 0.5, clamp(vAlto * 1.3, 0.0, 1.0));" : ""}`);
    };
    m.customProgramCacheKey = () => `papel${foco}`;
    return m;
  };
  const M = { casas: papel(false), alhambra: papel(true) };

  /* ---------- Piezas plegadas: tumbadas en la mesa hasta que les toca ---------- */

  const EJE_X = new THREE.Vector3(1, 0, 0);
  const EJE_Y = new THREE.Vector3(0, 1, 0);
  const [mat4, pos, q1, q2, esc] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3()];
  const resorte = (t) => (t <= 0 ? 0 : t > 2 ? 1 : 1 - Math.exp(-4.2 * t) * Math.cos(6.5 * t));
  // pliegue 0: tumbada boca arriba y plana. 1: de pie y con fondo.
  function plegar({ x, y, z, giro = 0, talla = 1, orden, alta }, p, terreno) {
    q1.setFromAxisAngle(EJE_Y, giro).multiply(q2.setFromAxisAngle(EJE_X, -(1 - p) * 1.54));
    esc.set(talla, talla, talla * lerp(0.03, 1, clamp(p, 0, 1)));
    return mat4.compose(pos.set(x, lerp(alta * terreno + 0.04 + orden * 0.0004, y * terreno, clamp(p * 1.6, 0, 1)), z), q1, esc);
  }
  const plegables = []; // { mesh, sitios } con sitios [{ x, y, z, giro, talla, hora }]
  let piezas = 0;
  function levantar(geometria, material, sitios) {
    const mesh = new THREE.InstancedMesh(geometria, material, sitios.length);
    geometria.setAttribute("turno", new THREE.InstancedBufferAttribute(Float32Array.from(sitios, (s) => s.turno ?? azar(0, 1)), 1));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    raiz.add(mesh);
    for (const s of sitios) {
      s.orden = piezas++ % 90; // tumbadas, unas encima de otras
      s.alta = Math.max(s.y, ...[0.5, 1].map((k) => altura(s.x, s.z - (s.talla ?? 1) * k))); // y por encima del escalón de detrás
    }
    plegables.push({ mesh, sitios });
    return mesh;
  }

  /* ---------- Terreno: láminas de papel apiladas, como curvas de nivel ---------- */

  const onda = (x, k) => 0.11 * Math.sin(x * 1.7 + k * 1.3) + 0.07 * Math.sin(x * 3.9 + k * 2.1);
  // El Albaicín baja hacia el río, que corre de lado a lado en z = -1.1
  const bordeBarrio = (x, k) => -0.62 + k * 0.36 + onda(x, k) * (k ? 1 : 0.3);
  const NIVELES = 7;
  const radios = (k) => [3.5 - k * 0.2, 1.62 - k * 0.135];
  const COLINA = { x: 0.1, z: -3.25 };
  function altura(x, z) {
    let n = 0;
    if (z > -1) while (n < NIVELES && z > bordeBarrio(x, n)) n++;
    else {
      while (n < 8) {
        const [a, b] = radios(n);
        const ang = Math.atan2((z - COLINA.z) / b, (x - COLINA.x) / a);
        if (Math.hypot((x - COLINA.x) / a, (z - COLINA.z) / b) > 1 + 0.06 * Math.sin(ang * 5 + n)) break;
        n++;
      }
    }
    return n * PISO;
  }
  const laminas = [];
  function lamina(puntos, y, color, canto) {
    // ExtrudeGeometry dibuja en XY: se tumba para que quede en XZ.
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(puntos.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: PISO - 0.02, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 });
    const claro = new THREE.MeshLambertMaterial({ color: canto });
    const m = new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ color, map: grano }), claro]);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = m.receiveShadow = true;
    raiz.add(m);
    laminas.push({ m, y: y + 0.01, grosor: true });
  }
  const VERDES = ["#8d9a58", "#97a35e", "#a3ac66", "#acb26c", "#b6b974", "#bfbf7c", "#c8c484", "#cfc98b"];
  const TIERRAS = ["#d8c29a", "#dcc7a0", "#e0cca6", "#e3d0ac", "#e6d4b1", "#e9d8b7", "#ecdcbd"];
  for (let k = 0; k < NIVELES; k++) {
    const p = [];
    for (let x = -6; x <= 6.01; x += 0.15) p.push([x, bordeBarrio(x, k)]);
    lamina([...p, [6, 4.2], [-6, 4.2]].reverse(), k * PISO, TIERRAS[k], "#f1e3c3");
  }
  for (let k = 0; k < 8; k++) {
    const [a, b] = radios(k);
    const p = Array.from({ length: 90 }, (_, i) => {
      const ang = (i / 90) * Math.PI * 2;
      const r = 1 + 0.06 * Math.sin(ang * 5 + k);
      return [COLINA.x + Math.cos(ang) * a * r, COLINA.z + Math.sin(ang) * b * r];
    });
    lamina(p.reverse(), k * PISO, VERDES[k], "#b9b884");
  }
  const CIMA = 8 * PISO;

  const mesaMat = new THREE.MeshLambertMaterial({ color: "#d3b98c", map: grano });
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), mesaMat);
  mesa.receiveShadow = true;
  raiz.add(mesa);

  /* ---------- Río, calle y puente ---------- */

  const RIO = (x) => -1.14 + 0.07 * Math.sin(x * 1.3);
  function cinta(nombre, z, ancho, y) {
    const r = new Recortable();
    for (let x = -6; x < 6; x += 0.3) r.cara(nombre, [x, y, z(x) + ancho / 2], [x + 0.3, y, z(x + 0.3) + ancho / 2], [x + 0.3, y, z(x + 0.3) - ancho / 2], [x, y, z(x) - ancho / 2], [1, 0.8]);
    const m = new THREE.Mesh(r.hacer(), M.casas);
    m.receiveShadow = true;
    raiz.add(m);
  }
  cinta("rio", RIO, 0.24, 0.012);
  cinta("adoquin", (x) => RIO(x) + 0.28, 0.3, 0.02);

  // Puente de un ojo, cruzado sobre el río
  {
    const f = new THREE.Shape();
    f.moveTo(-0.24, 0).lineTo(-0.24, 0.07).quadraticCurveTo(0, 0.22, 0.24, 0.07).lineTo(0.24, 0).lineTo(0.12, 0).absarc(0, 0, 0.12, 0, Math.PI, false).lineTo(-0.24, 0);
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08).rotateY(Math.PI / 2);
    const uv = g.attributes.uv;
    const [u0, v0, u1, v1] = casilla("piedra");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(u0, u1, clamp(uv.getX(i) * 1.6 + 0.5, 0, 1)), lerp(v0, v1, clamp(uv.getY(i) * 2.5, 0, 1)));
    levantar(g, M.casas, [{ x: 0.34, y: 0.02, z: RIO(0.34), hora: 1.5 }, { x: -1.9, y: 0.02, z: RIO(-1.9), hora: 1.4 }]);
  }

  /* ---------- Albaicín ---------- */

  const tipos = [
    { w: 1, h: 0.92, d: 0.8, frente: "casa0", lado: "lado0" },
    { w: 1.1, h: 1.02, d: 0.78, frente: "casa1", lado: "lado1", aguas: 4 },
    { w: 0.82, h: 1.12, d: 0.82, frente: "casa2", lado: "lado0", aguas: 4 },
    { w: 0.95, h: 0.84, d: 0.8, frente: "casa3", lado: "lado1" },
    { w: 1.2, h: 0.88, d: 0.8, frente: "casa4", lado: "lado0" },
    { w: 1.05, h: 0.98, d: 0.84, frente: "casa5", lado: "lado1", aguas: 4 },
  ].map((t) => ({ ...t, sitios: [] }));
  const libres = [];
  const cabe = (x, z, r) => libres.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r);
  for (let k = 0; k < NIVELES - 1; k++) {
    for (let x = -3.6 + azar(0, 0.2); x < 3.6;) {
      const talla = azar(0.27, 0.34);
      const z = bordeBarrio(x, k) + 0.185;
      const hueco = azar(0, 1) < (k > 3 ? 0.36 : 0.2); // patios con árboles
      if (!hueco) {
        const t = tipos[Math.floor(azar(0, 5.99))];
        const giro = azar(-0.16, 0.16) + (azar(0, 1) < 0.5 ? Math.PI : 0); // unas miran al río y otras al mirador
        if (!llave || k > 1 || Math.abs(x - HOTEL.x) > 0.36) t.sitios.push({ x, y: (k + 1) * PISO, z, giro, talla, hora: 0.5 + (z + 0.6) * 0.55 + Math.abs(x) * 0.16 + azar(0, 0.25) });
        libres.push({ x, z, r: talla * 0.52 });
      }
      x += talla * azar(1.12, 1.3);
    }
  }
  // Las de la Carrera del Darro, al pie de la colina
  for (let x = -3.2; x < 3.3; x += azar(0.36, 0.52)) {
    if (Math.abs(x - 0.34) < 0.3 || (llave && Math.abs(x - HOTEL.x) < HOTEL.w / 2 + 0.17)) continue;
    tipos[Math.floor(azar(0, 5.99))].sitios.push({ x, y: altura(x, -1.5), z: -1.46, giro: azar(-0.08, 0.08), talla: azar(0.24, 0.29), hora: 1.1 + Math.abs(x) * 0.15 });
  }
  for (const t of tipos) {
    const g = new Recortable().caja(t.w, t.h, t.d, { frente: t.frente, lado: t.lado, techo: null }).tejado(t.w, 0.34, t.d, { y: t.h, vuelo: 0.07, aguas: t.aguas });
    if (t.frente === "casa1") g.caja(0.14, 0.3, 0.14, { frente: "cal", x: 0.3, y: t.h + 0.08, z: 0.05, dv: 0.3 });
    levantar(g.hacer(), M.casas, t.sitios);
  }

  /* ---------- Alhambra y Generalife ---------- */

  const alhambra = (x, z, hora, hacer, y = CIMA + 0.01) => levantar(hacer(new Recortable()).hacer(), M.alhambra, [{ x: x * 0.88, y, z, hora: 2.5 + hora, turno: azar(0.2, 0.9) }]);
  const torre = (w, h, d, frente, lado = "tapial") => (r) => r.caja(w, h, d, { frente, lado }).almenas(w, d, h);
  const sala = (w, h, d, frente, aguas = 4, alto = 0.13) => (r) => r.caja(w, h, d, { frente, lado: "tapial", techo: null, dv: 0.9 }).tejado(w, alto, d, { y: h, vuelo: 0.025, aguas });
  alhambra(0.42, -3.72, 0, (r) => r.caja(0.86, 0.52, 0.5, { frente: "carlos", techo: "cal" }).caja(0.9, 0.04, 0.54, { frente: "cal", y: 0.52, dv: 0.1 }));
  alhambra(-0.24, -3.78, 0.1, sala(0.34, 0.5, 0.34, "palacio", 2, 0.16));
  alhambra(-0.02, -3.7, 0.25, (r) => r.caja(0.15, 0.86, 0.15, { frente: "campanario" }).tejado(0.15, 0.2, 0.15, { y: 0.86, vuelo: 0.015, aguas: 4 }));
  alhambra(-0.42, -3.1, 0.5, torre(0.46, 0.84, 0.4, "comares", "torre"));
  alhambra(0.06, -3.14, 0.35, sala(0.46, 0.36, 0.34, "palacio"));
  alhambra(0.36, -3.02, 0.45, sala(0.24, 0.27, 0.26, "palacio"));
  alhambra(-0.84, -3.18, 0.4, sala(0.36, 0.33, 0.3, "palacio"));
  alhambra(-0.73, -2.98, 0.6, (r) => r.caja(0.17, 0.46, 0.17, { frente: "torre" }).tejado(0.17, 0.1, 0.17, { y: 0.46, vuelo: 0.02, aguas: 4 }));
  alhambra(-1.2, -3.16, 0.5, sala(0.4, 0.24, 0.22, "partal"));
  alhambra(-1.46, -3.1, 0.65, torre(0.16, 0.42, 0.16, "torre"));
  alhambra(0.76, -3.0, 0.5, (r) => r.caja(0.62, 0.22, 0.07, { frente: "tapial", dv: 0.4 }).almenas(0.62, 0.07, 0.22));
  alhambra(0.66, -2.98, 0.7, torre(0.15, 0.4, 0.15, "torre"));
  alhambra(1.36, -3.06, 0.6, (r) => r.caja(0.66, 0.34, 0.3, { frente: "tapial", dv: 0.6 }).almenas(0.66, 0.3, 0.34));
  alhambra(1.06, -3.1, 0.7, torre(0.2, 0.62, 0.2, "alcazaba"));
  alhambra(1.3, -3.2, 0.75, torre(0.15, 0.52, 0.15, "alcazaba"));
  alhambra(1.6, -3.06, 0.85, torre(0.31, 0.76, 0.3, "alcazaba"));
  // Generalife, más arriba y a la izquierda
  alhambra(-2.05, -3.5, 0.8, (r) => r.caja(0.5, 0.2, 0.22, { frente: "partal", lado: "cal", techo: null }).tejado(0.5, 0.09, 0.22, { y: 0.2, vuelo: 0.025, aguas: 4 }).caja(0.16, 0.34, 0.2, { frente: "casa2", x: 0.22 }).tejado(0.16, 0.09, 0.2, { x: 0.22, y: 0.34, vuelo: 0.02, aguas: 4 }), altura(-1.8, -3.5) + 0.01);
  // Bandera de la Torre de la Vela
  {
    const g = new Recortable().caja(0.008, 0.24, 0.008, { frente: "madera" }).cara("cal", [0.004, 0.15, 0], [0.12, 0.15, 0], [0.12, 0.23, 0], [0.004, 0.23, 0]);
    levantar(g.hacer(), M.casas, [{ x: 1.6 * 0.88, y: CIMA + 0.76, z: -3.06, hora: 4.1, turno: 1 }]);
  }

  /* ---------- Árboles ---------- */

  const cruz = (nombre, w, h) => new Recortable()
    .cara(nombre, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0])
    .cara(nombre, [0, 0, w / 2], [0, 0, -w / 2], [0, h, -w / 2], [0, h, w / 2]).hacer();
  const bosque = { arbol0: [], arbol1: [], arbol2: [], cipres: [] };
  const plantar = (especie, x, z, talla, hora, y = altura(x, z)) => bosque[especie].push({ x, y, z, giro: azar(-0.5, 0.5), talla, hora });
  for (let i = 0; i < 6000; i++) { // ladera de la Alhambra, tupida
    const x = azar(-3.1, 3.2);
    const z = azar(-2.9, -1.68);
    const y = altura(x, z);
    if (y < PISO || y >= CIMA || !cabe(x, z, 0.047)) continue;
    libres.push({ x, z, r: 0.047 });
    plantar(azar(0, 1) < 0.2 ? "cipres" : ["arbol0", "arbol0", "arbol1", "arbol2"][Math.floor(azar(0, 3.99))], x, z, azar(0.2, 0.3), 1.7 + y * 0.7 + azar(0, 0.4), y);
  }
  for (const [x, z] of [[-1.75, -3.2], [-1.62, -3.3], [-1.95, -3.25], [-2.2, -3.2], [-1.35, -3.5], [-0.95, -3.6], [0.85, -3.5], [1.0, -3.6], [1.75, -3.5], [-0.6, -3.75]]) plantar("cipres", x, z, azar(0.34, 0.46), 3 + azar(0, 0.4));
  for (let i = 0; i < 700; i++) { // patios del Albaicín
    const x = azar(-3.3, 3.3);
    const z = azar(-0.5, 1.6);
    if (!cabe(x, z, 0.1)) continue;
    libres.push({ x, z, r: 0.09 });
    plantar(azar(0, 1) < 0.55 ? "cipres" : ["arbol0", "arbol1"][i % 2], x, z, azar(0.24, 0.36), 1 + (z + 0.6) * 0.5 + azar(0, 0.4));
  }

  /* ---------- Mirador de San Nicolás ---------- */

  const SUELO = NIVELES * PISO;
  const MURO = { z: 1.98, alto: 0.2 };
  {
    const suelo = new Recortable();
    for (let x = -3; x < 3; x += 0.5) for (let z = 1.9; z < 4; z += 0.5) suelo.cara("adoquin", [x, 0, z + 0.5], [x + 0.5, 0, z + 0.5], [x + 0.5, 0, z], [x, 0, z]);
    const m = new THREE.Mesh(suelo.hacer(), M.casas);
    m.receiveShadow = true;
    raiz.add(m);
    laminas.push({ m, y: SUELO + 0.004 });
    const muro = new Recortable();
    for (let x = -2.75; x < 3; x += 0.5) muro.caja(0.5, MURO.alto - 0.025, 0.13, { frente: "piedra", x, dv: 0.4 }).caja(0.5, 0.025, 0.17, { frente: "cal", x, y: MURO.alto - 0.025, dv: 0.06 });
    levantar(muro.hacer(), M.casas, [{ x: 0, y: SUELO, z: MURO.z, hora: 3.4, turno: 1 }]);
    plantar("arbol1", -1.2, 2.2, 0.85, 3.7, SUELO);
    plantar("arbol0", 1.22, 2.12, 0.82, 3.9, SUELO);
  }
  for (const e in bosque) levantar(cruz(e, e === "cipres" ? 0.62 : 0.95, 1.05), M.casas, bosque[e]);

  // Farolas, con su halo y su charco de luz
  const farolas = [];
  for (let x = -2.6; x < 2.8; x += 0.62) if (!llave || Math.abs(x - HOTEL.x) > 0.25) farolas.push({ x, y: 0.02, z: RIO(x) + 0.15, talla: 0.3, hora: 1.8 + Math.abs(x) * 0.15, turno: 0 });
  for (const [x, k] of [[-1.1, 2], [0.15, 1], [0.95, 3], [-0.35, 4], [1.6, 2], [-1.9, 3]]) farolas.push({ x, y: (k + 1) * PISO, z: bordeBarrio(x, k) + 0.04, talla: 0.3, hora: 2 + k * 0.2, turno: 0 });
  farolas.push({ x: -0.53, y: SUELO, z: 2.14, talla: 0.62, hora: 4.1, turno: 0 }, { x: 0.53, y: SUELO, z: 2.14, talla: 0.62, hora: 4.2, turno: 0 });
  levantar(new Recortable().caja(0.035, 0.74, 0.035, { frente: "madera" }).caja(0.13, 0.18, 0.13, { frente: "farol", y: 0.74 }).tejado(0.13, 0.09, 0.13, { y: 0.92, vuelo: 0.03, aguas: 4 }).hacer(), M.casas, farolas);
  const halo = (() => {
    const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }).getContext("2d");
    const d = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, "#ffd58a");
    d.addColorStop(0.2, "#b8742e");
    d.addColorStop(0.55, "#3a1f0b");
    d.addColorStop(1, "#000");
    c.fillStyle = d;
    c.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const matHalo = new THREE.MeshBasicMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
  const matCharco = matHalo.clone();
  const elHotel = llave && crearHotel(llave, { casas: M.casas, halo });
  const laLlave = llave && crearLlave(llave);
  if (llave) {
    raiz.add(elHotel.raiz);
    s.camara.add(laLlave.raiz); // cuelga delante de los ojos
    escena.add(s.camara);
  }
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), matHalo, farolas.length);
  const charcos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), matCharco, farolas.length);
  farolas.forEach((f, i) => {
    halos.setMatrixAt(i, mat4.makeScale(f.talla * 1.25, f.talla * 1.25, 1).setPosition(f.x, f.y + f.talla * 0.83, f.z + 0.03));
    charcos.setMatrixAt(i, mat4.makeScale(f.talla * 2, 1, f.talla * 1.5).setPosition(f.x, f.y + 0.016, f.z + 0.05));
  });
  halos.frustumCulled = charcos.frustumCulled = false;
  raiz.add(halos, charcos);

  /* ---------- Sierra Nevada y cielo ---------- */

  const sierras = [
    { z: -5.4, alto: 1.5, ancho: 13, base: "#8f9a72", sombra: "#748160", nieve: 0, semilla: 3, hora: 2.9 },
    { z: -6.2, alto: 2.35, ancho: 14, base: "#a79fb0", sombra: "#857e98", nieve: 0.4, semilla: 8, hora: 3.3 },
    { z: -7.1, alto: 3.15, ancho: 15, base: "#b9b4cb", sombra: "#9893b4", nieve: 0.66, semilla: 17, hora: 3.7 },
  ].map(({ z, alto, ancho, base, sombra, nieve, semilla, hora }) => {
    const a = crearAzar(semilla);
    const [W, H] = [2048, 512];
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
    c.lineJoin = "round";
    // Cresta: picos grandes hacia el centro
    const cresta = [];
    for (let x = -20; x <= W + 20; x += a(48, 112)) {
      const centro = 1 - 0.42 * Math.abs(x / W - 0.46) * 2;
      cresta.push([x, H - 18 - (H - 36) * centro * (cresta.length % 2 ? a(0.82, 1) : a(0.66, 0.84))]);
    }
    const silueta = () => {
      c.beginPath();
      c.moveTo(-30, H + 20);
      for (const [x, y] of cresta) c.lineTo(x, y);
      c.lineTo(W + 30, H + 20);
      c.closePath();
    };
    silueta();
    Object.assign(c, { strokeStyle: "#fbf1dc", lineWidth: 12, fillStyle: base });
    c.stroke();
    c.fill();
    c.save();
    c.clip();
    for (let i = 1; i < cresta.length - 1; i++) {
      const [x, y] = cresta[i];
      if (y > cresta[i - 1][1] || y > cresta[i + 1][1]) continue;
      const dx = cresta[i + 1][0] - x;
      const ladera = (color, hondo) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x, y - 4);
        c.lineTo(x + dx * 1.5, y + hondo * 1.05);
        c.lineTo(x + dx * 0.7, y + hondo * 0.8);
        c.lineTo(x + dx * 0.35, y + hondo);
        c.closePath();
        c.fill();
      };
      ladera(sombra, H);
      if (!nieve) continue;
      const n = (H - y) * nieve * a(0.6, 0.8);
      const izq = x - cresta[i - 1][0];
      c.fillStyle = "#fffdf6";
      c.beginPath();
      c.moveTo(x, y - 6);
      c.lineTo(x - izq * 1.2, y + n * 0.9);
      for (let k = 0; k < 5; k++) c.lineTo(x - izq * (1 - k * 0.22), y + n * (k % 2 ? 1 : 0.62));
      c.lineTo(x + dx * 0.2, y + n * 0.9);
      c.lineTo(x + dx * 0.5, y + n * 0.6);
      c.lineTo(x + dx * 1.1, y + n * 0.86);
      c.closePath();
      c.fill();
      ladera("#cfd0e6", n * 0.8);
      c.strokeStyle = "#4b352766";
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + dx * 0.35, y + n * 0.8);
      c.stroke();
    }
    c.restore();
    silueta();
    Object.assign(c, { strokeStyle: "#4b3527", lineWidth: 2 });
    c.stroke();
    const t = new THREE.CanvasTexture(c.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const bisagra = new THREE.Group();
    bisagra.position.set(0, 0.02, z);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto).translate(0, alto / 2, 0), new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    bisagra.add(m);
    raiz.add(bisagra);
    return { bisagra, hora };
  });

  const uNoche = { value: 0 };
  const uTarde = { value: 0 }; // cielo encendido de la puesta de sol
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.ShaderMaterial({
    uniforms: { uNoche, uTarde },
    depthWrite: false,
    vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uNoche; uniform float uTarde; varying vec2 vP;
      void main() {
        float h = clamp(vP.y / 7.5, 0.0, 1.0);
        vec3 dia = h < 0.45 ? mix(vec3(1.0, 0.80, 0.55), vec3(0.98, 0.72, 0.62), h / 0.45) : mix(vec3(0.98, 0.72, 0.62), vec3(0.66, 0.70, 0.83), (h - 0.45) / 0.55);
        vec3 noche = mix(vec3(0.33, 0.27, 0.45), vec3(0.075, 0.085, 0.21), smoothstep(0.05, 0.85, h));
        vec3 tarde = h < 0.5 ? mix(vec3(1.0, 0.52, 0.22), vec3(0.96, 0.42, 0.45), h / 0.5) : mix(vec3(0.96, 0.42, 0.45), vec3(0.40, 0.34, 0.62), (h - 0.5) / 0.5);
        float g = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor = vec4(mix(mix(dia, noche, uNoche), tarde, uTarde) + g * 0.025, 1.0);
      }`,
  }));
  cielo.position.z = -10;
  cielo.renderOrder = -1;
  raiz.add(cielo);

  // Sol, luna, estrellas y nubes cuelgan de hilos, como en un teatrillo
  const colgantes = [];
  function colgar(nombre, x, y, z, talla, { noche = null, vaiven = 0.05 } = {}) {
    const g = new THREE.Group();
    const r = new Recortable().cara(nombre, [-talla / 2, -talla / 2, 0], [talla / 2, -talla / 2, 0], [talla / 2, talla / 2, 0], [-talla / 2, talla / 2, 0]);
    const m = new THREE.Mesh(r.hacer(), M.casas);
    const hilo = new THREE.Mesh(new THREE.BoxGeometry(0.006, 6, 0.002).translate(0, 3 + talla * 0.4, -0.004), new THREE.MeshBasicMaterial({ color: "#e9dcc0", transparent: true, opacity: 0.55 }));
    g.add(m, hilo);
    g.position.set(x, y, z);
    raiz.add(g);
    colgantes.push({ g, nombre, x, y, noche, vaiven, fase: azar(0, 6) });
  }
  colgar("sol", 1.18, 3.83, -7.6, 0.77, { noche: false });
  colgar("luna", -0.5, 3.12, -5, 0.6, { noche: true });
  for (const [x, y, t] of [[-1.5, 3.45, 0.13], [0.12, 3.5, 0.15], [0.42, 3.15, 0.12], [1.05, 3.4, 0.16], [1.5, 3.05, 0.12], [-1.85, 3.2, 0.11], [2.5, 3.9, 0.15], [-2.8, 3.8, 0.15], [3.4, 3.4, 0.13], [-3.7, 3.3, 0.13], [0.75, 4.3, 0.1]]) colgar("estrella", x, y, -5 + azar(-0.2, 0.2), t, { noche: true, vaiven: 0.12 });
  for (const [x, y, z, t] of [[-1.25, 3.0, -4.7, 0.95], [0.5, 2.85, -5.2, 0.7], [2.5, 3.3, -4.9, 1.1], [-3.3, 3.5, -5, 1.2]]) colgar("nube", x, y, z, t);

  /* ---------- Vencejos de papel ---------- */

  const gAla = new THREE.BufferGeometry();
  gAla.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.05, 0, 0, 0.05, 0.16, 0, 0.035], 3));
  gAla.computeVertexNormals();
  const matAla = new THREE.MeshLambertMaterial({ color: "#3b3240", side: THREE.DoubleSide });
  const aves = Array.from({ length: 8 }, (_, i) => {
    const g = new THREE.Group();
    const alas = [1, -1].map((l) => {
      const a = new THREE.Mesh(gAla, matAla);
      a.scale.x = l;
      g.add(a);
      return a;
    });
    g.scale.setScalar(0.4);
    raiz.add(g);
    return { g, alas, fase: i * 0.32 + azar(0, 0.2), r: azar(1.2, 1.7), y: azar(2.15, 2.75) };
  });

  /* ---------- Los gatitos, sentados en el muro y de espaldas ---------- */

  const gatos = [["naranja", -1], ["negro", 1]].map(([nombre, lado]) => {
    const gato = crearGato(nombre, -lado, true); // de espaldas, izquierda y derecha se cambian
    gato.raiz.position.set(lado * 0.165, SUELO + MURO.alto, MURO.z);
    gato.raiz.rotation.y = Math.PI;
    raiz.add(gato.raiz);
    return { gato, lado };
  });

  /* ---------- Cámara: vuelo de presentación y después el dedo ---------- */

  const VUELO = [
    { t: 0, de: [0.3, 8.2, 2.2], a: [0, 0, -1.6] },
    { t: 1.2, de: [0.3, 7.6, 2.6], a: [0, 0, -1.6] },
    { t: 4.6, de: [2.1, 3.5, 2.6], a: [0, 0.6, -2.1] },
    { t: 7.4, de: [-1.5, 2.15, 0.4], a: [0.1, 1.35, -3.1] },
    { t: FIN_VUELO, de: [0, 2.42, 5.6], a: [0, 1.36, -3] },
  ];
  const suave = (a, b, c, d, u) => { // curva que pasa por b y c
    const [m0, m1] = [(c - a) / 2, (d - b) / 2];
    return (2 * b - 2 * c + m0 + m1) * u ** 3 + (-3 * b + 3 * c - 2 * m0 - m1) * u ** 2 + m0 * u + b;
  };
  const [de, a] = [new THREE.Vector3(), new THREE.Vector3()];
  function situar(t) {
    let i = 0;
    while (i < VUELO.length - 2 && t > VUELO[i + 1].t) i++;
    const f = (k) => VUELO[clamp(k, 0, VUELO.length - 1)];
    const x = clamp((t - f(i).t) / (f(i + 1).t - f(i).t), 0, 1);
    const u = i === 0 || i === VUELO.length - 2 ? lerp(x, x * x * (3 - 2 * x), i === 0 ? 1 - x : x) : x;
    for (const [v, k] of [[de, "de"], [a, "a"]]) v.set(...[0, 1, 2].map((e) => suave(f(i - 1)[k][e], f(i)[k][e], f(i + 1)[k][e], f(i + 2)[k][e], u)));
  }
  const objetivo = new THREE.Vector3();

  // Viaje al hotel: hasta la puerta y, con la luz encendida, hasta la ventana.
  const [vDe, vA, ojo] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let tLlave = -1; // segundos desde que cae la llave
  let tViaje = -1; // segundos desde que se coge
  const PUERTA = 4.9; // cuándo gira la llave
  const suaviza = (x) => x * x * x * (x * (6 * x - 15) + 10);
  const llegada = () => (tViaje < 0 ? 0 : suaviza(clamp(tViaje / 3.6, 0, 1)));

  // Luz de tarde, desde la espalda del mirador: es la que enrojece la Alhambra
  sol.position.set(3.4, 4.4, 4.6);
  sol.target.position.set(0, 0.5, -1.2);
  escena.add(sol.target);
  Object.assign(sol.shadow.camera, { left: -4.6, right: 4.6, top: 4.2, bottom: -4.2, near: 0.5, far: 16 });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.normalBias = 0.015;
  const cielo2 = new THREE.HemisphereLight("#e9ecff", "#f0cfa4", 1.5);
  escena.add(cielo2);
  const [luzDia, luzNoche] = [new THREE.Color("#ffd3a0"), new THREE.Color("#8fa4ff")];

  const [luzTarde, techoTarde] = [new THREE.Color("#ff8448"), new THREE.Color("#ffb0a0")];
  const [techoDia, techoNoche, sueloDia, sueloNoche] = ["#e9ecff", "#8b95ff", "#f0cfa4", "#6b5470"].map((c) => new THREE.Color(c));
  relleno.value = 0.08;

  // La llave cae, va a la cerradura, gira, y se enciende la ventana.
  let sonoPuerta = false;
  function pintarHotel(dt, n, quieto) {
    const p = quieto ? 1 : resorte((t - 3.1) * 0.95);
    elHotel.raiz.scale.set(1, Math.max(0.001, p), 1);
    elHotel.raiz.visible = t > 3;
    if (tLlave >= 0) tLlave += dt;
    if (tViaje >= 0) tViaje += dt;
    if (tBrindis >= 0) tBrindis += dt;
    elHotel.pintar(n, tViaje - PUERTA, quieto ? 0 : t, resorte(tLlave - 1), { quien: charla?.linea.gato, habla: apertura(charla?.dicho), brindis: tBrindis, quieto });
    if (tViaje > PUERTA && !sonoPuerta) {
      sonoPuerta = true;
      ruido.cerradura();
      navigator.vibrate?.([25, 90, 40]);
    }
    if (tLlave < 0) return;
    elHotel.cerradura(ojo);
    s.camara.worldToLocal(ojo);
    laLlave.pintar(tLlave, quieto, { fuga: tViaje < 0 ? 0 : tViaje > PUERTA + 0.5 ? 1 : clamp(tViaje / 4.3, 0, 0.999), vuelta: smoothstep(tViaje, PUERTA - 0.5, PUERTA), cerradura: ojo });
  }

  let t = 0;
  let charla = null; // { linea, dicho } mientras hablan los gatitos
  let baja = 0; // cuánto baja la mirada, para dejar sitio a lo que sale por abajo
  let bajaMeta = 0;
  let noche = false;
  let tNoche = 0; // hora del anochecer: de 0 (empieza a ponerse el sol) a 5 (todo encendido)
  let paso = 0.3; // horas de esas por segundo: se va haciendo de noche mientras hablan
  let tBrindis = -1;
  let sonado = 0;
  return {
    lista: () => t > FIN_VUELO,
    anochecer() {
      noche = true;
    },
    deprisa() { paso = 1.3; },
    brindar() { if (tBrindis < 0) { tBrindis = 0; ruido.brindis(); } },
    hablar(linea, dicho) { charla = { linea, dicho }; },
    callar() { charla = null; },
    dejarSitio(cuanto) { bajaMeta = cuanto; },
    soltarLlave() { if (tLlave < 0) { tLlave = 0; ruido.llave(); } },
    irAlHotel() { tViaje = 0; },
    enElHotel: () => tViaje > PUERTA + 4,
    horaNocturna: () => tNoche,
    pintar(dt) {
      const quieto = dt > 1; // "reducir movimiento"
      t += dt;
      if (noche) {
        if (tNoche < 2 && tNoche + dt * paso >= 2) ruido.anochecer();
        tNoche += dt * paso;
      }
      baja = damp(baja, bajaMeta, 2.2, dt);
      const reloj = quieto ? 0 : t;
      if (sonado < 5 && t > 1 + sonado * 0.75) ruido.desplegar(sonado++);
      if (sonado === 5 && t > 7.2) { sonado++; ruido.guitarra(); }

      if (t < 9 || quieto) {
        const terreno = clamp(resorte((t - 0.85) * 0.9), 0, 2); // las piezas tumbadas suben con él
        for (const { mesh, sitios } of plegables) {
          sitios.forEach((s, i) => mesh.setMatrixAt(i, plegar(s, resorte((t - 1 - s.hora) * 0.95), terreno)));
          mesh.instanceMatrix.needsUpdate = true;
        }
        laminas.forEach(({ m, y, grosor }, i) => {
          const p = Math.max(0.01, terreno);
          m.position.y = y * p + 0.001 * i * (1 - Math.min(1, p));
          if (grosor) m.scale.z = Math.min(1, p);
        });
        for (const { bisagra, hora } of sierras) {
          bisagra.rotation.x = -(1 - resorte((t - 1 - hora) * 0.7)) * 1.55;
          bisagra.visible = t > 1;
        }
      }

      const n = smoothstep(tNoche, 1, 3.6);
      const tarde = smoothstep(tNoche, 0, 1.1) * (1 - smoothstep(tNoche, 1.8, 3.6));
      if (llave) pintarHotel(dt, n, quieto);
      uNoche.value = n;
      uTarde.value = tarde;
      uLuz.value = clamp((tNoche - 1.7) / 3, 0, 1);
      uFoco.value = smoothstep(tNoche, 2.8, 4.6);
      matHalo.opacity = smoothstep(tNoche, 2, 3) * 0.95;
      matCharco.opacity = matHalo.opacity * 0.55;
      halos.visible = charcos.visible = matHalo.opacity > 0;
      sol.color.lerpColors(luzDia, luzNoche, n).lerp(luzTarde, tarde);
      sol.intensity = lerp(3, 0.75, n);
      relleno.value = lerp(0.08, 0.4, n); // que el gatito negro no se pierda de noche
      cielo2.intensity = lerp(1.5, 0.75, n);
      cielo2.color.lerpColors(techoDia, techoNoche, n).lerp(techoTarde, tarde * 0.7);
      cielo2.groundColor.lerpColors(sueloDia, sueloNoche, n);
      // Con todo quieto, las sombras no se rehacen.
      s.sombras = t < 9.5 ? 2 : 0;

      for (const c of colgantes) {
        // Lo del día sube por el hilo y lo de la noche baja. El sol se pone detrás de la sierra.
        const fuera = c.noche === null ? (1 - smoothstep(t, 4, 6)) * 4 : c.noche ? 4 * (1 - smoothstep(tNoche, 1.9 + c.fase * 0.12, 3.4 + c.fase * 0.2)) : 4 * (1 - smoothstep(t, 4, 6));
        const puesto = c.nombre === "sol" ? smoothstep(tNoche, 0, 2.3) : 0;
        c.g.visible = fuera < 3.9 && puesto < 1;
        c.g.position.set(c.x + Math.sin(reloj * 0.35 + c.fase) * c.vaiven, c.y + fuera - puesto * 2.5, c.g.position.z);
        c.g.rotation.y = Math.sin(reloj * 0.6 + c.fase) * 0.35;
      }
      for (const v of aves) {
        const ang = reloj * 0.42 + v.fase;
        v.g.visible = t > 5.5 && n < 0.8;
        v.g.position.set(Math.cos(ang) * v.r, v.y + Math.sin(ang * 2.3) * 0.12, -2.3 + Math.sin(ang) * v.r * 0.6);
        v.g.rotation.set(0, -ang + Math.PI, 0.25);
        v.alas.forEach((ala, i) => { ala.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(reloj * 11 + v.fase * 9) * 0.5); });
      }

      // Miran la Alhambra y, de vez en cuando, el uno al otro. De noche se arriman.
      const juntos = smoothstep(tNoche, 2.5, 4.5);
      for (const { gato, lado } of gatos) {
        const g = gato.raiz;
        const p = clamp(resorte((t - 5.2 - lado * 0.12) * 1.1), 0.001, 2);
        g.visible = t > 5.1 && llegada() < 0.35; // se han ido al hotel
        g.scale.set(0.34, 0.34 * p, 0.34);
        g.position.x = lado * lerp(0.165, 0.138, juntos);
        const seMiran = !quieto && t > FIN_VUELO && (t * 0.16 + (lado > 0 ? 0.05 : 0)) % 1 < 0.3;
        const suya = charla && (charla.linea.gato === "naranja") === (lado < 0);
        const cara = suya ? charla.linea.cara : charla?.linea.caraOtro;
        // Para hablar se giran el uno hacia el otro, y se les ve de perfil.
        g.rotation.y = damp(g.rotation.y, Math.PI + (charla ? lado * 0.6 : 0), 4, dt);
        if (charla) objetivo.set(-lado * 0.3, SUELO + (cara === "pena" ? 0.2 : 0.46), MURO.z + 0.16);
        else if (seMiran) objetivo.set(-lado * 0.5, SUELO + 0.55, MURO.z - 0.1);
        else objetivo.set(-0.35, 1.75, -3);
        gato.pintar(dt, t, { objetivo, habla: suya ? apertura(charla.dicho) : 0, cara, feliz: false, quieto, inclina: lado * (charla ? 0.05 : 0.2 * juntos), rapidez: 4 });
      }
    },
    // giro: lo que ha arrastrado el dedo. Se mira alrededor sin salirse del mirador.
    filmar(camara, giro) {
      // En pantallas estrechas se abre el objetivo para que quepa la Alhambra entera.
      camara.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.27, 0.185 / camara.aspect)));
      camara.near = 0.2;
      camara.far = 60;
      camara.updateProjectionMatrix();
      situar(t);
      const libre = smoothstep(t, FIN_VUELO - 2, FIN_VUELO);
      const ang = (0.2 * Math.tanh(giro * 0.8) + (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Math.sin(t * 0.25) * 0.035)) * libre;
      const centro = { x: 0, z: -0.6 };
      const [dx, dz] = [de.x - centro.x, de.z - centro.z];
      de.x = centro.x + dx * Math.cos(ang) + dz * Math.sin(ang);
      de.z = centro.z - dx * Math.sin(ang) + dz * Math.cos(ang);
      camara.position.copy(de);
      a.y -= baja;
      const v = llegada();
      if (v > 0) {
        // Lo que haga falta alejarse para que quepa de ancho, y luego la ventana de cerca.
        const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
        const cerca = suaviza(clamp((tViaje - PUERTA - 0.7) / 2.4, 0, 1));
        const d = lerp(0.42, 0.175, cerca) / Math.min(tan, tan * camara.aspect);
        const frente = HOTEL.z + HOTEL.d / 2;
        const lado = 0.1 * Math.tanh(giro * 0.8) * d;
        // En vertical sobra alto: la ventana sube y el rótulo queda fuera.
        vA.set(HOTEL.x, HOTEL.y + lerp(0.31, HOTEL.suite - 0.01 - Math.max(0, d * tan - 0.17), cerca), frente);
        vDe.set(HOTEL.x + lado, vA.y + d * lerp(0.44, 0.22, cerca), frente + d);
        camara.position.lerp(vDe, v);
        camara.position.y += Math.sin(v * Math.PI) * 0.5;
        a.lerp(vA, v);
      }
      camara.lookAt(a);
    },
  };
}

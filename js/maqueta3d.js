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
const EMPIEZA = 0.45; // la primera pieza
const [SUBE, CADA] = [0, 0.6]; // cuándo empieza a subir el terreno y cuánto tarda más cada altura
// La ciudad despierta en onda, desde el puente del Darro hacia fuera.
const onda2 = (x, z) => Math.hypot(x - 0.34, (z + 1.1) * 1.15);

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
  const uT = { value: 0 }; // segundos de despliegue
  const papel = (foco, extra = {}) => {
    const m = new THREE.MeshLambertMaterial({ map: mapa, emissiveMap: luces, emissive: "#ffffff", side: THREE.DoubleSide, alphaTest: 0.5, ...extra });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLuz, uFoco, uT });
      // Las piezas están guardadas ya de pie. La tarjeta gráfica las tumba y las levanta: es igual de fluido con una que con mil.
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>
          attribute float turno; attribute vec4 sitio; attribute vec3 pliego; varying float vTurno; varying float vAlto;
          uniform float uT;
          const float SUBE = ${SUBE.toFixed(2)}; const float CADA = ${CADA.toFixed(2)};
          float resorte(float t) { return t <= 0.0 ? 0.0 : t > 2.0 ? 1.0 : 1.0 - exp(-4.2 * t) * cos(6.5 * t); }`)
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          float edad = uT - ${EMPIEZA.toFixed(2)} - pliego.x;
          float dePie = pliego.z > 0.5 ? resorte(edad * 0.95) : 1.0;
          float nace = pliego.z > 0.5 ? smoothstep(0.0, 0.26, edad) : 1.0; // brota de la mesa y luego se levanta
          float fondo = mix(0.03, 1.0, clamp(dePie, 0.0, 1.0));
          float tumba = -(1.0 - dePie) * 1.54;
          mat2 gira = mat2(cos(sitio.w), -sin(sitio.w), sin(sitio.w), cos(sitio.w)); // de la pieza a la mesa, en XZ
          mat2 vuelca = mat2(cos(tumba), sin(tumba), -sin(tumba), cos(tumba)); // en YZ
          if (pliego.z > 0.5) {
            objectNormal.xz = objectNormal.xz * gira;
            objectNormal.z /= fondo;
            objectNormal.yz = vuelca * objectNormal.yz;
            objectNormal.xz = gira * objectNormal.xz;
          }`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vTurno = turno; vAlto = position.y - sitio.y * step(0.5, pliego.z);
          if (pliego.z > 0.5) {
            transformed = (transformed - sitio.xyz) * nace;
            transformed.xz = transformed.xz * gira;
            transformed.z *= fondo;
            transformed.yz = vuelca * transformed.yz;
            transformed.xz = gira * transformed.xz;
            transformed += vec3(sitio.x, mix(pliego.y + 0.02 + pliego.z * 0.0004, sitio.y, clamp(dePie * 1.6, 0.0, 1.0)) * resorte((uT - SUBE - sitio.y * CADA) * 0.95), sitio.z);
          }`);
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

  const mat4 = new THREE.Matrix4();
  const resorte = (t) => (t <= 0 ? 0 : t > 2 ? 1 : 1 - Math.exp(-4.2 * t) * Math.cos(6.5 * t));
  // Todas las piezas de un mismo papel acaban en una sola malla. Cada vértice sabe de qué pieza es, dónde va y cuándo se levanta.
  const lotes = [];
  let piezas = 0;
  function levantar(geometria, material, sitios, sombra = true) {
    let lote = lotes.find((l) => l.material === material && l.sombra === sombra);
    if (!lote) lotes.push(lote = { material, sombra, position: [], normal: [], uv: [], turno: [], sitio: [], pliego: [] });
    const { position: p, normal: n, uv } = geometria.attributes;
    for (const { x, y, z, giro = 0, talla = 1, hora, turno = azar(0, 1) } of sitios) {
      const orden = piezas++ % 90; // tumbadas, unas encima de otras
      const alta = Math.max(y, ...[0.5, 1].map((k) => altura(x, z - talla * k))); // y por encima del escalón de detrás
      const [c, s] = [Math.cos(giro), Math.sin(giro)];
      for (let i = 0; i < p.count; i++) {
        const [px, pz, nx, nz] = [p.getX(i) * talla, p.getZ(i) * talla, n.getX(i), n.getZ(i)];
        lote.position.push(x + px * c + pz * s, y + p.getY(i) * talla, z - px * s + pz * c);
        lote.normal.push(nx * c + nz * s, n.getY(i), -nx * s + nz * c);
        lote.uv.push(uv.getX(i), uv.getY(i));
        lote.turno.push(turno);
        lote.sitio.push(x, y, z, giro);
        lote.pliego.push(hora, alta, orden + 1);
      }
    }
  }
  function juntar() {
    for (const { material, sombra, ...datos } of lotes) {
      const g = new THREE.BufferGeometry();
      for (const k in datos) g.setAttribute(k, new THREE.Float32BufferAttribute(datos[k], { uv: 2, turno: 1, sitio: 4 }[k] || 3));
      const m = new THREE.Mesh(g, material);
      m.castShadow = sombra;
      m.receiveShadow = true;
      m.frustumCulled = false;
      raiz.add(m);
    }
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
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(puntos.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: PISO - 0.02, bevelEnabled: false });
    const claro = new THREE.MeshLambertMaterial({ color: canto });
    const m = new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ color, map: grano }), claro]);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = m.receiveShadow = true;
    raiz.add(m);
    laminas.push({ m, y: y + 0.01, grosor: true });
  }
  const VERDES = ["#5f7a45", "#647f48", "#69844b", "#6e884e", "#738c51", "#789055", "#7f9459", "#a39a68"];
  const TIERRAS = ["#d8c29a", "#dcc7a0", "#e0cca6", "#e3d0ac", "#e6d4b1", "#e9d8b7", "#ecdcbd"];
  for (let k = 0; k < NIVELES; k++) {
    const p = [];
    for (let x = -6; x <= 6.01; x += 0.24) p.push([x, bordeBarrio(x, k)]);
    lamina([...p, [6, 4.2], [-6, 4.2]].reverse(), k * PISO, TIERRAS[k], "#f1e3c3");
  }
  for (let k = 0; k < 8; k++) {
    const [a, b] = radios(k);
    const p = Array.from({ length: 60 }, (_, i) => {
      const ang = (i / 60) * Math.PI * 2;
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
  const corrientes = []; // el río y su calle se van dibujando de lado a lado
  function cinta(nombre, z, ancho, y) {
    const r = new Recortable();
    for (let x = -6; x < 6; x += 0.3) r.cara(nombre, [x, y, z(x) + ancho / 2], [x + 0.3, y, z(x + 0.3) + ancho / 2], [x + 0.3, y, z(x + 0.3) - ancho / 2], [x, y, z(x) - ancho / 2], [1, 0.8]);
    const m = new THREE.Mesh(r.hacer(), M.casas);
    m.receiveShadow = true;
    raiz.add(m);
    corrientes.push(m.geometry);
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
    levantar(g, M.casas, [{ x: 0.34, y: 0.02, z: RIO(0.34), hora: 0 }, { x: -1.9, y: 0.02, z: RIO(-1.9), hora: 1.5 }]);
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
  // Buscar solo los vecinos, en vez de comparar cada árbol con todo el bosque.
  const celdas = new Map();
  const CELDA = 0.5;
  const clave = (x, z) => `${x},${z}`;
  const reservar = (x, z, r) => {
    const k = clave(Math.floor(x / CELDA), Math.floor(z / CELDA));
    if (!celdas.has(k)) celdas.set(k, []);
    celdas.get(k).push({ x, z, r });
  };
  const cabe = (x, z, r) => {
    const cx = Math.floor(x / CELDA), cz = Math.floor(z / CELDA);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      for (const o of celdas.get(clave(i, j)) || []) if ((o.x - x) ** 2 + (o.z - z) ** 2 <= (o.r + r) ** 2) return false;
    }
    return true;
  };
  for (let k = 0; k < NIVELES - 1; k++) {
    for (let x = -3.6 + azar(0, 0.2); x < 3.6;) {
      const talla = azar(0.27, 0.34);
      const z = bordeBarrio(x, k) + 0.185;
      const hueco = azar(0, 1) < (k > 3 ? 0.36 : 0.2); // patios con árboles
      if (!hueco) {
        const t = tipos[Math.floor(azar(0, 5.99))];
        const giro = azar(-0.16, 0.16) + (azar(0, 1) < 0.5 ? Math.PI : 0); // unas miran al río y otras al mirador
        if (!llave || k > 1 || Math.abs(x - HOTEL.x) > 0.36) t.sitios.push({ x, y: (k + 1) * PISO, z, giro, talla, hora: 0.15 + onda2(x, z) * 0.72 + azar(0, 0.12) });
        reservar(x, z, talla * 0.52);
      }
      x += talla * azar(1.12, 1.3);
    }
  }
  // Las de la Carrera del Darro, al pie de la colina
  for (let x = -3.2; x < 3.3; x += azar(0.36, 0.52)) {
    if (Math.abs(x - 0.34) < 0.3 || (llave && Math.abs(x - HOTEL.x) < HOTEL.w / 2 + 0.17)) continue;
    tipos[Math.floor(azar(0, 5.99))].sitios.push({ x, y: altura(x, -1.5), z: -1.46, giro: azar(-0.08, 0.08), talla: azar(0.24, 0.29), hora: 0.1 + onda2(x, -1.46) * 0.72 });
  }
  for (const t of tipos) {
    const g = new Recortable().caja(t.w, t.h, t.d, { frente: t.frente, lado: t.lado, techo: null }).tejado(t.w, 0.34, t.d, { y: t.h, vuelo: 0.07, aguas: t.aguas });
    if (t.frente === "casa1") g.caja(0.14, 0.3, 0.14, { frente: "cal", x: 0.3, y: t.h + 0.08, z: 0.05, dv: 0.3 });
    levantar(g.hacer(), M.casas, t.sitios);
  }

  /* ---------- Alhambra y Generalife ---------- */

  // Vista desde San Nicolás, de izquierda a derecha: Partal, Comares, palacios, Carlos V detrás y la Alcazaba con la Vela al final.
  const alhambra = (x, z, hora, hacer, y = CIMA + 0.01) => levantar(hacer(new Recortable()).hacer(), M.alhambra, [{ x, y, z, hora: 2.1 + hora * 1.3, turno: azar(0.2, 0.9) }]);
  const torre = (w, h, d, frente, lado = "tapial") => (r) => r.caja(w, h, d, { frente, lado }).almenas(w, d, h, { t: 0.034, tela: frente === "clara" ? "clara" : "tapial" });
  const torrecilla = (w, h) => (r) => r.caja(w, h, w, { frente: "torre" }).tejado(w, 0.07, w, { y: h, vuelo: 0.018, aguas: 4 });
  const sala = (w, h, d, frente, aguas = 4, alto = 0.1) => (r) => r.caja(w, h, d, { frente, lado: "tapial", techo: null, dv: 0.9 }).tejado(w, alto, d, { y: h, vuelo: 0.022, aguas });
  const muralla = (w, h, d = 0.08) => (r) => r.caja(w, h, d, { frente: "tapial", dv: 0.45 }).almenas(w, d, h, { t: 0.03 });
  alhambra(0.3, -3.66, 0, (r) => r.caja(0.8, 0.5, 0.46, { frente: "carlos", techo: "cal" }).caja(0.84, 0.03, 0.5, { frente: "cal", y: 0.5, dv: 0.1 }));
  alhambra(-0.1, -3.72, 0.1, sala(0.3, 0.5, 0.3, "palacio", 2, 0.13));
  alhambra(-0.27, -3.62, 0.25, (r) => r.caja(0.115, 0.68, 0.115, { frente: "campanario" }).caja(0.135, 0.02, 0.135, { frente: "cal", y: 0.68, dv: 0.1 }).caja(0.075, 0.07, 0.075, { frente: "campanario", y: 0.7, dv: 0.3 }).tejado(0.075, 0.15, 0.075, { y: 0.77, vuelo: 0.012, aguas: 4 }));
  alhambra(-1.24, -3.16, 0.65, torrecilla(0.13, 0.28));
  alhambra(-1.05, -3.14, 0.5, sala(0.27, 0.17, 0.2, "partal"));
  alhambra(-0.88, -3.02, 0.6, torrecilla(0.12, 0.35));
  alhambra(-0.73, -3.1, 0.45, sala(0.27, 0.27, 0.24, "palacio"));
  alhambra(-0.49, -3.04, 0.5, torre(0.33, 0.65, 0.33, "comares", "torre"));
  alhambra(-0.12, -3.26, 0.3, sala(0.34, 0.4, 0.26, "palacio"));
  alhambra(-0.2, -3.04, 0.4, sala(0.22, 0.27, 0.22, "palacio"));
  alhambra(0.03, -3.0, 0.45, sala(0.26, 0.21, 0.22, "palacio"));
  alhambra(0.21, -2.97, 0.5, sala(0.15, 0.14, 0.18, "partal"));
  alhambra(0.45, -2.98, 0.5, muralla(0.36, 0.12));
  alhambra(0.36, -2.95, 0.65, torre(0.125, 0.27, 0.125, "torre"));
  alhambra(0.66, -3.02, 0.6, torre(0.17, 0.2, 0.17, "tapial"));
  alhambra(0.81, -3.1, 0.7, torre(0.19, 0.56, 0.19, "clara"));
  alhambra(0.95, -3.18, 0.75, torre(0.14, 0.46, 0.14, "alcazaba"));
  alhambra(1.04, -3.22, 0.6, muralla(0.36, 0.33, 0.12));
  alhambra(1.05, -3.04, 0.65, muralla(0.36, 0.22, 0.12));
  alhambra(1.07, -2.94, 0.75, torre(0.11, 0.27, 0.11, "torre"));
  alhambra(1.28, -3.04, 0.85, (r) => torre(0.25, 0.6, 0.25, "clara")(r).caja(0.11, 0.11, 0.03, { frente: "sanpedro", y: 0.6, dv: 0.45 }).tejado(0.11, 0.035, 0.03, { y: 0.71, vuelo: 0.01 }));
  alhambra(1.52, -3.04, 0.9, muralla(0.26, 0.2, 0.2));
  // Generalife, más arriba y a la izquierda
  alhambra(-2.05, -3.5, 0.8, (r) => r.caja(0.5, 0.2, 0.22, { frente: "partal", lado: "cal", techo: null }).tejado(0.5, 0.09, 0.22, { y: 0.2, vuelo: 0.025, aguas: 4 }).caja(0.16, 0.34, 0.2, { frente: "casa2", x: 0.22 }).tejado(0.16, 0.09, 0.2, { x: 0.22, y: 0.34, vuelo: 0.02, aguas: 4 }), altura(-1.8, -3.5) + 0.01);
  // Bandera de la Torre de la Vela
  {
    const g = new Recortable().caja(0.008, 0.24, 0.008, { frente: "madera" }).cara("cal", [0.004, 0.15, 0], [0.12, 0.15, 0], [0.12, 0.23, 0], [0.004, 0.23, 0]);
    levantar(g.hacer(), M.casas, [{ x: 1.37, y: CIMA + 0.61, z: -3.04, hora: 4.1, turno: 1 }]);
  }
  // Tajo de San Pedro: el corte de tierra pelada bajo la Alcazaba
  const TAJO = { x: 0.72, abajo: -1.66, arriba: -2.46 };
  const enTajo = (x, z) => Math.abs(x - TAJO.x) < lerp(0.3, 0.1, clamp((z - TAJO.abajo) / (TAJO.arriba - TAJO.abajo), 0, 1)) && z > TAJO.arriba - 0.03;
  {
    const [w, h, fondo] = [0.37, 0.96, TAJO.arriba - TAJO.abajo];
    levantar(new Recortable().cara("tajo", [-w, 0, 0], [w, 0, 0], [w, h, fondo], [-w, h, fondo]).hacer(), M.casas, [{ x: TAJO.x, y: 0.18, z: TAJO.abajo + 0.04, hora: 1.7, turno: 1 }]);
  }
  // Campanario del barrio, junto al río
  levantar(new Recortable().caja(0.16, 0.86, 0.16, { frente: "sanpedro" }).tejado(0.16, 0.12, 0.16, { y: 0.86, vuelo: 0.03, aguas: 4 }).hacer(), M.casas, [{ x: 0.56, y: PISO, z: -0.4, hora: 1.6, turno: 0.3 }]);
  reservar(0.56, -0.4, 0.12);

  /* ---------- Árboles ---------- */

  const cruz = (nombre, w, h) => new Recortable()
    .cara(nombre, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0])
    .cara(nombre, [0, 0, w / 2], [0, 0, -w / 2], [0, h, -w / 2], [0, h, w / 2]).hacer();
  const bosque = { arbol0: [], arbol1: [], arbol2: [], cipres: [] };
  const plantar = (especie, x, z, talla, hora, y = altura(x, z)) => bosque[especie].push({ x, y, z, giro: azar(-0.5, 0.5), talla, hora });
  for (let i = 0; i < 2400; i++) { // ladera tupida, con menos intentos de colocación
    const x = azar(-3.1, 3.2);
    const z = azar(-2.9, -1.68);
    const y = altura(x, z);
    if (y < PISO || y >= CIMA || enTajo(x, z) || !cabe(x, z, 0.037)) continue;
    reservar(x, z, 0.037);
    plantar(azar(0, 1) < 0.1 ? "cipres" : azar(0, 1) < 0.05 ? "arbol2" : azar(0, 1) < 0.65 ? "arbol0" : "arbol1", x, z, azar(0.2, 0.29), 0.35 + onda2(x, z) * 0.85 + azar(0, 0.22), y);
  }
  for (const [x, z] of [[-1.75, -3.2], [-1.62, -3.3], [-1.95, -3.25], [-2.2, -3.2], [-1.4, -3.5], [-1.22, -3.45], [-1.05, -3.6], [-0.9, -3.45], [-0.75, -3.6], [0.74, -3.5], [0.63, -3.4], [0.9, -3.6], [1.06, -3.5], [1.14, -3.6], [1.7, -3.3], [1.8, -3.5], [-0.62, -3.75], [0.55, -3.15]]) plantar("cipres", x, z, azar(0.36, 0.5), 3 + azar(0, 0.4));
  for (let i = 0; i < 700; i++) { // patios del Albaicín
    const x = azar(-3.3, 3.3);
    const z = azar(-0.5, 1.6);
    if (!cabe(x, z, 0.1)) continue;
    reservar(x, z, 0.09);
    plantar(azar(0, 1) < 0.55 ? "cipres" : ["arbol0", "arbol1"][i % 2], x, z, azar(0.24, 0.36), 0.35 + onda2(x, z) * 0.72 + azar(0, 0.2));
  }

  /* ---------- Mirador de San Nicolás ---------- */

  const SUELO = NIVELES * PISO;
  const MURO = { z: 1.98, alto: 0.2 };
  {
    const suelo = new Recortable();
    for (let x = -3; x < 3; x += 0.5) for (let z = 1.9; z < 4; z += 0.5) suelo.cara("empedrado", [x, 0, z + 0.5], [x + 0.5, 0, z + 0.5], [x + 0.5, 0, z], [x, 0, z]);
    const m = new THREE.Mesh(suelo.hacer(), M.casas);
    m.receiveShadow = true;
    raiz.add(m);
    laminas.push({ m, y: SUELO + 0.004 });
    const muro = new Recortable();
    for (let x = -2.75; x < 3; x += 0.5) muro.caja(0.5, MURO.alto - 0.025, 0.13, { frente: "piedra", x, dv: 0.4 }).caja(0.5, 0.025, 0.17, { frente: "cal", x, y: MURO.alto - 0.025, dv: 0.06 });
    levantar(muro.hacer(), M.casas, [{ x: 0, y: SUELO, z: MURO.z, hora: 3.4, turno: 1 }]);
    // Placa de azulejos y macetas de Fajalauza con geranios
    levantar(new Recortable().caja(0.3, 0.135, 0.012, { frente: "letrero", lado: "cal" }).hacer(), M.casas, [{ x: 0, y: SUELO + 0.022, z: MURO.z + 0.07, hora: 3.7, turno: 1 }]);
    const tiesto = new Recortable().caja(0.085, 0.075, 0.085, { frente: "fajalauza", techo: "madera" }).caja(0.1, 0.016, 0.1, { frente: "fajalauza", y: 0.07, dv: 0.12, techo: "madera" });
    for (const g of [[-0.07, 0.07], [0.07, 0.07], [0, 0.1]]) tiesto.cara("geranio", [-0.085, g[1], g[0] * 0.5], [0.085, g[1], g[0] * 0.5], [0.085, g[1] + 0.12, g[0] * 0.7], [-0.085, g[1] + 0.12, g[0] * 0.7]);
    levantar(tiesto.hacer(), M.casas, [-0.375, 0.375, -0.92, 0.92].map((x) => ({ x, y: SUELO + MURO.alto, z: MURO.z, giro: x * 0.3, hora: 3.9, turno: 1 })));
    plantar("arbol1", -1.2, 2.2, 0.85, 3.7, SUELO);
    plantar("arbol0", 1.22, 2.12, 0.82, 3.9, SUELO);
  }
  for (const e in bosque) levantar(cruz(e, e === "cipres" ? 0.62 : 0.95, 1.05), M.casas, bosque[e], false);

  // Farolas, con su halo y su charco de luz
  const farolas = [];
  for (let x = -2.6; x < 2.8; x += 0.62) if (!llave || Math.abs(x - HOTEL.x) > 0.25) farolas.push({ x, y: 0.02, z: RIO(x) + 0.15, talla: 0.3, hora: 0.5 + onda2(x, -1) * 0.72, turno: 0 });
  for (const [x, k] of [[-1.1, 2], [0.15, 1], [0.95, 3], [-0.35, 4], [1.6, 2], [-1.9, 3]]) farolas.push({ x, y: (k + 1) * PISO, z: bordeBarrio(x, k) + 0.04, talla: 0.3, hora: 2 + k * 0.2, turno: 0 });
  farolas.push({ x: -0.53, y: SUELO, z: 2.14, talla: 0.62, hora: 4.1, turno: 0 }, { x: 0.53, y: SUELO, z: 2.14, talla: 0.62, hora: 4.2, turno: 0 });
  levantar(new Recortable().caja(0.035, 0.74, 0.035, { frente: "madera" }).caja(0.1, 0.02, 0.1, { frente: "madera", y: 0.73 }).caja(0.13, 0.17, 0.13, { frente: "farol", y: 0.75, techo: "madera" }).caja(0.155, 0.018, 0.155, { frente: "madera", y: 0.92 }).tejado(0.13, 0.08, 0.13, { y: 0.938, vuelo: 0.005, aguas: 4, tela: "madera" }).caja(0.02, 0.05, 0.02, { frente: "madera", y: 1.0 }).hacer(), M.casas, farolas);
  juntar();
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
  const elHotel = llave && crearHotel(llave, { casas: M.casas, halo, renderer: s.renderer });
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

  // Como es de verdad: un macizo largo y suave, nevado por arriba, con el pico del Veleta a la derecha del centro.
  const ola = (x, ...o) => o.reduce((s, [f, a, d]) => s + a * Math.sin(x * f + d), 0);
  const bulto = (x, c, izq, der) => Math.exp(-(((x - c) / (x < c ? izq : der)) ** 2));
  const sierras = [
    { z: -5.4, alto: 1.75, ancho: 13, base: "#7f9160", sombra: "#6a7d50", hora: 2.9, // cerros verdes; el de la izquierda, más alto
      perfil: (x) => 0.34 + 0.5 * bulto(x, 0.22, 0.16, 0.13) + 0.1 * bulto(x, 0.8, 0.1, 0.16) + ola(x, [31, 0.018, 1], [67, 0.008, 2]) },
    { z: -6.2, alto: 2.1, ancho: 14, base: "#9aa0b4", sombra: "#848ba5", hora: 3.3,
      perfil: (x) => 0.5 + 0.24 * bulto(x, 0.44, 0.1, 0.13) + 0.16 * bulto(x, 0.69, 0.06, 0.1) + 0.12 * bulto(x, 0.2, 0.1, 0.1) + ola(x, [43, 0.02, 0], [97, 0.01, 1]) },
    { z: -7.1, alto: 3, ancho: 15, base: "#aeb0cc", sombra: "#989bbd", nieve: 0.3, hora: 3.7,
      perfil: (x) => 0.5 + 0.26 * bulto(x, 0.47, 0.2, 0.24) + 0.1 * bulto(x, 0.425, 0.035, 0.05) + 0.13 * bulto(x, 0.575, 0.05, 0.022) + ola(x, [37, 0.016, 2], [83, 0.01, 0], [171, 0.005, 1]) },
  ].map(({ z, alto, ancho, base, sombra, nieve, perfil, hora }) => {
    const [W, H] = [2048, 512];
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
    c.lineJoin = c.lineCap = "round";
    const y = (px) => H - 10 - (H - 24) * perfil(px / W);
    const silueta = (baja = () => 0) => {
      c.beginPath();
      c.moveTo(-30, H + 20);
      for (let x = -20; x <= W + 20; x += 8) c.lineTo(x, y(x) + baja(x));
      c.lineTo(W + 30, H + 20);
      c.closePath();
    };
    silueta();
    Object.assign(c, { strokeStyle: "#fbf1dc", lineWidth: 12, fillStyle: nieve ? "#fffdf6" : base });
    c.stroke();
    c.fill();
    c.save();
    c.clip();
    if (nieve) { // la nieve baja más por las canales
      const canal = (x) => H * nieve * (0.62 + 0.2 * Math.sin(x * 0.021) + 0.16 * Math.abs(Math.sin(x * 0.047 + 1)) + 0.1 * Math.abs(Math.sin(x * 0.113)));
      silueta(canal);
      c.fillStyle = base;
      c.fill();
      Object.assign(c, { strokeStyle: "#4b352744", lineWidth: 2 });
      c.stroke();
    }
    // Barrancos: pliegues suaves que bajan de la cresta
    const a = crearAzar(Math.round(alto * 100));
    for (let x = 10; x < W; x += a(34, 78)) {
      const [h, w, d] = [a(90, 230), a(12, 30), a(-30, 30)];
      const y0 = y(x) + a(8, 40);
      c.globalAlpha = 0.6;
      c.fillStyle = nieve ? "#b9bfe0" : sombra;
      c.beginPath();
      c.moveTo(x, y0);
      c.quadraticCurveTo(x + w + d * 0.4, y0 + h * 0.5, x + d + w, y0 + h);
      c.quadraticCurveTo(x + d * 0.5, y0 + h * 0.6, x, y0);
      c.fill();
    }
    c.globalAlpha = 1;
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
    { t: 0, de: [0.9, 4.1, 4.3], a: [0.25, 0.1, -1.1] },
    { t: 3.4, de: [1.7, 3.1, 3.3], a: [0.1, 0.5, -1.9] },
    { t: 6.8, de: [-1.1, 2.15, 1.5], a: [0.05, 1.25, -3.1] },
    { t: FIN_VUELO, de: [0, 2.42, 5.6], a: [0, 1.36, -3] },
  ];
  // Curva que pasa por todos los puntos sin cambios bruscos de velocidad: en cada uno lleva la media de antes y después.
  const velocidad = (i, k, e) => (i <= 0 || i >= VUELO.length - 1 ? 0 : (VUELO[i + 1][k][e] - VUELO[i - 1][k][e]) / (VUELO[i + 1].t - VUELO[i - 1].t));
  const [de, a] = [new THREE.Vector3(), new THREE.Vector3()];
  function situar(t) {
    let i = 0;
    while (i < VUELO.length - 2 && t > VUELO[i + 1].t) i++;
    const dura = VUELO[i + 1].t - VUELO[i].t;
    const u = clamp((t - VUELO[i].t) / dura, 0, 1);
    for (const [v, k] of [[de, "de"], [a, "a"]]) for (let e = 0; e < 3; e++) {
      const [b, c, m0, m1] = [VUELO[i][k][e], VUELO[i + 1][k][e], velocidad(i, k, e) * dura, velocidad(i + 1, k, e) * dura];
      v.setComponent(e, (2 * b - 2 * c + m0 + m1) * u ** 3 + (-3 * b + 3 * c - 2 * m0 - m1) * u ** 2 + m0 * u + b);
    }
  }
  const objetivo = new THREE.Vector3();

  // Viaje al hotel: hasta la puerta y, con la luz encendida, hasta la ventana.
  const [vDe, vA, vP, vQ, ojo] = Array.from({ length: 5 }, () => new THREE.Vector3());
  let tLlave = -1; // segundos desde que cae la llave
  let tViaje = -1; // segundos desde que se coge
  const recto = new THREE.Quaternion();
  const PUERTA = 5.9; // cuándo se abre: la llave llega, entra y da media vuelta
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
  const [luzDia, luzNoche, luzAlba] = ["#ffd3a0", "#8fa4ff", "#b9b6ff"].map((c) => new THREE.Color(c));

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
    if (tViaje > PUERTA - 0.15 && !sonoPuerta) {
      sonoPuerta = true;
      ruido.cerradura();
      navigator.vibrate?.([25, 90, 40]);
    }
  }
  // Con la cámara ya en su sitio, para que la llave no se despegue de la cerradura.
  function pintarLlave() {
    if (tLlave < 0) return;
    s.camara.updateWorldMatrix(true, false);
    elHotel.cerradura(ojo);
    s.camara.worldToLocal(ojo);
    laLlave.pintar(tLlave, matchMedia("(prefers-reduced-motion: reduce)").matches, {
      fuga: clamp(tViaje / 3.9, 0, 1),
      mete: smoothstep(tViaje, 4.1, 4.8),
      vuelta: smoothstep(tViaje, 5.1, PUERTA),
      fin: tViaje > PUERTA + 2.6,
      cerradura: ojo,
      recto: s.camara.getWorldQuaternion(recto).invert(),
    });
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
  let desplegada = false;
  let aspecto = 0;
  s.sombras = 0;
  return {
    // Dibuja una vez las sombras con todo en su sitio, detrás del telón.
    hornear() {
      uT.value = 99;
      for (const { m, y, grosor } of laminas) { m.visible = true; m.position.y = y; if (grosor) m.scale.z = 1; }
      for (const { bisagra } of sierras) { bisagra.rotation.x = 0; bisagra.visible = true; }
      for (const { gato } of gatos) { gato.raiz.scale.setScalar(0.34); gato.raiz.visible = true; }
      if (elHotel) { elHotel.raiz.scale.y = 1; elHotel.raiz.visible = true; }
      s.renderer.shadowMap.needsUpdate = true;
      s.renderer.render(escena, s.camara);
      this.pintar(0);
      this.filmar(s.camara, 0);
    },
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
      if (sonado < 5 && t > 0.4 + sonado * 0.85) ruido.desplegar(sonado++);
      if (sonado === 5 && t > 7.2) { sonado++; ruido.guitarra(); }

      if (!desplegada) {
        uT.value = quieto ? 99 : t;
        corrientes.forEach((g, i) => g.setDrawRange(0, quieto ? Infinity : 6 * Math.round(40 * smoothstep(t, -0.5 + i * 0.25, 1.1 + i * 0.25))));
        // Las sombras son las de la ciudad ya levantada y van apareciendo con ella: no hay que rehacerlas.
        sol.shadow.intensity = quieto ? 1 : smoothstep(t, 1.6, 6);
        laminas.forEach(({ m, y, grosor }, i) => {
          const p = quieto ? 1 : Math.max(0.01, resorte((t - SUBE - y * CADA) * 0.95)); // cada lámina, después de la de abajo
          if (!grosor) m.visible = quieto || t > 2.6; // el suelo del mirador queda detrás de la cámara
          m.position.y = y * p + 0.001 * i * (1 - Math.min(1, p));
          if (grosor) m.scale.z = Math.min(1, p);
        });
        for (const { bisagra, hora } of sierras) {
          bisagra.rotation.x = -(1 - resorte((t - EMPIEZA - hora) * 0.7)) * 1.55;
          bisagra.visible = t > EMPIEZA + hora;
        }
        desplegada = quieto || t >= 9;
      }

      const n = smoothstep(tNoche, 1, 3.6);
      const tarde = smoothstep(tNoche, 0, 1.1) * (1 - smoothstep(tNoche, 1.8, 3.6));
      if (llave) pintarHotel(dt, n, quieto);
      // Al levantarse está a punto de amanecer, con alguna luz encendida; el sol sale mientras la ciudad termina de ponerse en pie.
      const alba = quieto || noche ? 0 : 1 - smoothstep(t, 1.2, 5.4);
      uNoche.value = Math.max(n, alba * 0.55);
      uTarde.value = tarde;
      uLuz.value = Math.max(clamp((tNoche - 1.7) / 3, 0, 1), alba * 0.6);
      uFoco.value = smoothstep(tNoche, 2.8, 4.6);
      matHalo.opacity = smoothstep(tNoche, 2, 3) * 0.95;
      matCharco.opacity = matHalo.opacity * 0.55;
      halos.visible = charcos.visible = matHalo.opacity > 0;
      sol.color.lerpColors(luzDia, luzNoche, n).lerp(luzTarde, tarde);
      sol.color.lerp(luzAlba, alba * 0.6);
      sol.intensity = lerp(lerp(3, 0.75, n), 1.9, alba);
      relleno.value = lerp(0.08, 0.4, n); // que el gatito negro no se pierda de noche
      cielo2.intensity = lerp(lerp(1.5, 0.75, n), 1.35, alba);
      cielo2.color.lerpColors(techoDia, techoNoche, n).lerp(techoTarde, tarde * 0.7).lerp(techoNoche, alba * 0.4);
      cielo2.groundColor.lerpColors(sueloDia, sueloNoche, n);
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
        if (!g.visible) continue;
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
      if (aspecto !== camara.aspect) {
        aspecto = camara.aspect;
        camara.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.27, 0.185 / aspecto)));
        camara.near = 0.2;
        camara.far = 60;
        camara.updateProjectionMatrix();
      }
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
        const cerca = suaviza(clamp((tViaje - PUERTA - 0.3) / 2.8, 0, 1));
        const cabe = Math.min(tan, tan * camara.aspect);
        const d = lerp(0.26, 0.175, cerca) / cabe;
        const frente = HOTEL.z + HOTEL.d / 2;
        const lado = 0.1 * Math.tanh(giro * 0.8) * d;
        // En vertical sobra alto: la ventana sube y el rótulo queda fuera.
        vA.set(HOTEL.x, HOTEL.y + lerp(0.31, HOTEL.suite - 0.01 - Math.max(0, d * tan - 0.17), cerca), frente);
        vDe.set(HOTEL.x + lado, vA.y + d * lerp(0.44, 0.22, cerca), frente + d);
        // Primero, la cerradura de cerca y de lado, que se vea entrar la llave.
        const abre = suaviza(clamp((tViaje - PUERTA - 0.3) / 2, 0, 1));
        const dp = 0.085 / cabe;
        vA.lerp(elHotel.cerradura(vP).add(vQ.set(0.012, 0.008, 0.02)), 1 - abre);
        vDe.lerp(vQ.set(0.62 * dp, 0.4 * dp, 0.75 * dp).add(vP), 1 - abre);
        camara.position.lerp(vDe, v);
        camara.position.y += Math.sin(v * Math.PI) * 0.5;
        a.lerp(vA, v);
      }
      camara.lookAt(a);
      if (laLlave) pintarLlave();
    },
  };
}

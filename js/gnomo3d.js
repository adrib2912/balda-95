import * as THREE from "three";

function tubo(puntos, radios, { lados = 14, tramos = 24, aplasta = 1, tapas = true } = {}) {
  const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
  const { tangents, normals, binormals } = curva.computeFrenetFrames(tramos, false);
  const radio = (u) => {
    const x = u * (radios.length - 1);
    const i = Math.min(Math.floor(x), radios.length - 2);
    const f = x - i;
    return radios[i] + (radios[i + 1] - radios[i]) * (f * f * (3 - 2 * f));
  };
  const pos = [];
  const idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= tramos; i++) {
    const u = i / tramos;
    curva.getPointAt(u, p);
    const r = radio(u);
    for (let j = 0; j <= lados; j++) {
      const a = (j / lados) * Math.PI * 2;
      const n = normals[i].clone().multiplyScalar(Math.cos(a) * r).addScaledVector(binormals[i], Math.sin(a) * r * aplasta);
      pos.push(p.x + n.x, p.y + n.y, p.z + n.z);
    }
  }
  for (let i = 0; i < tramos; i++) for (let j = 0; j < lados; j++) {
    const a = i * (lados + 1) + j;
    const b = a + lados + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  if (tapas) for (const [i, s] of [[0, -1], [tramos, 1]]) {
    const r = radio(i / tramos);
    if (r < 1e-4) continue;
    curva.getPointAt(i / tramos, p);
    p.addScaledVector(tangents[i], s * r * 0.6);
    const c = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    const v = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    const b0 = i * (lados + 1);
    const n = v(b0).sub(v(c)).cross(v(b0 + 1).sub(v(c)));
    const fuera = n.dot(tangents[i]) * s > 0;
    for (let j = 0; j < lados; j++) {
      const a = b0 + j;
      if (fuera) idx.push(c, a, a + 1);
      else idx.push(c, a + 1, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const torno = (perfil, lados = 28) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), lados);

export function crearGnomo() {
  const m = (color, luz = 0.3, extra = {}) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: luz, ...extra });
  const piel = m("#f2c3a0");
  const colorete = m("#f19a8c");
  const rojo = m("#d42c2c");
  const rojoOscuro = m("#a81f24");
  const abrigo = m("#3f67bd", 0.22);
  const pantalon = m("#6d4a2e", 0.2);
  const bota = m("#3e2717", 0.18);
  const cuero = m("#5b3a22", 0.2);
  const oro = m("#f1c24a", 0.45);
  const barbaM = m("#f7f3ea", 0.35);
  const blanco = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const pupila = new THREE.MeshBasicMaterial({ color: "#1b1614" });
  const pieza = (g, mat, padre, x = 0, y = 0, z = 0) => {
    const p = new THREE.Mesh(g, mat);
    p.position.set(x, y, z);
    padre.add(p);
    return p;
  };

  const raiz = new THREE.Group();

  for (const l of [-1, 1]) {
    const x = l * 0.13;
    pieza(tubo([[x, 0.12, 0], [x, 0.115, 0.3], [x, 0.08, 0.5], [x, -0.05, 0.56], [x, -0.16, 0.55]], [0.12, 0.12, 0.115, 0.1, 0.095]), pantalon, raiz);
    pieza(new THREE.CylinderGeometry(0.1, 0.105, 0.12, 18), bota, raiz, x, -0.21, 0.55);
    pieza(new THREE.SphereGeometry(0.12, 20, 14), bota, raiz, x, -0.28, 0.6).scale.set(0.9, 0.62, 1.3);
    pieza(tubo([[x, -0.29, 0.68], [x, -0.275, 0.76], [x, -0.235, 0.82], [x, -0.19, 0.845]], [0.085, 0.065, 0.045, 0.028], { tramos: 16 }), bota, raiz);
    pieza(new THREE.TorusGeometry(0.105, 0.03, 8, 20).rotateX(Math.PI / 2), cuero, raiz, x, -0.14, 0.55);
  }

  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  pieza(torno([[0, 0.02], [0.27, 0.03], [0.31, 0.12], [0.31, 0.24], [0.29, 0.36], [0.26, 0.44], [0.18, 0.51], [0.08, 0.55], [0, 0.56]]), abrigo, cuerpo).scale.set(1, 1, 0.9);
  for (const l of [-1, 1]) pieza(new THREE.SphereGeometry(0.11, 16, 12), abrigo, cuerpo, l * 0.24, 0.41, 0);
  pieza(new THREE.TorusGeometry(0.31, 0.035, 8, 32).rotateX(Math.PI / 2), cuero, cuerpo, 0, 0.21, 0).scale.set(1, 1, 0.9);
  pieza(new THREE.BoxGeometry(0.12, 0.1, 0.03), oro, cuerpo, 0, 0.21, 0.29);
  pieza(new THREE.BoxGeometry(0.07, 0.05, 0.032), cuero, cuerpo, 0, 0.21, 0.292);
  for (const y of [0.12, 0.06]) pieza(new THREE.SphereGeometry(0.022, 10, 8), oro, cuerpo, 0, y, 0.29);

  const cabeza = new THREE.Group();
  cabeza.position.y = 0.5;
  cuerpo.add(cabeza);
  pieza(new THREE.SphereGeometry(0.23, 28, 20), piel, cabeza, 0, 0.17, 0);
  for (const l of [-1, 1]) pieza(new THREE.SphereGeometry(0.065, 14, 10), piel, cabeza, l * 0.225, 0.17, -0.01).scale.set(0.55, 1, 0.8);
  pieza(new THREE.SphereGeometry(0.095, 20, 14), colorete, cabeza, 0, 0.13, 0.23).scale.set(1.05, 0.92, 1);
  for (const l of [-1, 1]) pieza(new THREE.SphereGeometry(0.06, 14, 10), colorete, cabeza, l * 0.135, 0.1, 0.17).scale.set(1, 0.7, 0.5);

  const parpados = [];
  for (const l of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(l * 0.088, 0.195, 0.195);
    ojo.rotation.y = l * 0.25;
    cabeza.add(ojo);
    pieza(new THREE.SphereGeometry(0.046, 16, 12), blanco, ojo).scale.set(1, 1.1, 0.55);
    pieza(new THREE.SphereGeometry(0.026, 12, 10), pupila, ojo, 0, -0.012, 0.02).scale.set(1, 1.1, 0.5);
    pieza(new THREE.SphereGeometry(0.008, 8, 6), blanco, ojo, -0.008, -0.004, 0.033);
    const parpado = new THREE.Group();
    ojo.add(parpado);
    pieza(new THREE.SphereGeometry(0.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), piel, parpado).scale.set(1.05, 1.15, 0.62);
    parpado.rotation.x = 0.55;
    parpados.push(parpado);
    pieza(tubo([[l * 0.03, 0.258, 0.222], [l * 0.09, 0.265, 0.212], [l * 0.155, 0.235, 0.172]], [0.026, 0.034, 0.02], { lados: 8, tramos: 8 }), barbaM, cabeza);
  }

  const gBarba = torno([[0, -0.5], [0.06, -0.44], [0.14, -0.3], [0.2, -0.14], [0.23, 0], [0.22, 0.08], [0.16, 0.13], [0, 0.15]], 26);
  const q = gBarba.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const y = q.getY(i);
    const a = Math.atan2(q.getZ(i), q.getX(i));
    const ondula = 1 + 0.06 * Math.sin(a * 7 + y * 9) * Math.min(1, -y * 3);
    q.setXYZ(i, q.getX(i) * ondula, y, q.getZ(i) * ondula * 0.55 + (y < 0 ? y * y * 0.5 : 0));
  }
  gBarba.computeVertexNormals();
  pieza(gBarba, barbaM, cabeza, 0, 0.02, 0.17);
  const boca = pieza(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: "#6a2622" }), cabeza, 0, 0.035, 0.255);
  boca.scale.set(1.3, 0.35, 0.5);
  for (const l of [-1, 1]) pieza(tubo([[0, 0.085, 0.29], [l * 0.08, 0.07, 0.27], [l * 0.14, 0.02, 0.23], [l * 0.16, -0.04, 0.2]], [0.045, 0.042, 0.03, 0.012], { lados: 10, tramos: 12 }), barbaM, cabeza);
  for (const l of [-1, 1]) pieza(new THREE.SphereGeometry(0.07, 12, 10), barbaM, cabeza, l * 0.2, 0.08, 0.04).scale.set(0.7, 1.2, 1);

  const gorro = new THREE.Group();
  gorro.position.set(0, 0.325, -0.015);
  gorro.rotation.set(-0.1, 0, 0.06);
  cabeza.add(gorro);
  pieza(new THREE.TorusGeometry(0.215, 0.05, 10, 32).rotateX(Math.PI / 2), rojoOscuro, gorro);
  pieza(torno([[0.235, -0.02], [0.232, 0.08], [0.205, 0.18], [0.155, 0.28], [0.1, 0.33], [0, 0.34]]), rojo, gorro);
  pieza(tubo([[0, 0.26, 0], [0.01, 0.42, -0.03], [0.09, 0.57, -0.07], [0.22, 0.62, -0.08], [0.31, 0.55, -0.06]], [0.15, 0.1, 0.065, 0.035, 0.005], { lados: 18, tramos: 30 }), rojo, gorro);

  const cana = new THREE.Group();
  cana.position.set(0, 0.2, 0.4);
  cuerpo.add(cana);
  pieza(new THREE.CylinderGeometry(0.014, 0.03, 2.1, 8).translate(0, 0.8, 0), m("#b07a42", 0.25), cana);
  pieza(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14).rotateZ(Math.PI / 2), m("#8b9098", 0.3), cana, 0.05, 0.12, -0.03);
  const puntaCana = new THREE.Object3D();
  puntaCana.position.y = 1.85;
  cana.add(puntaCana);
  for (const y of [0, 0.17]) {
    const mano = pieza(new THREE.SphereGeometry(0.07, 14, 10), piel, cana, 0, y, 0);
    mano.scale.set(1.05, 0.95, 1);
    pieza(new THREE.SphereGeometry(0.03, 10, 8), piel, cana, 0, y + 0.06, 0.04);
  }
  const brazo = (pts) => pieza(tubo(pts, [0.09, 0.08, 0.075, 0.075]), abrigo, cuerpo);
  brazo([[0.24, 0.41, 0.02], [0.31, 0.22, 0.18], [0.2, 0.18, 0.33], [0.06, 0.19, 0.38]]);
  brazo([[-0.24, 0.41, 0.02], [-0.31, 0.26, 0.25], [-0.16, 0.27, 0.46], [-0.04, 0.285, 0.535]]);

  return { raiz, cuerpo, cabeza, gorro, boca, parpados, cana, puntaCana };
}

// La entrega del ramo, con las mismas muñecas del salón y sin otro renderizador.
import * as THREE from "three";
import { crearPersona } from "./personas3d.js";
import { estadoEntrega, LLEGADA_GATOS } from "./guion-ramo.js";

export const SUELO_RAMO = -0.95;
const { lerp, smoothstep } = THREE.MathUtils;

export function crearEntrega(s, ramo) {
  const { grupo } = s;
  const portador = new THREE.Group();
  grupo.add(portador);
  portador.add(ramo);
  ramo.position.y = 0.85; // el origen del portador es el nudo que sujetan las manos
  portador.scale.setScalar(0.25);

  const entrega = crearPersona("clara", { articulada: true, ligera: true });
  const recibe = crearPersona("morena", { articulada: true, ligera: true });
  grupo.add(entrega.raiz, recibe.raiz);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.12 }));
  suelo.position.y = SUELO_RAMO;
  suelo.receiveShadow = true;
  grupo.add(suelo);

  const metas = Array.from({ length: 6 }, () => new THREE.Vector3());
  const [izqDa, derDa, izqRecibe, derRecibe, miraDa, miraRecibe] = metas;
  const manoDa = new THREE.Vector3(), manoRecibe = new THREE.Vector3();
  const descanso = new THREE.Vector3(-0.25, SUELO_RAMO + 0.34, 0.3);
  const mundo = (v, x, y, z) => grupo.localToWorld(v.set(x, y, z));
  let anterior = 0;

  return {
    pintar(t, dt, balanceo = 0, quieto = false) {
      if (quieto) t = LLEGADA_GATOS;
      const e = estadoEntrega(t);
      const salen = t >= 1.8;
      entrega.raiz.visible = recibe.raiz.visible = salen;
      entrega.raiz.position.set(lerp(-1.9, -0.6, e.entrar) + e.ofrecer * 0.2 - e.apartar * 0.25,
        SUELO_RAMO + 0.34 - e.rodilla * 0.12, -0.04);
      const anda = e.entrar > 0 && e.entrar < 1 ? (t - 1.8) * 11 : null;
      if (anda !== null && !quieto) entrega.raiz.position.y += Math.abs(Math.sin(anda)) * 0.018;
      entrega.raiz.rotation.set(0, lerp(0.9, 0.3, e.recoger), 0);
      recibe.raiz.position.set(0.48, SUELO_RAMO + 0.34, -0.02);
      recibe.raiz.rotation.set(0, -0.3, e.timida * 0.035);
      grupo.updateWorldMatrix(true, true);

      // Una mano recoge el nudo y la otra acompaña; la posición final del ramo
      // sale de las muñecas reales, para que no flote al cambiar de portadora.
      mundo(derDa, lerp(-0.25, 0, e.ofrecer), lerp(SUELO_RAMO + 0.34, -0.43, e.ofrecer), lerp(0.3, 0.2, e.ofrecer));
      mundo(izqDa, -0.39, -0.49, 0.17);
      mundo(izqRecibe, lerp(0.1, 0.18, e.abrazar), lerp(-0.4, -0.57, e.abrazar), 0.22);
      mundo(derRecibe, 0.32, -0.53, 0.22);
      mundo(miraDa, lerp(-0.25, 0.48, e.ofrecer), lerp(-0.3, 0.05, e.ofrecer), 0.1);
      mundo(miraRecibe, e.timida > 0.2 ? 0.05 : -0.4, e.timida > 0.2 ? -0.36 : 0.05, 0.22);
      entrega.pintar(dt, t, {
        objetivo: miraDa, depie: 1, paso: anda, arrodilla: e.rodilla,
        cara: "ilusion", feliz: e.aceptar > 0.5, inclina: -0.06,
        manos: [izqDa, derDa], pesoManos: e.recoger * (1 - e.soltar), quieto,
      });
      recibe.pintar(dt, t, {
        objetivo: miraRecibe, depie: 1, cara: e.timida > 0.2 ? "timida" : "ilusion",
        feliz: e.timida > 0.7 || e.abrazar > 0.8, inclina: -e.timida * 0.18,
        manos: [izqRecibe, derRecibe], pesoManos: e.aceptar,
        timida: e.timida, quieto,
      });
      entrega.manos[1].getWorldPosition(manoDa);
      recibe.manos[0].getWorldPosition(manoRecibe);
      grupo.worldToLocal(manoDa);
      grupo.worldToLocal(manoRecibe);
      portador.position.copy(descanso).lerp(manoDa, e.recoger).lerp(manoRecibe, e.aceptar);
      portador.rotation.set(0, -0.12, lerp(-0.05, 0.12, e.abrazar) + balanceo * 0.55);
      portador.scale.setScalar(0.25);
      Object.assign(s.encuadre, {
        ancho: lerp(0.75, 1.15, smoothstep(t, 1.5, 3.2)),
        alto: lerp(0.88, 1.08, smoothstep(t, 1.5, 3.2)),
        centro: lerp(-0.27, -0.2, e.entrar), inclinacion: 0.12,
      });
      if (anterior < 4 && t >= 4 && !quieto) ruido.patitas();
      anterior = t;
      return e;
    },
  };
}

// Tiempos de la entrega. Solo movimiento: los textos siguen en contenido.js.
export const LLEGADA_GATOS = 6.5;
export const NOTA_RAMO = 5.2;
const paso = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function estadoEntrega(t) {
  return {
    momento: t < 1.2 ? "montaje" : t < 2.4 ? "entrada" : t < 3 ? "recogida" : t < 4 ? "entrega" : t < LLEGADA_GATOS ? "aceptacion" : "gatos",
    montar: paso(t, 0, 1.2),
    entrar: paso(t, 1.2, 2.4),
    recoger: paso(t, 2.4, 3),
    ofrecer: paso(t, 3, 4),
    timida: paso(t, 3.5, 4.1) * (1 - paso(t, 5.2, 6)),
    aceptar: paso(t, 4, 4.8),
    soltar: paso(t, 4.5, 5.2),
    abrazar: paso(t, 4.8, 5.6),
    apartar: paso(t, 5.4, 6.3),
    gatos: t >= LLEGADA_GATOS,
  };
}

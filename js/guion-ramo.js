// Tiempos de la entrega. Solo movimiento: los textos siguen en contenido.js.
export const LLEGADA_GATOS = 14;
const paso = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function estadoEntrega(t) {
  return {
    momento: t < 1.8 ? "montaje" : t < 4 ? "entrada" : t < 5.6 ? "recogida" : t < 7.6 ? "rodilla" : t < 9.2 ? "entrega" : t < 14 ? "aceptacion" : "gatos",
    montar: paso(t, 0, 1.8),
    entrar: paso(t, 1.8, 4),
    recoger: paso(t, 4, 5.3),
    rodilla: paso(t, 5.6, 7.2) * (1 - paso(t, 11.2, 12.8)),
    ofrecer: paso(t, 6, 8),
    timida: paso(t, 7.6, 8.8) * (1 - paso(t, 11, 12.6)),
    aceptar: paso(t, 9.2, 10.8),
    soltar: paso(t, 10.1, 11.2),
    abrazar: paso(t, 10.8, 12.3),
    apartar: paso(t, 12, 13.8),
    gatos: t >= LLEGADA_GATOS,
  };
}

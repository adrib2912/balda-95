// En la web publicada, textos y fotos van cifrados (los prepara publicar.mjs) y la clave viaja en el enlace, tras la #.
// Lo que va tras la # no se envía al servidor. En local se usa contenido.js sin cifrar.
const enLocal = Boolean(window.CONTENIDO);
let clave = null;

async function descifrar(ruta) {
  clave ||= crypto.subtle.importKey("raw",
    Uint8Array.from(atob(location.hash.slice(1).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)),
    "AES-GCM", false, ["decrypt"]);
  const r = await fetch(`${ruta}.cif`);
  if (!r.ok) throw new Error(`No se ha encontrado ${ruta}`);
  const datos = new Uint8Array(await r.arrayBuffer());
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: datos.subarray(0, 12) }, await clave, datos.subarray(12));
}

async function cargarContenido() {
  return enLocal ? window.CONTENIDO : JSON.parse(new TextDecoder().decode(await descifrar("contenido")));
}

const direcciones = new Map();
// Dirección que se puede poner en un src: el archivo tal cual, o su copia descifrada.
function abrirArchivo(ruta, tipo = "") {
  if (enLocal) return Promise.resolve(ruta);
  if (!direcciones.has(ruta)) direcciones.set(ruta, descifrar(ruta).then((d) => URL.createObjectURL(new Blob([d], { type: tipo }))));
  return direcciones.get(ruta);
}

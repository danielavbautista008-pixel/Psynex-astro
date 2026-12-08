// =====================================================================
// cambio: ARCHIVO NUEVO — lib/mapa.ts
// Mapa con OpenStreetMap (librería Leaflet, gratis y sin llave).
//  - cargarLeaflet(): trae Leaflet desde unpkg solo cuando se necesita.
//  - mapaConPin(): dibuja el mapa con el pin del consultorio.
//  - urlGoogleMaps() / urlComoLlegar(): abrir la ubicación en Google Maps
//    (son enlaces normales, tampoco necesitan llave).
//  - buscarDireccion(): busca una dirección con Nominatim (OpenStreetMap).
//    Tiene límite de 1 búsqueda por segundo: solo se usa cuando el psicólogo
//    toca "Buscar", nunca automáticamente.
// =====================================================================

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

// Centro por defecto: Sogamoso, Boyacá
export const CENTRO_SOGAMOSO: [number, number] = [5.7146, -72.9339];

let cargando: Promise<any> | null = null;

export function cargarLeaflet(): Promise<any> {
  const w = window as any;
  if (w.L) return Promise.resolve(w.L);
  if (cargando) return cargando;
  cargando = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = LEAFLET_CSS;
      document.head.appendChild(css);
    }
    const js = document.createElement("script");
    js.src = LEAFLET_JS;
    js.async = true;
    js.onload = () => resolve(w.L);
    js.onerror = () => { cargando = null; reject(new Error("No se pudo cargar el mapa")); };
    document.head.appendChild(js);
  });
  return cargando;
}

// Ícono del pin con Bootstrap Icons y el color del tema (sin imágenes externas)
function iconoPin(L: any) {
  return L.divIcon({
    className: "psx-pin",
    html: '<i class="bi bi-geo-alt-fill"></i>',
    iconSize: [34, 34],
    iconAnchor: [17, 32],
  });
}

export async function mapaConPin(
  contenedor: HTMLElement,
  lat: number,
  lng: number,
  opciones: { arrastrable?: boolean; zoom?: number; alMover?: (lat: number, lng: number) => void } = {},
) {
  const L = await cargarLeaflet();
  const mapa = L.map(contenedor, { scrollWheelZoom: false }).setView([lat, lng], opciones.zoom ?? 16);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }).addTo(mapa);
  const pin = L.marker([lat, lng], { draggable: !!opciones.arrastrable, icon: iconoPin(L) }).addTo(mapa);
  if (opciones.alMover) {
    const avisar = () => { const p = pin.getLatLng(); opciones.alMover!(p.lat, p.lng); };
    pin.on("dragend", avisar);
    // Tocar el mapa también mueve el pin (más fácil en el celular)
    mapa.on("click", (e: any) => { pin.setLatLng(e.latlng); avisar(); });
  }
  // Si el mapa estaba oculto al crearse, recalcula su tamaño
  window.setTimeout(() => mapa.invalidateSize(), 200);
  return { mapa, pin, L };
}

export const urlGoogleMaps = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export const urlComoLlegar = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export async function buscarDireccion(texto: string): Promise<{ lat: number; lng: number; nombre: string } | null> {
  const q = /colombia/i.test(texto) ? texto : `${texto}, Colombia`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=co&accept-language=es&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  if (!r.ok) return null;
  const d = await r.json();
  if (!Array.isArray(d) || d.length === 0) return null;
  return { lat: Number(d[0].lat), lng: Number(d[0].lon), nombre: String(d[0].display_name ?? "") };
}

// ---------------------------------------------------------------------
// cambio: RUTA desde la ubicación del paciente hasta el consultorio.
// Usa el servidor gratuito de rutas de OpenStreetMap (routing.openstreetmap.de),
// con perfil a pie o en carro. Uso justo: solo se recalcula cada cierto tiempo.
// ---------------------------------------------------------------------
export type Modo = "pie" | "carro";

export interface Paso { texto: string; lat: number; lng: number; distancia: number }
export interface Ruta { linea: [number, number][]; distancia: number; duracion: number; pasos: Paso[] }

const MOD: Record<string, string> = {
  left: "a la izquierda", right: "a la derecha",
  "slight left": "levemente a la izquierda", "slight right": "levemente a la derecha",
  "sharp left": "bien cerrado a la izquierda", "sharp right": "bien cerrado a la derecha",
  straight: "derecho", uturn: "en U",
};

// Pasa la instrucción de OSRM (en inglés) a una frase en español
function instruccion(m: any, calle: string): string {
  const mod = MOD[m?.modifier ?? ""] ?? "";
  const por = calle ? ` por ${calle}` : "";
  switch (m?.type) {
    case "depart": return `Sal${por}`;
    case "arrive": return "Llegaste al consultorio";
    case "turn": return m.modifier === "straight" ? `Sigue derecho${por}` : m.modifier === "uturn" ? `Da la vuelta${por}` : `Gira ${mod}${por}`;
    case "new name": case "continue":
      if (m.modifier === "uturn") return `Da la vuelta${por}`;
      return `Continúa ${mod || "derecho"}${por}`;
    case "end of road": return `Al final de la vía, gira ${mod}${por}`;
    case "fork": return `En la bifurcación, mantente ${mod}${por}`;
    case "merge": return `Incorpórate ${mod}${por}`;
    case "roundabout": case "rotary": case "roundabout turn":
      return `En la glorieta, toma la ${m.exit ? m.exit + "ª " : ""}salida${por}`;
    default: return `Sigue ${mod || "derecho"}${por}`;
  }
}

export async function calcularRuta(desde: [number, number], hasta: [number, number], modo: Modo): Promise<Ruta | null> {
  const perfil = modo === "pie" ? "routed-foot" : "routed-car";
  const url = `https://routing.openstreetmap.de/${perfil}/route/v1/driving/${desde[1]},${desde[0]};${hasta[1]},${hasta[0]}?overview=full&geometries=geojson&steps=true`;
  const r = await fetch(url);
  if (!r.ok) return null;
  const d = await r.json();
  const ruta = d?.routes?.[0];
  if (!ruta) return null;
  const pasos: Paso[] = [];
  for (const leg of ruta.legs ?? []) {
    for (const st of leg.steps ?? []) {
      const [lng, lat] = st.maneuver?.location ?? [0, 0];
      pasos.push({ texto: instruccion(st.maneuver, st.name ?? ""), lat, lng, distancia: Number(st.distance ?? 0) });
    }
  }
  return {
    linea: (ruta.geometry?.coordinates ?? []).map((c: number[]) => [c[1], c[0]] as [number, number]),
    distancia: Number(ruta.distance ?? 0),
    duracion: Number(ruta.duration ?? 0),
    pasos,
  };
}

// Distancia en metros entre dos puntos (fórmula de haversine)
export function distanciaMetros(a: [number, number], b: [number, number]): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const textoDistancia = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace(".", ",")} km` : `${Math.round(m)} m`);
export const textoDuracion = (s: number) => {
  const min = Math.max(1, Math.round(s / 60));
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
};

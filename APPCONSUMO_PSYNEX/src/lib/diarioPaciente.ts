// =====================================================================
// cambio: ARCHIVO NUEVO — diario de ánimo que el paciente COMPARTIÓ con su
// psicólogo (vista del psicólogo, en el historial del paciente).
// Solo llegan los días que el paciente marcó "Compartir con mi psicólogo".
// También muestra si aceptó el consentimiento informado.
// =====================================================================
export interface DiaDiario {
  fecha: string; estado: number; emociones: string[]; causas: string[];
  sueno: string; energia: string; nota: string;
}

const CARAS = ["", "😣", "🙁", "😐", "🙂", "😄"];
const TEXTO = ["", "Muy mal", "Mal", "Normal", "Bien", "Muy bien"];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, clase = "", texto = "") => {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
};

const fechaCorta = (f: string) =>
  new Date(`${f}T12:00:00-05:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" }).replace(".", "");

export function pintarDiario(contenedor: HTMLElement | null, registros: DiaDiario[], consentimiento: string | null) {
  if (!contenedor) return;
  contenedor.replaceChildren();

  const titulo = el("h3", "dp-titulo", "Diario de ánimo compartido");
  const aviso = el("p", "dp-aviso", "Solo ves los días que el paciente decidió compartir contigo.");
  const ci = el("p", "dp-ci");
  ci.textContent = consentimiento
    ? `✔ Consentimiento informado aceptado el ${fechaCorta(consentimiento.slice(0, 10))}.`
    : "Consentimiento informado: aún no registrado en Psynex.";
  contenedor.append(titulo, aviso, ci);

  if (!registros.length) {
    contenedor.append(el("p", "dp-vacio", "El paciente no ha compartido su diario contigo."));
    return;
  }

  // Barras de los últimos 30 días compartidos (más antiguo a la izquierda)
  const barras = el("div", "dp-barras");
  barras.setAttribute("role", "img");
  barras.setAttribute("aria-label", "Ánimo de los días compartidos, de 1 (muy mal) a 5 (muy bien)");
  [...registros].slice(0, 30).reverse().forEach((r) => {
    const b = el("span", "dp-barra");
    b.style.height = `${r.estado * 20}%`;
    b.style.opacity = String(0.35 + r.estado * 0.13);
    b.title = `${fechaCorta(r.fecha)}: ${TEXTO[r.estado]}`;
    barras.append(b);
  });
  contenedor.append(barras);

  // Promedio
  const prom = registros.slice(0, 30).reduce((s, r) => s + r.estado, 0) / Math.min(30, registros.length);
  contenedor.append(el("p", "dp-prom", `Promedio de los días compartidos: ${CARAS[Math.round(prom)]} ${TEXTO[Math.round(prom)]} (${prom.toFixed(1)} de 5)`));

  // Últimos 5 días con detalle
  const lista = el("ul", "dp-lista");
  registros.slice(0, 5).forEach((r) => {
    const li = el("li");
    li.append(el("strong", "", `${CARAS[r.estado]} ${fechaCorta(r.fecha)} · ${TEXTO[r.estado]}`));
    const extra = [
      r.emociones.length ? `Emociones: ${r.emociones.join(", ")}` : "",
      r.causas.length ? `Por: ${r.causas.join(", ")}` : "",
      r.sueno ? `Durmió ${r.sueno} h` : "",
      r.energia ? `Energía ${r.energia.toLowerCase()}` : "",
    ].filter(Boolean).join(" · ");
    if (extra) li.append(el("span", "", extra));
    if (r.nota) li.append(el("em", "", `“${r.nota}”`));
    lista.append(li);
  });
  contenedor.append(lista);
}

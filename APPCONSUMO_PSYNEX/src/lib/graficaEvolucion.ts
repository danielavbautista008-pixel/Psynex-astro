// =====================================================================
// cambio: ARCHIVO NUEVO — gráfica de EVOLUCIÓN de los cuestionarios
// (RF-109 y RF-110). Dibuja una línea por cuestionario (PHQ-9 y GAD-7)
// con el puntaje como % del máximo, para poder compararlos aunque sus
// máximos sean distintos (27 y 21). Al pasar el mouse por un punto sale
// el puntaje real. Botones: "Últimos 30 días" / "Todo".
// Se dibuja con SVG (no necesita librerías) y usa los colores del tema.
// =====================================================================

export interface PuntoEvolucion {
  sigla: string;   // "PHQ-9", "GAD-7"...
  puntaje: number;
  maximo: number;
  fecha: string;   // fecha en que lo respondió
}

const SERIES: { sigla: string; nombre: string; color: string }[] = [
  { sigla: "PHQ-9", nombre: "PHQ-9 · Depresión", color: "var(--primary, #4a6b5d)" },
  { sigla: "GAD-7", nombre: "GAD-7 · Ansiedad", color: "#d4913b" },
];

const NS = "http://www.w3.org/2000/svg";
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, String(v)));
  return e;
};

const fechaCorta = (t: number) =>
  new Date(t).toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" }).replace(".", "");

const ESTILOS = `
.evo { display: grid; gap: 10px; }
.evo-cabeza { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.evo-cabeza strong { font-size: 13px; }
.evo-rango { display: inline-flex; border: 1px solid var(--border, #ddd); border-radius: 999px; overflow: hidden; }
.evo-rango button { padding: 4px 12px; border: 0; background: transparent; color: var(--text, #222); font: inherit; font-size: 11.5px; cursor: pointer; }
.evo-rango button.activo { background: var(--primary, #4a6b5d); color: var(--on-primary, #fff); }
.evo-svg { width: 100%; height: auto; overflow: visible; }
.evo-svg text { font-size: 9px; fill: var(--text-muted, #777); font-family: inherit; }
.evo-leyenda { display: flex; gap: 14px; flex-wrap: wrap; font-size: 11.5px; color: var(--text, #222); }
.evo-leyenda span { display: inline-flex; align-items: center; gap: 6px; }
.evo-leyenda i { width: 14px; height: 3px; border-radius: 2px; display: inline-block; }
.evo-vacio { margin: 0; font-size: 12px; color: var(--text-muted, #777); }
.evo-nota { margin: 0; font-size: 11px; color: var(--text-muted, #777); }
`;

function asegurarEstilos() {
  if (document.getElementById("evo-estilos")) return;
  const s = document.createElement("style");
  s.id = "evo-estilos";
  s.textContent = ESTILOS;
  document.head.append(s);
}

export function pintarEvolucion(contenedor: HTMLElement | null, datos: PuntoEvolucion[], titulo = "Evolución de tus cuestionarios") {
  if (!contenedor) return;
  asegurarEstilos();

  const puntos = datos
    .map((d) => ({ ...d, t: new Date(d.fecha).getTime(), sigla: String(d.sigla).toUpperCase().replace(/\s/g, "") }))
    .filter((d) => !Number.isNaN(d.t) && d.maximo > 0 && SERIES.some((s) => s.sigla === d.sigla));

  contenedor.replaceChildren();
  const caja = document.createElement("div");
  caja.className = "evo";
  contenedor.append(caja);

  const cabeza = document.createElement("div");
  cabeza.className = "evo-cabeza";
  const h = document.createElement("strong");
  h.textContent = titulo;
  const rango = document.createElement("div");
  rango.className = "evo-rango";
  rango.setAttribute("role", "group");
  rango.setAttribute("aria-label", "Periodo");
  cabeza.append(h, rango);
  caja.append(cabeza);

  const zona = document.createElement("div");
  caja.append(zona);

  if (puntos.length === 0) {
    const p = document.createElement("p");
    p.className = "evo-vacio";
    p.textContent = "Todavía no hay resultados de PHQ-9 o GAD-7 para graficar.";
    zona.append(p);
    return;
  }

  const hace30 = Date.now() - 30 * 86_400_000;
  const hayRecientes = puntos.some((p) => p.t >= hace30);
  let modo: "30" | "todo" = hayRecientes ? "30" : "todo";

  (["30", "todo"] as const).forEach((m) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = m === "30" ? "Últimos 30 días" : "Todo";
    b.addEventListener("click", () => { modo = m; dibujar(); });
    b.dataset.modo = m;
    rango.append(b);
  });

  function dibujar() {
    rango.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.classList.toggle("activo", b.dataset.modo === modo));
    zona.replaceChildren();
    const lista = puntos.filter((p) => modo === "todo" || p.t >= hace30).sort((a, b) => a.t - b.t);
    if (lista.length === 0) {
      const p = document.createElement("p");
      p.className = "evo-vacio";
      p.textContent = "No hay resultados en los últimos 30 días. Toca \"Todo\" para ver los anteriores.";
      zona.append(p);
      return;
    }

    const W = 520, H = 200, izq = 34, der = 12, arr = 10, aba = 26;
    const ancho = W - izq - der, alto = H - arr - aba;
    let t0 = Math.min(...lista.map((p) => p.t));
    let t1 = Math.max(...lista.map((p) => p.t));
    if (t1 - t0 < 86_400_000) { t0 -= 43_200_000; t1 += 43_200_000; }
    const x = (t: number) => izq + ((t - t0) / (t1 - t0)) * ancho;
    const y = (pct: number) => arr + (1 - pct) * alto;

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "evo-svg", role: "img", "aria-label": "Gráfica de evolución de PHQ-9 y GAD-7" });

    // Guías: 0, 25, 50, 75 y 100 % (cortes de severidad aproximados)
    [0, 0.25, 0.5, 0.75, 1].forEach((g) => {
      svg.append(el("line", { x1: izq, x2: W - der, y1: y(g), y2: y(g), stroke: "currentColor", "stroke-opacity": g === 0 ? 0.25 : 0.08 }));
      const tx = el("text", { x: izq - 6, y: y(g) + 3, "text-anchor": "end" });
      tx.textContent = `${Math.round(g * 100)}%`;
      svg.append(tx);
    });

    // Fechas abajo (inicio, mitad y fin)
    [t0, (t0 + t1) / 2, t1].forEach((t, i) => {
      const tx = el("text", { x: x(t), y: H - 8, "text-anchor": i === 0 ? "start" : i === 2 ? "end" : "middle" });
      tx.textContent = fechaCorta(t);
      svg.append(tx);
    });

    SERIES.forEach((s) => {
      const ps = lista.filter((p) => p.sigla === s.sigla);
      if (!ps.length) return;
      const d = ps.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(Math.min(1, p.puntaje / p.maximo)).toFixed(1)}`).join(" ");
      svg.append(el("path", { d, fill: "none", stroke: s.color, "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
      ps.forEach((p) => {
        const c = el("circle", { cx: x(p.t), cy: y(Math.min(1, p.puntaje / p.maximo)), r: 4, fill: "var(--surface, #fff)", stroke: s.color, "stroke-width": 2 });
        const tt = el("title", {});
        tt.textContent = `${s.sigla}: ${p.puntaje}/${p.maximo} · ${fechaCorta(p.t)}`;
        c.append(tt);
        svg.append(c);
      });
    });

    const leyenda = document.createElement("div");
    leyenda.className = "evo-leyenda";
    SERIES.filter((s) => lista.some((p) => p.sigla === s.sigla)).forEach((s) => {
      const sp = document.createElement("span");
      sp.innerHTML = `<i style="background:${s.color}"></i>${s.nombre}`;
      leyenda.append(sp);
    });

    const nota = document.createElement("p");
    nota.className = "evo-nota";
    nota.textContent = "Más alto = más síntomas. Se muestra en % del puntaje máximo para comparar los dos cuestionarios. Pasa el mouse por un punto para ver el puntaje.";

    zona.append(svg, leyenda, nota);
  }

  dibujar();
}

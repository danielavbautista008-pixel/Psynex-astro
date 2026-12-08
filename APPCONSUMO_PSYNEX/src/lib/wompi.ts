// =====================================================================
// cambio: ARCHIVO NUEVO — pago con el WIDGET de Wompi.
// El pago se abre como ventana emergente encima de Psynex (sin salir de
// la página). Cuando Wompi termina, se lleva al paciente a
// /Paciente/PagoResultado?id=<transacción>, que confirma el pago con el
// backend (el backend le pregunta a Wompi; no se confía en el navegador).
// Si el widget no carga, se usa la página de pago de Wompi de siempre.
// =====================================================================

export interface WidgetWompi {
  publicKey: string;
  currency: string;
  amountInCents: number;
  reference: string;
  signature: string;
  redirectUrl: string | null;
  email?: string;
  nombre?: string;
}

declare global {
  interface Window {
    WidgetCheckout?: new (opciones: Record<string, unknown>) => { open: (cb: (r: any) => void) => void };
  }
}

let cargando: Promise<boolean> | null = null;

// Carga una sola vez el script del widget de Wompi
function cargarWidget(): Promise<boolean> {
  if (window.WidgetCheckout) return Promise.resolve(true);
  cargando ??= new Promise<boolean>((resolver) => {
    const s = document.createElement("script");
    s.src = "https://checkout.wompi.co/widget.js";
    s.async = true;
    s.onload = () => resolver(Boolean(window.WidgetCheckout));
    s.onerror = () => {
      cargando = null;
      resolver(false);
    };
    document.head.append(s);
  });
  return cargando;
}

// Abre la ventana de pago. Devuelve false si no se pudo abrir.
export async function abrirPagoWompi(w: WidgetWompi): Promise<boolean> {
  if (!(await cargarWidget()) || !window.WidgetCheckout) return false;
  try {
    const opciones: Record<string, unknown> = {
      currency: w.currency,
      amountInCents: w.amountInCents,
      reference: w.reference,
      publicKey: w.publicKey,
      signature: { integrity: w.signature },
    };
    if (w.redirectUrl) opciones.redirectUrl = w.redirectUrl;
    if (w.email || w.nombre) {
      opciones.customerData = {
        ...(w.email ? { email: w.email } : {}),
        ...(w.nombre ? { fullName: w.nombre } : {}),
      };
    }
    const checkout = new window.WidgetCheckout(opciones);
    checkout.open((resultado) => {
      const id = resultado?.transaction?.id;
      if (id) window.location.href = `/Paciente/PagoResultado?id=${encodeURIComponent(String(id))}`;
    });
    return true;
  } catch (e) {
    console.error("No se pudo abrir el widget de Wompi:", e);
    return false;
  }
}

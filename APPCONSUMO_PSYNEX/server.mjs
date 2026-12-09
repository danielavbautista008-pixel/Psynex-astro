// =====================================================================
// cambio: ARCHIVO NUEVO — servidor del frontend para PRODUCCIÓN (Render).
// Hace lo mismo que el modo túnel, pero ya construido (npm run build):
//   - /api/... (y las rutas antiguas del backend) -> se reenvían al backend,
//     incluido el WebSocket del chat y de la videollamada.
//   - los archivos estáticos (imágenes, CSS, JS) -> dist/client
//   - todo lo demás -> las páginas de Astro
// Así el navegador solo habla con UNA dirección y la cookie de sesión funciona.
//
// Uso:  npm run build  y luego  npm start
// Variables: API_SERVIDOR (dirección del backend), PORT (la pone Render)
// =====================================================================
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { handler as ssrHandler } from "./dist/server/entry.mjs";

const API = process.env.API_SERVIDOR ?? "http://localhost:8001";
const PUERTO = Number(process.env.PORT ?? 4321);

// Las mismas rutas que reenvía el modo túnel (astro.config.mjs)
const RUTAS_DEL_BACKEND = [
  "/api",
  "/cuestionarios", "/categorias", "/estadisticas", "/usuarios", "/resumen",
  "/postulaciones", "/perfilempresa", "/ofertaslaborales", "/notificaciones",
];

const alBackend = createProxyMiddleware({
  target: API,
  changeOrigin: true, // el backend ve su propia dirección como destino
  ws: true,           // también el WebSocket (/api/chat/ws)
  pathFilter: (ruta) => RUTAS_DEL_BACKEND.some((r) => ruta === r || ruta.startsWith(r + "/") || ruta.startsWith(r + "?")),
});

const app = express();
app.disable("x-powered-by");
app.use(alBackend);
app.use(express.static("dist/client/"));
app.use(ssrHandler);

const servidor = app.listen(PUERTO, "0.0.0.0", () => {
  console.log(`Psynex frontend en el puerto ${PUERTO}, backend: ${API}`);
});
servidor.on("upgrade", alBackend.upgrade);

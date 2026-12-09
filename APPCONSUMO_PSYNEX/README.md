# Psynex — Frontend

Interfaz de la plataforma Psynex hecha con **Astro** (patrón BFF) sobre Node.js.
Proyecto SENA ADSO — Erika Daniela Bautista Vargas y Yudy Cristina Cogaria Perez.

## Requisitos
- Node.js 22.12 o superior
- El backend (`SERVER_PSYNEX`) corriendo en http://localhost:8001

## Cómo correrlo
```
npm install
npm run dev          # http://localhost:4321
npm run build        # revisa que todo compile
```

Para probar desde el celular:
```
npm run dev:tunel    # Astro reenvía /api al backend
npm run tunel        # enlace https de Cloudflare (ver http://127.0.0.1:20241/quicktunnel)
```

## Estructura
| Carpeta | Para qué |
| --- | --- |
| `src/pages/` | Una página por archivo (la ruta sale del nombre) |
| `src/components/` | Las vistas por rol: `Paciente`, `Psicologos`, `empresa`, `Administrador`, y piezas comunes |
| `src/layouts/BaseLayout.astro` | Plantilla común: estilos, tema de color, modo oscuro |
| `src/middleware.ts` | Protege las carpetas de cada rol |
| `src/lib/` | `api.ts` (llamar a la API), `mapa.ts` (mapas y rutas), `wompi.ts` (pagos) |
| `src/styles/colores-globales.css` | Los 20 temas de color |

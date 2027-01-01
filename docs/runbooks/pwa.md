# App instalable (PWA)

- El manifiesto vive en `src/app/manifest.ts`. Nombre, colores, íconos, atajos y capturas.
- Íconos provisionales hechos con el logo completo (`public/icons/`, `src/app/icon.png`, `src/app/apple-icon.png`). Cuando la clienta entregue un logo cuadrado, reemplazar esos cinco archivos más `icon-96.png` (mismos nombres y tamaños: 96, 192, 512, 512 para máscaras con el logo en el 62 % central, 180 para iPhone).
- No hay service worker ni modo sin conexión a propósito: con pedidos y pagos, una pantalla vieja puede confundir. Decidir de nuevo en el endurecimiento.
- Capturas de la ventana de instalación (`public/screenshots/`): se generan con `npm run build && npm run start` y, en otra terminal, `npm run screenshots`. Tomarlas con piezas reales en el catálogo y repetirlas si cambia mucho el diseño. Deben conservar tamaños 1280x720 (ancha) y 780x1688 (vertical).
- La instalación exige https (Vercel lo da) o localhost.

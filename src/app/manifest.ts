import type { MetadataRoute } from "next";
import { STORE } from "@/config/store";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: STORE.name,
    short_name: "Isabel",
    description:
      "Ropa y calzado, nuevo y de segunda mano, y artículos para el hogar. Sabaneta del Caño, Nagua.",
    lang: "es-DO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#6b2a9e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/screenshots/home-wide.jpg",
        sizes: "1280x720",
        type: "image/jpeg",
        form_factor: "wide",
        label: "Página de inicio de Isabel Clothes",
      },
      {
        src: "/screenshots/catalogo-wide.jpg",
        sizes: "1280x720",
        type: "image/jpeg",
        form_factor: "wide",
        label: "Catálogo de piezas",
      },
      {
        src: "/screenshots/home-narrow.jpg",
        sizes: "780x1688",
        type: "image/jpeg",
        form_factor: "narrow",
        label: "Página de inicio de Isabel Clothes",
      },
      {
        src: "/screenshots/catalogo-narrow.jpg",
        sizes: "780x1688",
        type: "image/jpeg",
        form_factor: "narrow",
        label: "Catálogo de piezas",
      },
    ],
    shortcuts: [
      {
        name: "Catálogo",
        url: "/tienda",
        icons: [{ src: "/icons/icon-96.png", sizes: "96x96", type: "image/png" }],
      },
      {
        name: "Mis pedidos",
        url: "/cuenta/pedidos",
        icons: [{ src: "/icons/icon-96.png", sizes: "96x96", type: "image/png" }],
      },
    ],
  };
}

import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/tienda"],
      disallow: [
        "/admin",
        "/cuenta",
        "/carrito",
        "/pedido",
        "/auth",
        "/ingresar",
        "/registro",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}

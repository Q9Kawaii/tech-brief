import type { MetadataRoute } from "next";
import { BASE } from "@/lib/config";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tech Brief", short_name: "Tech Brief", description: "AI and technology news, ranked daily.",
    id: BASE, start_url: BASE, scope: BASE, display: "standalone", background_color: "#ffffff", theme_color: "#14161a",
    icons: [
      { src: `${BASE}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${BASE}/icon-maskable.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

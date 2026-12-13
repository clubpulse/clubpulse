import type { MetadataRoute } from "next";

// Web app manifest for installing SHIFTUP as a PWA. Icons come from the brand kit in /public/brand.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SHIFTUP",
    short_name: "SHIFTUP",
    description: "From Grassroots to Greatness.",
    start_url: "/",
    display: "standalone",
    background_color: "#0A1024",
    theme_color: "#0A1024",
    icons: [
      { src: "/brand/favicon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/favicon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/app-icon-1024.png", sizes: "1024x1024", type: "image/png", purpose: "any" },
      { src: "/brand/app-icon-1024.png", sizes: "1024x1024", type: "image/png", purpose: "maskable" },
    ],
  };
}

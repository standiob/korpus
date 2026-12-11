import type { NextConfig } from "next";

/** Host publicznego CMS (media /uploads) — np. https://cms.korpus.com.pl */
const mediaHost = (() => {
  try {
    return new URL(process.env.STRAPI_MEDIA_URL || "https://cms.korpus.com.pl").hostname;
  } catch {
    return "cms.korpus.com.pl";
  }
})();

const nextConfig: NextConfig = {
  images: {
    // Dev: Strapi na localhost — Next 16 blokuje prywatne IP przy optymalizacji obrazów
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "1337", pathname: "/uploads/**" },
      { protocol: "http", hostname: "127.0.0.1", port: "1337", pathname: "/uploads/**" },
      { protocol: "https", hostname: mediaHost, pathname: "/uploads/**" },
    ],
  },
};

export default nextConfig;

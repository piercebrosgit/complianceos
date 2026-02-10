import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow Supabase and other external image sources
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.supabase.in",
      },
    ],
  },

  // Expose server-only env vars to the server runtime
  serverExternalPackages: ["@supabase/ssr"],

  // Disable x-powered-by header for security
  poweredByHeader: false,
};

export default nextConfig;

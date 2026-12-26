import { withEve } from "eve/next";

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  outputFileTracingIncludes: {
    "/**": ["./drizzle/**/*"],
  },
};

export default withEve(nextConfig);

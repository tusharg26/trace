/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't fail the production build on lint warnings — keeps cloud deploys
  // robust even if the ESLint config file isn't uploaded.
  eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.openfoodfacts.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;

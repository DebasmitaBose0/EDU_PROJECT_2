/** @type {import('next').NextConfig} */
const nextConfig = {
  // @saas/shared is pre-compiled to dist/index.js by `npm run build:shared`.
  // Keeping it out of transpilePackages avoids webpack HMR factory collisions in Next.js dev mode.
  reactStrictMode: true,
};

export default nextConfig;

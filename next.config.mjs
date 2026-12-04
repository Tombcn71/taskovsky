/** @type {import('next').NextConfig} */
const nextConfig = {
  // aparte bouwmap voor een tweede (demo)server, zodat die de normale server niet stoort
  distDir: process.env.NEXT_DIST_DIR || '.next',
};
export default nextConfig;

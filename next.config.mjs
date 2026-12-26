/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pages are prerendered at build time, so anything that depends on "now" must render the
  // same text on the server and on the first client render. BUILD_YEAR is inlined into both
  // bundles, so the footer's year hydrates cleanly and then updates in the browser.
  env: { BUILD_YEAR: String(new Date().getFullYear()) },
};

export default nextConfig;

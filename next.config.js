/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // the brain dump is read from these files at request time (app/api/mind/tree), not at build time
  outputFileTracingIncludes: { "/api/mind/tree": ["./app/content/mind/notes/**/*"] },
};
module.exports = nextConfig;

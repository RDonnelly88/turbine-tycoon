/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // TypeScript 7 (the native compiler) doesn't expose the legacy compiler API
    // Next's bundled type-checker expects, so route Next through the TS CLI.
    useTypeScriptCli: true,
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // Kept out of search results: people come by the link
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};
export default nextConfig;

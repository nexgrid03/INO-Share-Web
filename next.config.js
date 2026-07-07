/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The frontend never talks to Supabase directly from the browser — all backend
  // access is proxied through /app/api/* route handlers (BFF pattern). That keeps
  // the Supabase URL, anon key, signed URLs, and bucket paths server-side only.
  async headers() {
    return [
      {
        // Never allow share pages / API responses to be cached by shared caches:
        // share status (active/expired/revoked) is time-sensitive.
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;

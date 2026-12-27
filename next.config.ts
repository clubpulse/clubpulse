import type { NextConfig } from "next";

// Report-only. /analyse injects the onnxruntime-web wasm loader as a classic script
// from cdn.jsdelivr.net, then fetches that host's .wasm. The pose models come from
// this site (/api/models). 'wasm-unsafe-eval' allows compiling the wasm without
// allowing eval() or new Function(), so 'unsafe-eval' is gone in every environment.
// 'unsafe-inline' stays for scripts: Next's own bootstrap scripts are inline, and a
// per-request nonce would make every page render dynamically. Turnstile (captcha) is
// served from challenges.cloudflare.com and renders in an iframe.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://api.anthropic.com https://cdn.jsdelivr.net",
  "frame-src https://challenges.cloudflare.com https://www.the-xi.app https://the-xi.app",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

// Camera is needed only where the browser records video for analysis. Microphone, location and the
// payment request API are not used anywhere (checkout is a redirect to Stripe), so they are off.
const permissions = (camera: '()' | '(self)') =>
  `camera=${camera}, microphone=(), geolocation=(), payment=()`;

const securityHeaders = (camera: '()' | '(self)') => [
  { key: 'Content-Security-Policy-Report-Only', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: permissions(camera) },
];

const nextConfig: NextConfig = {
  // Never ship browser source maps: they would publish the readable source of every client bundle.
  // scripts/check-build-output.ts fails the build check if any .map file appears in .next/static.
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders('()') },
      // Later rules win for the same header, so /analyse gets the camera and nothing else changes
      { source: '/analyse', headers: [{ key: 'Permissions-Policy', value: permissions('(self)') }] },
      { source: '/analyse/:path*', headers: [{ key: 'Permissions-Policy', value: permissions('(self)') }] },
    ];
  },
  async redirects() {
    return [
      { source: "/login", destination: "/auth/sign-in", permanent: true },
      { source: "/signin", destination: "/auth/sign-in", permanent: true },
      { source: "/features/players", destination: "/for-players", permanent: true },
      { source: "/features/availability", destination: "/for-clubs", permanent: true },
      { source: "/features/scorecard", destination: "/for-clubs", permanent: true },
      { source: "/features/finance", destination: "/for-clubs", permanent: true },
      { source: "/features/clubs", destination: "/for-clubs", permanent: true },
      { source: "/features", destination: "/", permanent: true },
      { source: "/signup", destination: "/auth/sign-up", permanent: true },
      { source: "/sign-in", destination: "/auth/sign-in", permanent: true },
      { source: "/sign-up", destination: "/auth/sign-up", permanent: true },
      // v6 site map: old marketing routes land on their new pages.
      { source: "/players/analysis", destination: "/pillars/analysis", permanent: true },
      { source: "/players/academy", destination: "/pillars/academy", permanent: true },
      { source: "/players/wellness", destination: "/pillars/wellness", permanent: true },
      { source: "/players/community", destination: "/pillars/community", permanent: true },
      { source: "/for-players", destination: "/roles/players", permanent: true },
      { source: "/for-clubs", destination: "/pricing?tab=clubs", permanent: true },
      { source: "/features/scores", destination: "/scores", permanent: true },
      { source: "/features/ai-coach", destination: "/pillars/analysis", permanent: true },
      // Wellness is six sections now. The old standalone pages land on the nearest one.
      { source: "/wellbeing", destination: "/wellness", permanent: false },
      { source: "/match-mood", destination: "/wellness", permanent: false },
      { source: "/injury-intel", destination: "/wellness/recovery", permanent: false },
    ];
  },
};

export default nextConfig;

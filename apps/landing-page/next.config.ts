import type { NextConfig } from "next";

import { SIGN_IN_URL } from "./src/lib/links";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    // The old waitlist link, still in bios and posts: now straight to sign-up. Query strings (UTMs) carry over.
    return [{ source: "/waitlist", destination: SIGN_IN_URL, permanent: false }];
  },
  async rewrites() {
    // A post's Markdown mirror. `/blog/<slug>.md` would match `blog/[slug]` with "<slug>.md" as the slug and 404.
    return [{ source: "/blog/:slug.md", destination: "/blog/:slug/md" }];
  },
};

export default nextConfig;

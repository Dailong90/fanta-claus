import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  distDir: process.env.FC_NEXT_DIST_DIR || '.next',
  turbopack: { root: process.env.FC_NEXT_WORKSPACE_ROOT || process.cwd() },
  logging: { incomingRequests: { ignore: [/^\/auth\/(confirm|callback)/, /^\/(?:api\/invitations|invito)\//] } },
};

export default nextConfig;

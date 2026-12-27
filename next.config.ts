import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;

import type { NextConfig } from "next";
import { BASE } from "./src/lib/config";

const config: NextConfig = {
  output: "export",
  basePath: BASE,
  turbopack: { root: __dirname },
};

export default config;

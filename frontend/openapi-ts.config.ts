import { defineConfig, type UserConfig } from "@hey-api/openapi-ts";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const frontendRoot = dirname(fileURLToPath(import.meta.url));

export function getOpenApiConfig(
  mode = process.env.NODE_ENV ?? "development",
): UserConfig {
  const env = loadEnv(mode, frontendRoot, "VITE_");
  const apiUrl = env.VITE_API_URL ?? "http://localhost:8000";

  return {
    input: `${apiUrl}/openapi.json`,
    output: "src/__generated__",
    plugins: ["@hey-api/client-fetch", "@hey-api/sdk"],
  };
}

export default defineConfig(getOpenApiConfig());

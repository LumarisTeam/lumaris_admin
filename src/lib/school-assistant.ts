import type { SchoolAssistant } from "../types/school";

export type AssistantMode = "none" | "disabled" | "enabled";

export function assistantMode(config?: SchoolAssistant | null): AssistantMode {
  if (!config) return "none";
  return config.enabled ? "enabled" : "disabled";
}

export function validAssistantEndpoint(endpoint: string): boolean {
  if (!/^https:\/\/[^/?#]+/i.test(endpoint) || /[?#\s\\]/.test(endpoint)) return false;
  const authority = endpoint.slice(8).split("/")[0];
  if (authority.includes("@") || authority.endsWith(":")) return false;
  try {
    const url = new URL(endpoint);
    return !!url.hostname && url.port !== "0";
  } catch {
    return false;
  }
}

// Luminous 部分更新时省略字段保留原值，只有显式传 null 才删除配置。
export function assistantPatch(
  mode: AssistantMode,
  endpoint: string,
  previous?: SchoolAssistant | null,
): SchoolAssistant | null | undefined {
  if (mode === "none") return previous ? null : undefined;
  const enabled = mode === "enabled";
  const address = endpoint.trim();
  if (previous?.enabled === enabled && previous.endpoint === address) return undefined;
  return { enabled, endpoint: address, protocol_version: 1 };
}

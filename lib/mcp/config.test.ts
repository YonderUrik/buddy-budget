import { describe, expect, it } from "vitest";
import { mcpResourceUrl } from "./config";

describe("mcpResourceUrl", () => {
  it("is off unless asked for, and needs https outside this computer", () => {
    expect(mcpResourceUrl({ APP_URL: "https://app.example.com" })).toBeNull();
    expect(mcpResourceUrl({ APP_URL: "https://app.example.com", MCP_ENABLED: "true" })).toBe("https://app.example.com/api/mcp");
    expect(mcpResourceUrl({ APP_URL: "http://192.168.1.5:3000", MCP_ENABLED: "true" })).toBeNull();
    expect(mcpResourceUrl({ APP_URL: "http://localhost:3000", MCP_ENABLED: "true" })).toBe("http://localhost:3000/api/mcp");
    expect(mcpResourceUrl({ MCP_ENABLED: "true" })).toBeNull();
  });
});

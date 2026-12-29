import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import type { AuthUser } from "@/lib/db/schema/auth";
import { requestLogger } from "@/lib/observability";
import { accountTools } from "./accounts";
import { callRoute } from "./call";
import { categoryTools } from "./categories";
import type { AppTool, ToolContext, ToolResult } from "./define";
import { investmentTools } from "./investments";
import { planningTools } from "./planning";
import { settingsTools } from "./settings";
import { transactionTools } from "./transactions";

/** Every tool that goes through the app's routes. */
export const APP_TOOLS: AppTool[] = [...transactionTools, ...categoryTools, ...accountTools, ...planningTools, ...investmentTools, ...settingsTools];

async function runTool(tool: AppTool, args: unknown, context: ToolContext) {
  let result: ToolResult;
  try {
    result = await tool.run(args as never, context);
  } catch (error) {
    requestLogger().error("mcp.tool.failed", { reason: tool.name, error });
    result = { ok: false, status: 500, error: "BuddyBudget could not complete this operation." };
  }
  if (result.ok) {
    requestLogger().info("mcp.tool.completed", { reason: tool.name, kind: tool.access });
    return { content: [{ type: "text" as const, text: JSON.stringify(result.data) }] };
  }
  requestLogger().warn("mcp.tool.rejected", { reason: tool.name, kind: tool.access, status: result.status });
  return { content: [{ type: "text" as const, text: result.error }], isError: true };
}

/** Adds the app's tools to a server. Without `canWrite` the ones that change data do not exist for the application. */
export function registerAppTools(server: McpServer, user: AuthUser, canWrite: boolean): void {
  const context: ToolContext = { user, call: (request) => callRoute(user, request) };
  for (const tool of APP_TOOLS) {
    if (tool.access === "write" && !canWrite) continue;
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        annotations: { readOnlyHint: tool.access === "read", destructiveHint: tool.destructive, openWorldHint: false },
      },
      (args: unknown) => runTool(tool, args, context),
    );
  }
}

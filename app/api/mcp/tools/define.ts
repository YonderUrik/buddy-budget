import type { NextRequest } from "next/server";
import type { z } from "zod";
import type { AuthUser } from "@/lib/db/schema/auth";

/** One of the app's route handlers, as exported by its `route.ts`. */
// Each route types its own params; the tool that calls it supplies them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RouteHandler = (request: NextRequest, context: any) => Promise<Response>;

/** A call to one of the app's own routes. */
export interface RouteCall {
  handler: RouteHandler;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Real path of the route: the country rules are read from it. */
  path: string;
  params?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

/** Outcome of a tool: data for the application, or an error it can read. */
export type ToolResult = { ok: true; data: unknown } | { ok: false; status: number; error: string };

export interface ToolContext {
  user: AuthUser;
  /** Runs a route of the app as this user, with its checks, validation, logs and metrics. */
  call: (request: RouteCall) => Promise<ToolResult>;
}

/** A tool that uses the app's routes. */
export interface AppTool {
  name: string;
  title: string;
  description: string;
  input: z.ZodObject;
  access: "read" | "write";
  /** Deletes data: the application asks the user before running it. */
  destructive: boolean;
  run: (args: never, context: ToolContext) => Promise<ToolResult>;
}

type Definition<S extends z.ZodObject> = Omit<AppTool, "input" | "run" | "access" | "destructive"> & {
  input: S;
  run: (args: z.output<S>, context: ToolContext) => Promise<ToolResult>;
};

/** Declares a tool that only reads. */
export const readTool = <S extends z.ZodObject>(tool: Definition<S>): AppTool => ({ ...tool, access: "read", destructive: false }) as AppTool;
/** Declares a tool that adds or changes data. */
export const writeTool = <S extends z.ZodObject>(tool: Definition<S>): AppTool => ({ ...tool, access: "write", destructive: false }) as AppTool;
/** Declares a tool that deletes data. */
export const deleteTool = <S extends z.ZodObject>(tool: Definition<S>): AppTool => ({ ...tool, access: "write", destructive: true }) as AppTool;

/** Reshapes the data of a successful result. */
export function mapResult<T>(result: ToolResult, shape: (data: T) => unknown): ToolResult {
  return result.ok ? { ok: true, data: shape(result.data as T) } : result;
}

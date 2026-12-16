import { ghTool } from './gh.js';
import type { Tool } from './types.js';

export const tools: Tool[] = [ghTool];

export function getTool(name: string): Tool | undefined {
  return tools.find((t) => t.name === name);
}

export type { CommandSpec, ParamContext, ParamKind, ParamValue, Tool, ToolParam } from './types.js';
export { buildCommands, coerceValue, resolveValue } from './types.js';

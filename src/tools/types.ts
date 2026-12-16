export type ParamKind = 'boolean' | 'enum';

export type ParamValue = boolean | string;

export interface ParamContext {
  repo: string;
  app: string;
}

export interface CommandSpec {
  args: string[];
  input?: string;
}

export interface ToolParam {
  id: string;
  label: string;
  kind: ParamKind;
  def: ParamValue;
  options?: string[];
  tolerateFailure?: boolean;
  commands: (value: ParamValue, ctx: ParamContext) => CommandSpec[];
}

export interface Tool {
  name: string;
  bin: string;
  check: () => Promise<boolean>;
  params: ToolParam[];
}

export function coerceValue(param: ToolParam, raw: unknown): ParamValue {
  if (param.kind === 'boolean') {
    if (typeof raw === 'boolean') return raw;
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return Boolean(raw);
  }
  return String(raw);
}

// Précédence : flag CLI (--set) > config (jra.json / ~/.jra/config.json) > défaut.
export function resolveValue(param: ToolParam, cliValue: unknown, configValue: unknown): ParamValue {
  const raw = cliValue !== undefined ? cliValue : configValue !== undefined ? configValue : param.def;
  return coerceValue(param, raw);
}

// Paramètre booléen à false = étape sautée.
export function buildCommands(param: ToolParam, value: ParamValue, ctx: ParamContext): CommandSpec[] {
  if (param.kind === 'boolean' && value === false) return [];
  return param.commands(value, ctx);
}

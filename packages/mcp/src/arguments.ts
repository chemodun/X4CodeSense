/**
 * The arguments of a call, checked before the tool runs. Agents often write a call without the tool's schema
 * at hand and guess the names: the obvious guesses are taken for what they mean, and any other name is
 * refused with those the tool takes, never ignored, as an answer without it looks like the one asked for.
 */
import * as z from 'zod';

/** What another name of an argument stands for: the argument, or for a value the argument and its value. */
export type Alias = string | ((value: unknown) => [name: string, value: unknown]);

export interface ToolArguments {
  shape: z.ZodRawShape;
  /** Other names agents use, by name. */
  aliases?: Readonly<Record<string, Alias>>;
  /** What to do instead, for a call that cannot be taken. */
  hint?: string;
}

/** The arguments a tool takes, the required ones marked. */
function namesOf(shape: z.ZodRawShape): string {
  const names = Object.entries(shape).map(([name, type]) => (z.safeParse(type, undefined).success ? name : `${name} (required)`));
  return names.length === 0 ? 'no arguments' : names.join(', ');
}

/** The arguments given, under the tool's names and checked, or why they cannot be taken. */
export function readArguments(
  tool: string,
  { shape, aliases = {}, hint }: ToolArguments,
  given: Record<string, unknown>
): { args: Record<string, unknown> } | { problem: string } {
  if (Object.keys(shape).length === 0) {
    // Some clients cannot call a tool without an argument and invent one.
    return { args: {} };
  }
  const args: Record<string, unknown> = {};
  const others: [string, unknown][] = [];
  for (const [name, value] of Object.entries(given)) {
    if (Object.hasOwn(shape, name)) {
      args[name] = value;
    } else {
      others.push([name, value]);
    }
  }
  const unknown: string[] = [];
  for (const [name, value] of others) {
    const alias = Object.hasOwn(aliases, name) ? aliases[name] : undefined;
    const [meant, meantValue] = typeof alias === 'function' ? alias(value) : [alias, value];
    // Not over the argument itself: the call then says two things.
    if (meant === undefined || args[meant] !== undefined) {
      unknown.push(`'${name}'`);
    } else {
      args[meant] = meantValue;
    }
  }
  const problems = unknown.length > 0 ? [`unknown ${unknown.join(', ')}`] : [];
  for (const [name, type] of Object.entries(shape)) {
    // One value where several may be given.
    if (type instanceof z.ZodArray && typeof args[name] === 'string') {
      args[name] = [args[name]];
    }
  }
  const parsed = z.safeParse(z.object(shape), args);
  if (!parsed.success) {
    problems.push(...parsed.error.issues.map((issue) => `${issue.path.join('.') || 'arguments'}: ${issue.message}`));
  }
  if (problems.length > 0 || !parsed.success) {
    return { problem: `Arguments of ${tool}: ${problems.join('; ')}. It takes ${namesOf(shape)}.${hint ? ` ${hint}` : ''}` };
  }
  return { args: parsed.data };
}

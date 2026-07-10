export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export interface ToolDocument {
  label: string;
  value: JsonValue;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function extractParameters(value: JsonValue): { schema: JsonValue; path: string } {
  if (!isRecord(value)) {
    return { schema: value, path: "" };
  }
  if (value.type === "function") {
    const fn = value.function;
    if (isRecord(fn) && "parameters" in fn) {
      return { schema: fn.parameters as JsonValue, path: "function.parameters" };
    }
    return { schema: null, path: "function.parameters" };
  }
  if ("parameters" in value) {
    return { schema: value.parameters as JsonValue, path: "parameters" };
  }
  return { schema: value, path: "" };
}

export function parseJsonLines(text: string, label = "stdin"): ToolDocument[] {
  const trimmed = text.trim();
  if (trimmed === "") {
    return [];
  }
  try {
    return [{ label, value: JSON.parse(trimmed) as JsonValue }];
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }
  const documents: ToolDocument[] = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line === "") {
      continue;
    }
    try {
      documents.push({
        label: `${label}:${index + 1}`,
        value: JSON.parse(line) as JsonValue,
      });
    } catch {
      throw new Error(`${label}:${index + 1}: invalid JSON line`);
    }
  }
  return documents;
}

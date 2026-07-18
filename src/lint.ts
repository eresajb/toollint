import { extractParameters, isRecord } from "./schema.ts";
import type { JsonValue } from "./schema.ts";

export interface Diagnostic {
  path: string;
  code: string;
  message: string;
}

function joinPath(base: string, key: string): string {
  return base ? `${base}.${key}` : key;
}

function add(diagnostics: Diagnostic[], path: string, code: string, message: string): void {
  diagnostics.push({ path: path || "schema", code, message });
}

function lintObjectSchema(
  schema: Record<string, unknown>,
  basePath: string,
  diagnostics: Diagnostic[],
): void {
  const type = schema.type;
  if (type !== undefined && type !== "object") {
    add(diagnostics, basePath, "type-not-object", "object schema should declare type object");
  }
  const properties = schema.properties;
  if (properties === undefined) {
    if (Array.isArray(schema.required) && schema.required.length > 0) {
      add(diagnostics, joinPath(basePath, "required"), "missing-properties", "required fields need a properties object");
    }
    return;
  }
  if (!isRecord(properties)) {
    add(diagnostics, joinPath(basePath, "properties"), "invalid-properties", "properties must be an object");
    return;
  }
  const required = schema.required;
  if (required !== undefined && !Array.isArray(required)) {
    add(diagnostics, joinPath(basePath, "required"), "invalid-required", "required must be an array of names");
  }
  const seen = new Set<string>();
  if (Array.isArray(required)) {
    for (const item of required) {
      if (typeof item !== "string" || item.trim() === "") {
        add(diagnostics, joinPath(basePath, "required"), "invalid-required-name", "required names must be non-empty strings");
        continue;
      }
      if (seen.has(item)) {
        add(diagnostics, joinPath(basePath, "required"), "duplicate-required", `required name ${item} appears more than once`);
      }
      seen.add(item);
      if (!(item in properties)) {
        add(diagnostics, joinPath(joinPath(basePath, "required"), item), "missing-required", `required field ${item} is not declared in properties`);
      }
    }
  }
  for (const [name, child] of Object.entries(properties)) {
    const childPath = joinPath(joinPath(basePath, "properties"), name);
    if (!isRecord(child)) {
      add(diagnostics, childPath, "invalid-property", "property schema must be an object");
      continue;
    }
    lintValueSchema(child, childPath, diagnostics);
  }
}

function lintValueSchema(
  schema: Record<string, unknown>,
  basePath: string,
  diagnostics: Diagnostic[],
): void {
  if (schema.type === undefined && !("properties" in schema) && !("items" in schema)) {
    add(diagnostics, basePath, "missing-type", "property should declare a type");
  }
  if (schema.type === "object" || "properties" in schema || "required" in schema) {
    lintObjectSchema(schema, basePath, diagnostics);
  }
  if (schema.type === "array" && isRecord(schema.items)) {
    lintValueSchema(schema.items, joinPath(basePath, "items"), diagnostics);
  }
}

export function lintToolSchema(value: JsonValue): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (!isRecord(value)) {
    add(diagnostics, "schema", "root-not-object", "schema root must be a JSON object");
    return diagnostics;
  }
  const extracted = extractParameters(value);
  if (!isRecord(extracted.schema)) {
    add(diagnostics, extracted.path || "schema", "missing-parameters", "tool schema must contain a parameters object");
    return diagnostics;
  }
  lintObjectSchema(extracted.schema, extracted.path || "schema", diagnostics);
  return diagnostics;
}

#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { basename } from "node:path";

import { lintToolSchema } from "./lint.ts";
import type { Diagnostic } from "./lint.ts";
import { parseJsonLines } from "./schema.ts";

interface Options {
  files: string[];
  json: boolean;
}

interface Result {
  file: string;
  diagnostics: Diagnostic[];
}

function printHelp(): void {
  console.log("Usage: toollint [--json] <schema.json|schema.jsonl>...");
  console.log("Lint tool-calling JSON schemas for missing required fields.");
}

function parseArgs(argv: string[]): Options {
  const files: string[] = [];
  let json = false;
  for (const arg of argv) {
    if (arg === "--json") {
      json = true;
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      files.push(arg);
    }
  }
  if (files.length === 0) {
    throw new Error("pass at least one schema file");
  }
  return { files, json };
}

function main(argv: string[]): void {
  const options = parseArgs(argv);
  const results: Result[] = [];
  let total = 0;
  for (const file of options.files) {
    const text = readFileSync(file, "utf8");
    for (const document of parseJsonLines(text, basename(file))) {
      const diagnostics = lintToolSchema(document.value);
      total += diagnostics.length;
      results.push({ file: document.label, diagnostics });
      if (!options.json) {
        for (const item of diagnostics) {
          console.log(`${document.label}:${item.path}: ${item.code}: ${item.message}`);
        }
      }
    }
  }
  if (options.json) {
    console.log(JSON.stringify({ ok: total === 0, results }, null, 2));
  } else if (total === 0) {
    console.log("ok: no schema issues found");
  }
  process.exitCode = total === 0 ? 0 : 1;
}

try {
  main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof Error ? error.message : "unknown error";
  console.error(`toollint: ${message}`);
  process.exitCode = 2;
}

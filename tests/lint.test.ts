import assert from "node:assert/strict";
import test from "node:test";

import { lintToolSchema } from "../src/lint.ts";
import { parseJsonLines } from "../src/schema.ts";

const validTool = {
  type: "function",
  function: {
    name: "read_file",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string" },
        encoding: { type: "string" },
      },
      required: ["path"],
    },
  },
};

test("accepts a valid tool schema", () => {
  assert.deepEqual(lintToolSchema(validTool), []);
});

test("reports required names missing from properties", () => {
  const schema = {
    type: "object",
    properties: { path: { type: "string" } },
    required: ["path", "mode"],
  };
  const diagnostics = lintToolSchema(schema);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].code, "missing-required");
  assert.match(diagnostics[0].message, /mode/);
});

test("reports duplicate required names", () => {
  const schema = {
    type: "object",
    properties: { path: { type: "string" } },
    required: ["path", "path"],
  };
  const diagnostics = lintToolSchema(schema);
  assert.equal(diagnostics.some((item) => item.code === "duplicate-required"), true);
});

test("walks nested object properties", () => {
  const schema = {
    type: "object",
    properties: {
      options: {
        type: "object",
        properties: { depth: { type: "number" } },
        required: ["depth", "format"],
      },
    },
  };
  const diagnostics = lintToolSchema(schema);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].code, "missing-required");
  assert.match(diagnostics[0].path, /options/);
});

test("parses a JSONL stream and keeps line labels", () => {
  const text = '{"type":"object","properties":{}}\n\n{"type":"object","properties":{"id":{"type":"string"}}}\n';
  const documents = parseJsonLines(text, "tools.jsonl");
  assert.equal(documents.length, 2);
  assert.equal(documents[1].label, "tools.jsonl:3");
});

# toollint

`toollint` is a small TypeScript linter for tool-calling JSON schemas. It checks that names listed in `required` are actually declared in `properties`, then reports the path of each problem.

The tool reads both pretty-printed JSON files and JSONL streams. It uses only Node built-ins, so there is no install step beyond Node 22.

## Quick start

Run the CLI directly with Node 22:

```sh
node --experimental-strip-types src/cli.ts tools/*.json
```

Example schema:

```json
{
  "type": "function",
  "function": {
    "name": "read_file",
    "parameters": {
      "type": "object",
      "properties": { "path": { "type": "string" } },
      "required": ["path", "mode"]
    }
  }
}
```

Example output:

```text
tools/read_file.json:function.parameters.required.mode: missing-required: required field mode is not declared in properties
```

Exit code `1` means at least one issue was found. Exit code `2` means the CLI could not read or parse a file.

## What it checks

- Required names that are missing from `properties`.
- Duplicate names in `required`.
- Empty or non-string entries in `required`.
- Object properties that declare `required` without a `properties` object.
- Nested object and array item schemas.
- Properties with no `type` and no nested schema.

The linter accepts a direct JSON Schema object or an OpenAI-style tool wrapper with `function.parameters`. That keeps the same command useful for hand-written fixtures and exported tool definitions.

## JSONL streams

A `.jsonl` file can hold one schema per line:

```sh
node --experimental-strip-types src/cli.ts tools/batch.jsonl
```

Blank lines are skipped. Each diagnostic label includes the line number, for example `batch.jsonl:4:function.parameters.required.mode`.

## Output modes

Text output is the default and is easy to read in a terminal. Add `--json` when another script needs structured results:

```sh
node --experimental-strip-types src/cli.ts --json tools/*.json
```

The JSON mode prints one object with `ok` and a `results` array. Each result keeps the file label and its diagnostics.

## Development

```sh
git clone https://github.com/eresajb/toollint.git
cd toollint
npm test
npm run lint
```

`npm test` runs the `node:test` suite. `npm run lint` checks the TypeScript files with `node --check` under the strip-types flag.

## Limits

This is a focused schema linter, not a full JSON Schema validator. It does not resolve `$ref`, check formats, or validate data instances. The goal is to catch missing required fields before a tool call fails at runtime.

## License

MIT. See `LICENSE`.

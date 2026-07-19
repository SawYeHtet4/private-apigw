"use strict";

// Lightweight "typecheck": parse openapi.yaml and assert basic structural
// invariants so a malformed spec fails fast in CI before reimport.
const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");

const specPath = path.join(__dirname, "..", "openapi.yaml");
const doc = yaml.load(fs.readFileSync(specPath, "utf8"));

if (!doc || typeof doc !== "object") {
  throw new Error("openapi.yaml did not parse to an object");
}
if (!doc.openapi) {
  throw new Error("openapi.yaml missing `openapi` version field");
}
if (!doc.paths || typeof doc.paths !== "object") {
  throw new Error("openapi.yaml missing `paths`");
}

console.log("openapi.yaml is structurally valid");

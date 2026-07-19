"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");

const specPath = path.join(__dirname, "..", "openapi.yaml");
const doc = yaml.load(fs.readFileSync(specPath, "utf8"));

// The 8 scheduler routes that must be opened (IAM auth removed) per issue #2.
const OPEN_SCHEDULER_ROUTES = [
  "/v1/schedulers/orders/activate-collected-orders",
  "/v1/schedulers/orders/cancel-expired-make-down-payment-orders",
  "/v1/schedulers/orders/cancel-expired-to-update-orders",
  "/v1/schedulers/orders/expire-draft-orders",
  "/v1/schedulers/orders/send-draft-reminders",
  "/v1/schedulers/orders/send-to-update-reminders",
  "/v1/schedulers/orders/send-down-payment-reminders",
  "/v1/schedulers/guarantors/verification-checker",
];

const HTTP_METHODS = ["get", "put", "post", "delete", "patch", "options", "head", "trace"];

function operations(document) {
  const ops = [];
  for (const [route, item] of Object.entries(document.paths || {})) {
    for (const method of HTTP_METHODS) {
      if (item && item[method]) {
        ops.push({ route, method, op: item[method] });
      }
    }
  }
  return ops;
}

test("document-level security still requires IAMAuth", () => {
  assert.deepEqual(doc.security, [{ IAMAuth: [] }]);
});

test("each of the 8 scheduler routes overrides security to open (security: [])", () => {
  for (const route of OPEN_SCHEDULER_ROUTES) {
    const item = doc.paths[route];
    assert.ok(item, `route ${route} is missing from the spec`);
    assert.ok(item.post, `route ${route} is missing its POST operation`);
    assert.deepEqual(
      item.post.security,
      [],
      `route ${route} POST should declare an empty security override`
    );
  }
});

test("no other operation overrides the document-level security", () => {
  const openSet = new Set(OPEN_SCHEDULER_ROUTES);
  for (const { route, method, op } of operations(doc)) {
    if (openSet.has(route) && method === "post") continue;
    assert.equal(
      Object.prototype.hasOwnProperty.call(op, "security"),
      false,
      `${method.toUpperCase()} ${route} should not override security (inherits IAMAuth)`
    );
  }
});

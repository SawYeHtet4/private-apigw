'use strict';

// Validates issue #2: the 8 scheduler routes are open (security: [])
// while every other route inherits the global IAMAuth requirement.

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const OPEN_SCHEDULER_ROUTES = [
  '/v1/schedulers/orders/activate-collected-orders',
  '/v1/schedulers/orders/cancel-expired-make-down-payment-orders',
  '/v1/schedulers/orders/cancel-expired-to-update-orders',
  '/v1/schedulers/orders/expire-draft-orders',
  '/v1/schedulers/orders/send-draft-reminders',
  '/v1/schedulers/orders/send-to-update-reminders',
  '/v1/schedulers/orders/send-down-payment-reminders',
  '/v1/schedulers/guarantors/verification-checker',
];

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace'];

const spec = yaml.load(
  fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8')
);

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

// Document-level security still requires IAMAuth globally.
check('document-level security requires IAMAuth', () => {
  assert.deepStrictEqual(spec.security, [{ IAMAuth: [] }]);
});

// Each of the 8 scheduler routes overrides security to [] (open).
for (const route of OPEN_SCHEDULER_ROUTES) {
  check(`${route} is open (security: [])`, () => {
    const pathItem = spec.paths[route];
    assert.ok(pathItem, `missing path item: ${route}`);
    const op = pathItem.post;
    assert.ok(op, `missing POST operation: ${route}`);
    assert.deepStrictEqual(op.security, [], `${route} should have security: []`);
  });
}

// No other operation carries a route-level security override; all others
// inherit the global IAMAuth requirement.
check('exactly the 8 scheduler routes are open; all others inherit IAMAuth', () => {
  const openOps = [];
  for (const [route, pathItem] of Object.entries(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (op && Object.prototype.hasOwnProperty.call(op, 'security')) {
        assert.deepStrictEqual(
          op.security,
          [],
          `${method.toUpperCase()} ${route} has an unexpected security override`
        );
        openOps.push(route);
      }
    }
  }
  assert.deepStrictEqual(
    openOps.sort(),
    [...OPEN_SCHEDULER_ROUTES].sort(),
    'only the 8 scheduler routes should override security'
  );
});

console.log(`\n${passed} checks passed.`);

# better-private-apigateway

Private API Gateway definitions for Better service-to-service user routes.

This repository now uses a single-file API Gateway import flow:

- `openapi.yaml` is the source of truth for private routes.
- CI replaces placeholders and runs:
  - `aws apigatewayv2 reimport-api --api-id $APIGW_APP_ID --fail-on-warnings --body file://openapi.yaml`

Note:

- IAM auth is enabled globally via `security` using the `awsSigv4` scheme (`IAMAuth`).
- To keep specific routes open, override route-level `security` accordingly.

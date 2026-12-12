# cloudwatch-logs-retentionIndays-auto-configure

English | [日本語](README.ja.md)

## Overview

A CDK application that automatically sets a default retention period on newly created CloudWatch Logs log groups that have no retention policy.

## Architecture

- EventBridge rule: detects successful `CreateLogGroup` API calls delivered via CloudTrail
- Lambda function: sets the retention period if the created log group has none
- The Lambda function's own log group is created with the same retention period

See the [Lambda README](src/lambda/cloudwatch-logs-retentionIndays-auto-configure/python/README.md) for details.

## Parameters

Set in `bin/cloudwatch-logs-retentionIndays-auto-configure.ts`.

| Parameter | Required | Description |
| --- | --- | --- |
| `functionName` | Yes | Lambda source directory name. Function name is `<project>-<env>-<functionName>` (max 64 characters) |
| `retentionInDays` | | Retention period (`logs.RetentionDays`). Default `ONE_MONTH` (30 days). `INFINITE` is not allowed |
| `enableRule` | | Whether to enable the EventBridge rule. Default `true`. If `false`, the rule is created as DISABLED. Can also be set with `-c enableRule=false` |

## Prerequisites

- Node.js (>= 18.x)
- AWS CDK CLI (>= 2.x)
- AWS CLI (configured)
- A CloudTrail trail with logging enabled

## Deploy

```sh
npm run cdk:deploy:all --env=dev --project=hogehoge -w workspaces\cloudwatch-logs-retentionIndays-auto-configure
```

## Caution

- Existing log groups without a retention policy are not handled.
- The EventBridge rule only receives events in the region where it is deployed. Deploy to each region you want to cover.

## License

This project is licensed under the Apache License 2.0. See the [LICENSE](../../LICENSE) file for details.

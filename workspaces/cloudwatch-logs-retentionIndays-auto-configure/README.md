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

### Target regions (context `regions`)

| How | Example |
| --- | --- |
| Command line | `-c regions=ap-northeast-1,us-east-1` |
| `cdk.json` context | `"regions": ["ap-northeast-1", "us-east-1"]` |
| Not specified | Deploys only to the profile's region (stack name `CloudwatchLogsRetentionInDaysAutoConfigureStack`) |

When multiple regions are specified, a stack `CloudwatchLogsRetentionInDaysAutoConfigureStack-<region>` is created per region, and `cdk deploy --all` deploys them one by one.

## Prerequisites

- Node.js (>= 18.x)
- AWS CDK CLI (>= 2.x)
- AWS CLI (configured)
- A CloudTrail trail with logging enabled (recording events in every target region when deploying to multiple regions)
- `cdk bootstrap` has been run in every target region

## Deploy

```sh
npm run cdk:deploy:all --env=dev --project=hogehoge -w workspaces\cloudwatch-logs-retentionIndays-auto-configure
```

## Caution

- Existing log groups without a retention policy are not handled.
- The EventBridge rule only receives events in the region where it is deployed. Use the `regions` context to cover multiple regions.
- If a stack was deployed without `regions` and you then deploy with `regions` including the same region, the deployment fails because the Lambda function name and log group name collide. Delete the existing stack first when switching.

## License

This project is licensed under the Apache License 2.0. See the [LICENSE](../../LICENSE) file for details.

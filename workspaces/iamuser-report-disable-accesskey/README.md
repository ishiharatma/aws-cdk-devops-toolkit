# iamuser-report-disable-accesskey

English | [日本語](README.ja.md)

## Overview

A CDK application that periodically audits IAM users and reports users who have not logged in for a long time, users without MFA, and unused access keys. It also deactivates access keys that have not been used for a long time and adds long-inactive users to an invalid group.

## Architecture

- Lambda function: checks IAM users and sends the result via SNS
- EventBridge: schedule that invokes the Lambda function (default: 9:00 JST on the 1st of every month)

See the [Lambda README](src/lambda/iamuser-report-disable-accesskey/python/README.md) for details of the detection logic.

## Parameters

Set in `bin/iamuser-report-disable-accesskey.ts`.

| Parameter | Required | Description |
| --- | --- | --- |
| `functionName` | Yes | Lambda source directory name. Function name is `<project>-<env>-<functionName>` |
| `days` | | Threshold in days for long-inactive users. Default `60` |
| `invalidGroupName` | | Invalid group name. If omitted, users are not added to any group |
| `excludeUserTagName` | | Tag key marking users to be excluded |
| `snsTopicArn` | | SNS topic ARN for notifications. If omitted, no notification is sent |
| `scheduleExpression` | | EventBridge schedule expression (UTC). Default `cron(0 0 1 * ? *)` |
| `enableSchedule` | | Whether to enable the scheduled invocation. Default `true`. If `false`, the rule is created as DISABLED. Can also be set with `-c enableSchedule=false` |

## Prerequisites

- Node.js (>= 18.x)
- AWS CDK CLI (>= 2.x)
- AWS CLI (configured)
- If `invalidGroupName` is set, create the group with path `/` beforehand and attach a policy that restricts permissions (e.g. deny all actions)
- If `snsTopicArn` is set, create the SNS topic and its subscriptions beforehand

## Deploy

```sh
npm run cdk:deploy:all --env=dev --project=hogehoge -w workspaces\iamuser-report-disable-accesskey
```

## Caution

- This Lambda function deactivates access keys (`iam:UpdateAccessKey`) and adds users to a group (`iam:AddUserToGroup`). Before applying it to production, run it without `invalidGroupName` and review the report.
- Access keys not used for `days` days (or, if never used, created more than `days` days ago) are deactivated regardless of whether `invalidGroupName` is set.
- Users already in the invalid group and users tagged with `excludeUserTagName` are not checked at all, so their access keys are not deactivated.

## License

This project is licensed under the Apache License 2.0. See the [LICENSE](../../LICENSE) file for details.

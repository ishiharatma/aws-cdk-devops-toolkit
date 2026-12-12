# iamuser-report-disable-accesskey

English | [日本語](README.ja.md)

## Description

Checks IAM users and detects users who have not logged in for a long time. The decision is based on either the last AWS Management Console sign-in or the last access to an AWS service. For example, a user who never signs in to the console but accesses CodeCommit is treated as last accessing via CodeCommit.

If an IAM user has access keys, the last-used date of each key is checked. Keys that have never been used and are older than `DAYS` days are deactivated (Inactive). Keys that have been used but not within `DAYS` days are only reported, not deactivated.

This Lambda function is invoked by an Amazon EventBridge rule.

## Checks

| Check | Action |
| --- | --- |
| Last console sign-in | Reported after `DAYS` days; candidate for the invalid group after `DAYS` x 1.5 days |
| Never signed in to console | Candidate for the invalid group after `DAYS` x 1.5 days from creation |
| No MFA device | Reported |
| Access key never used | Deactivated after `DAYS` days from creation |
| Access key unused for `DAYS` days | Reported |
| Inactive access key | Reported (prompting deletion) |

A candidate user is NOT added to the invalid group when:

- the user has an active access key used within `DAYS` days
- the last service access is within `DAYS` x 1.5 days
- retrieving the service last accessed details failed

## Environment variables

- DAYS: Threshold in days for "not logged in for a long time". Default `60`.
- INVALID_GROUP_NAME: Name of the group that inactive users are added to (threshold is `DAYS` x 1.5). Users are added only when this is set.
- TOPICARN: SNS topic ARN for notifications. If not set, no notification is sent.
- LOG_LEVEL: Log level. Default `INFO`.
- EXCLUDE_USER_TAG_NAME: Tag key that marks users to be excluded. Only the presence of the tag is checked.
- PROJECT_NAME / ENV_NAME: Used in the notification subject and body. Set automatically by CDK.

## Required permissions

- `iam:ListUsers`, `iam:ListAccessKeys`, `iam:ListGroupsForUser`, `iam:ListUserTags`, `iam:ListMFADevices`, `iam:GetLoginProfile`, `iam:GetAccessKeyLastUsed`
- `iam:GenerateServiceLastAccessedDetails`, `iam:GetServiceLastAccessedDetails`
- `iam:UpdateAccessKey`
- `iam:AddUserToGroup` (only when INVALID_GROUP_NAME is set, limited to that group)
- `sns:Publish` (only when TOPICARN is set, limited to that topic)

## Note

- To re-enable a user added to the invalid group, remove the user from the group in the AWS Management Console.
- To re-enable a deactivated access key, the IAM user activates it themselves.

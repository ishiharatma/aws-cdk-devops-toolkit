# cloudwatch-logs-retentionIndays-auto-configure

English | [日本語](README.ja.md)

## Description

Invoked by Amazon EventBridge when a CloudWatch Logs log group is created (the `CreateLogGroup` API call delivered via CloudTrail). If the new log group has no retention policy, the function sets `RETENTION_IN_DAYS` as its retention period so that logs do not accumulate indefinitely. Log groups that already have a retention policy are left unchanged.

## Environment variables

- RETENTION_IN_DAYS
  - Retention period in days. Default `30`.
  - Must be one of the values accepted by CloudWatch Logs (1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653).
- LOG_LEVEL
  - Log level. Default `INFO`.

## Test event

```json
{
  "detail": {
    "requestParameters": {
      "logGroupName": "test"
    }
  }
}
```

## Required permissions

- `logs:DescribeLogGroups`
- `logs:PutRetentionPolicy`

## Note

- Only log groups created after this mechanism is deployed are handled. Existing log groups without a retention policy are not changed.
- To receive API call events via CloudTrail in EventBridge, a CloudTrail trail with logging enabled is required.

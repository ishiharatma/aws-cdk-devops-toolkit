# cloudwatch-logs-retentionIndays-auto-configure

[English](README.md) | 日本語

## 説明

CloudWatch Logs のロググループが作成されたイベント（CloudTrail 経由の `CreateLogGroup` API コール）をトリガーに Amazon EventBridge から実行されます。作成されたロググループに保持期限が設定されていない場合、`RETENTION_IN_DAYS` の日数を保持期限として設定し、無期限でログが蓄積されないようにします。既に保持期限が設定されている場合は変更しません。

## 環境変数

- RETENTION_IN_DAYS
  - ロググループの保持期限日数を指定します。指定されなかった場合のデフォルトは「30」日です。
  - CloudWatch Logs が受け付ける値（1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653）のいずれかを指定してください。
- LOG_LEVEL
  - ログレベルを指定します。デフォルトは 'INFO' です。

## テスト用イベント

```json
{
  "detail": {
    "requestParameters": {
      "logGroupName": "test"
    }
  }
}
```

## 必要な権限

- `logs:DescribeLogGroups`
- `logs:PutRetentionPolicy`

## Note

- 対象はこの仕組みの導入後に作成されたロググループのみです。導入前から存在する保持期限未設定のロググループは対象外です。
- EventBridge で CloudTrail 経由の API コールイベントを受け取るには、CloudTrail の証跡（Trail）でログ記録が有効になっている必要があります。

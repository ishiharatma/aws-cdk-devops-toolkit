# cloudwatch-logs-retentionIndays-auto-configure

日本語 | [English](README.md)

## 概要

CloudWatch Logs のロググループが作成されたときに、保持期限が未設定であればデフォルトの保持期限を自動設定する CDK アプリケーションです。

## アーキテクチャ

- EventBridge ルール：CloudTrail 経由の `CreateLogGroup` API コール（成功したもののみ）を検知
- Lambda 関数：作成されたロググループの保持期限が未設定の場合に保持期限を設定
- Lambda 自身のロググループも同じ保持期限で作成

詳細は [Lambda の README](src/lambda/cloudwatch-logs-retentionIndays-auto-configure/python/README.ja.md) を参照してください。

## パラメータ

`bin/cloudwatch-logs-retentionIndays-auto-configure.ts` で指定します。

| パラメータ | 必須 | 説明 |
| --- | --- | --- |
| `functionName` | ○ | Lambda のソースディレクトリ名。関数名は `<project>-<env>-<functionName>`（64文字以内） |
| `retentionInDays` | | 設定する保持期限（`logs.RetentionDays`）。デフォルト `ONE_MONTH`（30日）。`INFINITE` は指定不可 |
| `enableRule` | | EventBridge ルールを有効にするか。デフォルト `true`。`false` の場合ルールは DISABLED で作成される。`-c enableRule=false` でも指定可能 |

### デプロイ先リージョン（context `regions`）

| 指定方法 | 例 |
| --- | --- |
| コマンドライン | `-c regions=ap-northeast-1,us-east-1` |
| `cdk.json` の context | `"regions": ["ap-northeast-1", "us-east-1"]` |
| 未指定 | プロファイルのリージョンにのみデプロイ（スタック名 `CloudwatchLogsRetentionInDaysAutoConfigureStack`） |

複数指定した場合はリージョンごとに `CloudwatchLogsRetentionInDaysAutoConfigureStack-<region>` が作成され、`cdk deploy --all` で1スタックずつ順にデプロイされます。

## 前提条件

- Node.js (>= 18.x)
- AWS CDK CLI (>= 2.x)
- AWS CLI（設定済み）
- CloudTrail の証跡（Trail）でログ記録が有効になっていること（複数リージョンに展開する場合は、対象リージョンのイベントを記録する証跡）
- デプロイ先の全リージョンで `cdk bootstrap` が実行済みであること

## デプロイ

```sh
npm run cdk:deploy:all --env=dev --project=hogehoge -w workspaces\cloudwatch-logs-retentionIndays-auto-configure
```

## 注意事項

- 導入前から存在する保持期限未設定のロググループは対象外です。
- EventBridge ルールはデプロイしたリージョンのイベントのみ受け取ります。複数リージョンで使う場合は context `regions` で対象リージョンを指定してください。
- リージョン未指定でデプロイ済みの環境に、同じリージョンを `regions` で指定してデプロイすると、Lambda 関数名とロググループ名が重複してデプロイに失敗します。切り替える場合は先に既存スタックを削除してください。

## ライセンス

このプロジェクトは Apache License 2.0 のもとで公開されています。詳細は [LICENSE](../../LICENSE) ファイルをご覧ください。

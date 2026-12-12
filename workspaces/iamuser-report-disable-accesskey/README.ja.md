# iamuser-report-disable-accesskey

日本語 | [English](README.md)

## 概要

IAM ユーザーを定期的に棚卸しし、長期未ログインユーザー・MFA 未設定ユーザー・未使用アクセスキーをレポートする CDK アプリケーションです。長期間利用されていないアクセスキーの無効化と、長期未ログインユーザーの無効化グループへの追加も行います。

## アーキテクチャ

- Lambda 関数：IAM ユーザーをチェックし、結果を SNS で通知
- EventBridge：Lambda を起動するスケジュール（デフォルト：毎月1日 9:00 JST）

Lambda の判定ロジックの詳細は [Lambda の README](src/lambda/iamuser-report-disable-accesskey/python/README.ja.md) を参照してください。

## パラメータ

`bin/iamuser-report-disable-accesskey.ts` で指定します。

| パラメータ | 必須 | 説明 |
| --- | --- | --- |
| `functionName` | ○ | Lambda のソースディレクトリ名。関数名は `<project>-<env>-<functionName>` |
| `days` | | 長期未ログインと判定する日数。デフォルト `60` |
| `invalidGroupName` | | 無効化グループ名。未指定の場合はグループ追加を行わない |
| `excludeUserTagName` | | 処理対象外ユーザーに付与するタグ名 |
| `snsTopicArn` | | 通知先 SNS トピック ARN。未指定の場合は通知しない |
| `scheduleExpression` | | EventBridge のスケジュール式（UTC）。デフォルト `cron(0 0 1 * ? *)` |
| `enableSchedule` | | 定期起動を有効にするか。デフォルト `true`。`false` の場合ルールは DISABLED で作成される。`-c enableSchedule=false` でも指定可能 |

## 前提条件

- Node.js (>= 18.x)
- AWS CDK CLI (>= 2.x)
- AWS CLI（設定済み）
- `invalidGroupName` を指定する場合、そのグループをパス `/` で事前に作成し、権限を制限するポリシー（例：全アクションを Deny）をアタッチしておくこと
- `snsTopicArn` を指定する場合、SNS トピックとサブスクリプションを事前に作成しておくこと

## デプロイ

```sh
npm run cdk:deploy:all --env=dev --project=hogehoge -w workspaces\iamuser-report-disable-accesskey
```

## 注意事項

- 本 Lambda はアクセスキーの無効化（`iam:UpdateAccessKey`）と、グループへのユーザー追加（`iam:AddUserToGroup`）を実行します。本番環境に適用する前に、`invalidGroupName` を指定せずに実行してレポート内容を確認することを推奨します。
- `days` 日以上利用されていないアクセスキー（一度も利用されていない場合は作成日から `days` 日経過したもの）は、`invalidGroupName` の指定有無にかかわらず無効化されます。
- 無効化グループに登録済みのユーザーと、`excludeUserTagName` のタグが付いたユーザーはチェック自体を行わないため、アクセスキーも無効化されません。

## ライセンス

このプロジェクトは Apache License 2.0 のもとで公開されています。詳細は [LICENSE](../../LICENSE) ファイルをご覧ください。

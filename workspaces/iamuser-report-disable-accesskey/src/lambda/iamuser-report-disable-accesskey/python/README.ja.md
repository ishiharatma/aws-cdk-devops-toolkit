# iamuser-report-disable-accesskey

[English](README.md) | 日本語

## 説明

IAM ユーザーをチェックし、長期未ログインの判定を行います。AWS マネジメントコンソールへの最終ログイン日時か、AWS のサービスへの最終アクセス日時のどちらかで判定します。AWS マネジメントコンソールにログインしていないが、CodeCommit へのアクセスがある場合は CodeCommit へのアクセスが最終アクセスと判定されます。

また、IAM ユーザーがアクセスキーを発行している場合は、アクセスキーの最終利用日時をチェックします。作成後 `DAYS` 日を経過しても一度も利用されていないアクセスキーは無効化（Inactive）します。利用実績があり `DAYS` 日以上利用されていないアクセスキーはレポートのみで、無効化は行いません。

この Lambda は Amazon EventBridge のイベントルールによって起動します。

## チェック内容

| チェック | 動作 |
| --- | --- |
| コンソール最終ログイン | `DAYS` 日超過でレポート、`DAYS` × 1.5 日超過で無効化グループ追加の候補 |
| コンソール未ログイン（作成後） | 作成から `DAYS` × 1.5 日超過で無効化グループ追加の候補 |
| MFA デバイス未設定 | レポート |
| 一度も利用されていないアクセスキー | 作成から `DAYS` 日超過で無効化 |
| `DAYS` 日以上未使用のアクセスキー | レポート |
| 無効化済みアクセスキー | 削除を促すレポート |

無効化グループ追加の候補であっても、次の場合はグループに追加しません。

- 直近 `DAYS` 日以内に利用している有効なアクセスキーがある
- サービス最終アクセス日時が `DAYS` × 1.5 日以内
- サービス最終アクセス情報の取得に失敗した

## 環境変数

- DAYS
  - 長期ログインしていないと判断する日数の閾値を指定します。指定した閾値を超えた場合に長期未ログインと判定されます。
  - 指定されなかった場合のデフォルトは「60」日です。
- INVALID_GROUP_NAME
  - 長期間ログインしていないユーザーの無効化グループ名を指定します。
  - 無効化する閾値は、DAYS で指定された日数の 1.5 倍です。（DAYS=60 の場合は 90 日）
  - グループ名が指定された場合のみ、長期未ログインユーザーを無効化グループに登録します。
- TOPICARN
  - 通知先の SNS トピック ARN を指定します。環境変数が存在しない場合は SNS トピックへ送信しません。
- LOG_LEVEL
  - ログレベルを指定します。デフォルトは 'INFO' です。
- EXCLUDE_USER_TAG_NAME
  - 処理対象外ユーザーに付与されるタグ名を指定します。タグの存在有無だけで判定されます。
- PROJECT_NAME / ENV_NAME
  - 通知メールの件名・本文に使用します。CDK から自動設定されます。

## 必要な権限

- `iam:ListUsers`, `iam:ListAccessKeys`, `iam:ListGroupsForUser`, `iam:ListUserTags`, `iam:ListMFADevices`, `iam:GetLoginProfile`, `iam:GetAccessKeyLastUsed`
- `iam:GenerateServiceLastAccessedDetails`, `iam:GetServiceLastAccessedDetails`
- `iam:UpdateAccessKey`
- `iam:AddUserToGroup`（INVALID_GROUP_NAME 指定時、対象グループのみ）
- `sns:Publish`（TOPICARN 指定時、対象トピックのみ）

## Note

- 無効化グループに登録されたユーザーを再び使用可能にしたい場合は、AWS マネジメントコンソールにアクセスし、該当 IAM ユーザーをグループから削除してください。
- アクセスキーが無効化され、再び利用可能にしたい場合は、IAM ユーザー自身で有効化してください。

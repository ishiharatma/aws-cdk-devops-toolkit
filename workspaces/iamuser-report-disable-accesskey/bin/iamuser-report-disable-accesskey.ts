#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { IamuserReportDisableAccesskeyStack } from '../lib/iamuser-report-disable-accesskey-stack';

const app = new cdk.App();

// environment identifier
const projectName: string = app.node.tryGetContext('project');
const envName: string = app.node.tryGetContext('env');
// env
const defaultEnv = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION,
};

// Whether to force delete an S3 bucket even if objects exist
// Determine by environment identifier
//const isAutoDeleteObject:boolean = envName.match(/^(dev|test|stage)$/) ? true: false;
// Since it is a test, it can be deleted
const isAutoDeleteObject = true;

// Before you can use cdk destroy to delete a deletion-protected stack, you must disable deletion protection for the stack in the management console.
// const isTerminationProtection:boolean = envName.match(/^(dev|test)$/) ? false: true;
// Since it is a test, it can be deleted
const isTerminationProtection=false;

// 定期起動（EventBridge ルール）の有効/無効
// cdk.json の context または -c enableSchedule=false で無効化できる（デフォルト: 有効）
const enableScheduleContext = app.node.tryGetContext('enableSchedule');
const enableSchedule: boolean = !(enableScheduleContext === false || enableScheduleContext === 'false');

new IamuserReportDisableAccesskeyStack(app, 'IamuserReportDisableAccesskeyStack', {
  pjName: projectName,
  envName: envName,
  description: 'IAM user report and disable unused access keys',
  functionName: 'iamuser-report-disable-accesskey',
  // 長期未ログインと判定する日数（無効化グループ追加は 1.5 倍の日数で判定）
  days: '60',
  // 無効化グループ名（事前に作成しておくこと。未指定の場合はグループ追加を行わない）
  // invalidGroupName: 'InvalidUsers',
  // 処理対象外ユーザーに付与するタグ名
  // excludeUserTagName: 'ExcludeIamUserCheck',
  // 通知先 SNS トピック ARN（未指定の場合は通知しない）
  // snsTopicArn: 'arn:aws:sns:ap-northeast-1:123456789012:topic-name',
  // 毎月1日 9:00 (JST) に起動
  scheduleExpression: 'cron(0 0 1 * ? *)',
  enableSchedule: enableSchedule,
  isAutoDeleteObject: isAutoDeleteObject,
  env: defaultEnv,
  terminationProtection: isTerminationProtection, // Enabling deletion protection
});

// --------------------------------- Tagging  -------------------------------------
cdk.Tags.of(app).add('Project', projectName);
cdk.Tags.of(app).add('Environment', envName);

#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { aws_logs as logs } from 'aws-cdk-lib';
import { CloudwatchLogsRetentionInDaysAutoConfigureStack } from '../lib/cloudwatch-logs-retentionIndays-auto-configure-stack';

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

// EventBridge ルールの有効/無効
// cdk.json の context または -c enableRule=false で無効化できる（デフォルト: 有効）
const enableRuleContext = app.node.tryGetContext('enableRule');
const enableRule: boolean = !(enableRuleContext === false || enableRuleContext === 'false');

// デプロイ先リージョン
// 指定方法（優先順）:
//   1. -c regions=ap-northeast-1,us-east-1 （カンマ区切り）
//   2. cdk.json の context "regions"（配列またはカンマ区切り文字列）
//   3. 未指定の場合は CDK_DEFAULT_REGION（プロファイルのリージョン）のみ
// 複数指定した場合はリージョンごとにスタックを作成し、cdk deploy --all で順にデプロイされる
const regionsContext: string | string[] | undefined = app.node.tryGetContext('regions');
const regions: string[] = (Array.isArray(regionsContext)
  ? regionsContext
  : (regionsContext ?? '').split(','))
  .map((r) => String(r).trim())
  .filter((r) => r.length > 0);
const uniqueRegions = Array.from(new Set(regions));
for (const region of uniqueRegions) {
  if (!/^[a-z]{2}(-[a-z]+)+-\d$/.test(region)) {
    throw new Error(`Invalid region in context "regions": ${region}`);
  }
}

const stackProps = {
  pjName: projectName,
  envName: envName,
  description: 'Set default retention period on CloudWatch Logs log groups without retention policy',
  functionName: 'cloudwatch-logs-retentionIndays-auto-configure',
  // 保持期限が未設定のロググループに設定する日数
  retentionInDays: logs.RetentionDays.ONE_MONTH,
  enableRule: enableRule,
  isAutoDeleteObject: isAutoDeleteObject,
  terminationProtection: isTerminationProtection, // Enabling deletion protection
};

if (uniqueRegions.length === 0) {
  // リージョン未指定: 従来どおりプロファイルのリージョンに1スタック
  new CloudwatchLogsRetentionInDaysAutoConfigureStack(app, 'CloudwatchLogsRetentionInDaysAutoConfigureStack', {
    ...stackProps,
    env: defaultEnv,
  });
} else {
  for (const region of uniqueRegions) {
    new CloudwatchLogsRetentionInDaysAutoConfigureStack(app, `CloudwatchLogsRetentionInDaysAutoConfigureStack-${region}`, {
      ...stackProps,
      env: {
        account: process.env.CDK_DEFAULT_ACCOUNT,
        region: region,
      },
    });
  }
}

// --------------------------------- Tagging  -------------------------------------
cdk.Tags.of(app).add('Project', projectName);
cdk.Tags.of(app).add('Environment', envName);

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

new CloudwatchLogsRetentionInDaysAutoConfigureStack(app, 'CloudwatchLogsRetentionInDaysAutoConfigureStack', {
  pjName: projectName,
  envName: envName,
  description: 'Set default retention period on CloudWatch Logs log groups without retention policy',
  functionName: 'cloudwatch-logs-retentionIndays-auto-configure',
  // 保持期限が未設定のロググループに設定する日数
  retentionInDays: logs.RetentionDays.ONE_MONTH,
  enableRule: enableRule,
  isAutoDeleteObject: isAutoDeleteObject,
  env: defaultEnv,
  terminationProtection: isTerminationProtection, // Enabling deletion protection
});

// --------------------------------- Tagging  -------------------------------------
cdk.Tags.of(app).add('Project', projectName);
cdk.Tags.of(app).add('Environment', envName);

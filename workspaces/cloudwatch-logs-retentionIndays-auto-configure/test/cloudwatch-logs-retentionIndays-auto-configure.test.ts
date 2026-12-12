import { App } from 'aws-cdk-lib';
import { aws_logs as logs } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';

import { CloudwatchLogsRetentionInDaysAutoConfigureStack } from '../lib/cloudwatch-logs-retentionIndays-auto-configure-stack';

const projectName = 'unittest';
const envName = 'test';
const functionName = 'cloudwatch-logs-retentionIndays-auto-configure';

const defaultEnv = {
  account: '123456789012',
  region: 'ap-northeast-1',
};

test('case1:Default parameters', () => {
  const app = new App();
  const stack = new CloudwatchLogsRetentionInDaysAutoConfigureStack(app, 'MyTestStack', {
    pjName: projectName,
    envName: envName,
    functionName: functionName,
    env: defaultEnv,
  });
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::Lambda::Function', {
    FunctionName: `${projectName}-${envName}-${functionName}`,
    Runtime: 'python3.12',
    Environment: {
      Variables: {
        RETENTION_IN_DAYS: '30',
      },
    },
  });
  template.hasResourceProperties('AWS::Logs::LogGroup', {
    LogGroupName: `/aws/lambda/${projectName}-${envName}-${functionName}`,
    RetentionInDays: 30,
  });
  template.hasResourceProperties('AWS::Events::Rule', {
    State: 'ENABLED',
    EventPattern: {
      'source': ['aws.logs'],
      'detail-type': ['AWS API Call via CloudTrail'],
      'detail': {
        eventSource: ['logs.amazonaws.com'],
        eventName: ['CreateLogGroup'],
        errorCode: [{ exists: false }],
      },
    },
  });
  const roleJson = JSON.stringify(template.findResources('AWS::IAM::Role'));
  expect(roleJson).toContain('logs:DescribeLogGroups');
  expect(roleJson).toContain('logs:PutRetentionPolicy');
});

test('case2:Custom retention and rule disabled', () => {
  const app = new App();
  const stack = new CloudwatchLogsRetentionInDaysAutoConfigureStack(app, 'MyTestStack', {
    pjName: projectName,
    envName: envName,
    functionName: functionName,
    retentionInDays: logs.RetentionDays.THREE_MONTHS,
    enableRule: false,
    env: defaultEnv,
  });
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::Lambda::Function', {
    Environment: { Variables: { RETENTION_IN_DAYS: '90' } },
  });
  template.hasResourceProperties('AWS::Events::Rule', { State: 'DISABLED' });
});

test('case3:INFINITE retention is rejected', () => {
  const app = new App();
  expect(() => new CloudwatchLogsRetentionInDaysAutoConfigureStack(app, 'MyTestStack', {
    pjName: projectName,
    envName: envName,
    functionName: functionName,
    retentionInDays: logs.RetentionDays.INFINITE,
    env: defaultEnv,
  })).toThrow(/INFINITE/);
});

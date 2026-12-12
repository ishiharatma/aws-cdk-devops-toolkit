import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';

import * as IamuserReportDisableAccesskey from '../lib/iamuser-report-disable-accesskey-stack';

const projectName = 'unittest';
const envName = 'test';
const functionName = 'iamuser-report-disable-accesskey';

const defaultEnv = {
  account: '123456789012',
  region: 'ap-northeast-1',
};

test('case1:Minimum parameters', () => {
  const app = new App();
  const stack = new IamuserReportDisableAccesskey.IamuserReportDisableAccesskeyStack(app, 'MyTestStack', {
    pjName: projectName,
    envName: envName,
    functionName: functionName,
    env: defaultEnv,
  });
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::Lambda::Function', {
    FunctionName: `${projectName}-${envName}-${functionName}`,
    Runtime: 'python3.12',
    Timeout: 900,
    Environment: {
      Variables: {
        PROJECT_NAME: projectName,
        ENV_NAME: envName,
        LOG_LEVEL: 'INFO',
        DAYS: '60',
        INVALID_GROUP_NAME: Match.absent(),
        EXCLUDE_USER_TAG_NAME: Match.absent(),
        TOPICARN: Match.absent(),
      },
    },
  });
  template.hasResourceProperties('AWS::Events::Rule', {
    ScheduleExpression: 'cron(0 0 1 * ? *)',
    State: 'ENABLED',
  });
  // グループ・SNS 未指定時は AddUserToGroup / sns:Publish を付与しない
  const policyJson = JSON.stringify(template.findResources('AWS::IAM::Role'));
  expect(policyJson).toContain('iam:UpdateAccessKey');
  expect(policyJson).not.toContain('iam:AddUserToGroup');
  expect(policyJson).not.toContain('sns:Publish');
});

test('case2:All parameters', () => {
  const app = new App();
  const topicArn = 'arn:aws:sns:ap-northeast-1:123456789012:test-topic';
  const stack = new IamuserReportDisableAccesskey.IamuserReportDisableAccesskeyStack(app, 'MyTestStack', {
    pjName: projectName,
    envName: envName,
    functionName: functionName,
    days: '90',
    invalidGroupName: 'InvalidUsers',
    excludeUserTagName: 'ExcludeIamUserCheck',
    snsTopicArn: topicArn,
    scheduleExpression: 'cron(0 0 ? * MON *)',
    env: defaultEnv,
  });
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::Lambda::Function', {
    Environment: {
      Variables: {
        DAYS: '90',
        INVALID_GROUP_NAME: 'InvalidUsers',
        EXCLUDE_USER_TAG_NAME: 'ExcludeIamUserCheck',
        TOPICARN: topicArn,
      },
    },
  });
  template.hasResourceProperties('AWS::Events::Rule', {
    ScheduleExpression: 'cron(0 0 ? * MON *)',
  });
  template.hasResourceProperties('AWS::IAM::Role', {
    Policies: Match.arrayWith([
      Match.objectLike({
        PolicyDocument: {
          Statement: Match.arrayWith([
            Match.objectLike({
              Action: 'iam:AddUserToGroup',
              Resource: {
                'Fn::Join': ['', Match.arrayWith([Match.stringLikeRegexp(':group/InvalidUsers$')])],
              },
            }),
            Match.objectLike({
              Action: 'sns:Publish',
              Resource: topicArn,
            }),
          ]),
        },
      }),
    ]),
  });
});

test('case3:Schedule disabled', () => {
  const app = new App();
  const stack = new IamuserReportDisableAccesskey.IamuserReportDisableAccesskeyStack(app, 'MyTestStack', {
    pjName: projectName,
    envName: envName,
    functionName: functionName,
    enableSchedule: false,
    env: defaultEnv,
  });
  const template = Template.fromStack(stack);
  template.hasResourceProperties('AWS::Events::Rule', {
    State: 'DISABLED',
  });
});

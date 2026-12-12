import * as cdk from 'aws-cdk-lib';
import { StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as path from 'path';
import {
  aws_lambda as lambda,
  aws_events as events,
  aws_events_targets as targets,
  aws_iam as iam,
} from 'aws-cdk-lib';

interface myStackProps extends StackProps {
  readonly pjName: string;
  readonly envName: string;
  readonly isAutoDeleteObject?: boolean;
  readonly functionName: string;
  readonly functionDescription?: string;
  /**
   * 長期未ログインと判定する日数の閾値（Lambda 環境変数 DAYS）
   * 無効化グループへの追加はこの 1.5 倍の日数で判定される
   * @default '60'
   */
  readonly days?: string;
  /**
   * 長期未ログインユーザーを追加する無効化グループ名（Lambda 環境変数 INVALID_GROUP_NAME）
   * 指定しない場合はグループへの追加を行わない（レポートとアクセスキー無効化のみ）
   * グループはパス「/」で事前に作成しておくこと
   */
  readonly invalidGroupName?: string;
  /**
   * 処理対象外とするユーザーに付与するタグ名（Lambda 環境変数 EXCLUDE_USER_TAG_NAME）
   */
  readonly excludeUserTagName?: string;
  /**
   * 通知先 SNS トピック ARN（Lambda 環境変数 TOPICARN）
   * 指定しない場合は通知しない
   */
  readonly snsTopicArn?: string;
  /**
   * EventBridge のスケジュール式（UTC）
   * @default 'cron(0 0 1 * ? *)' 毎月1日 9:00 (JST)
   */
  readonly scheduleExpression?: string;
  /**
   * EventBridge による定期起動を有効にするか
   * false の場合もルールは作成されるが無効（DISABLED）状態となる
   * @default true
   */
  readonly enableSchedule?: boolean;
}

export class IamuserReportDisableAccesskeyStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: myStackProps) {
    super(scope, id, props);

    // Lambda
    const lambdaSrcPath:string = `../src/lambda/${props.functionName}/python`;
    const defaultLambdaLogLevel:string = 'INFO';
    const defaultLambdaTimeoutSeconds:number = 900;
    const defaultScheduleExpression:string = 'cron(0 0 1 * ? *)';

    const statements: iam.PolicyStatement[] = [
      // IAM ユーザーの棚卸し（読み取り）
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions:[
          'iam:ListUsers',
          'iam:ListAccessKeys',
          'iam:ListGroupsForUser',
          'iam:ListUserTags',
          'iam:ListMFADevices',
          'iam:GetLoginProfile',
          'iam:GetAccessKeyLastUsed',
          'iam:GenerateServiceLastAccessedDetails',
          'iam:GetServiceLastAccessedDetails',
        ],
        resources: ['*'],
      }),
      // 一度も利用されていないアクセスキーの無効化
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions:[
          'iam:UpdateAccessKey',
        ],
        resources: [
          this.formatArn({ service: 'iam', region: '', resource: 'user', resourceName: '*' }),
        ],
      }),
    ];
    // 無効化グループへの追加（グループ指定時のみ、対象グループに限定）
    if (props.invalidGroupName) {
      statements.push(new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions:[
          'iam:AddUserToGroup',
        ],
        resources: [
          this.formatArn({ service: 'iam', region: '', resource: 'group', resourceName: props.invalidGroupName }),
        ],
      }));
    }
    // SNS 通知（トピック指定時のみ、対象トピックに限定）
    if (props.snsTopicArn) {
      statements.push(new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions:[
          'sns:Publish',
        ],
        resources: [props.snsTopicArn],
      }));
    }

    const lambdaFunctionRole = new iam.Role(this, 'LambdaFunctionRole',{
      roleName: ['@role', 'lambda', props.pjName, props.envName, props.functionName].join('-'),
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
      inlinePolicies: {
        lambdaFunctionPolicy: new iam.PolicyDocument({ statements }),
      },
    });

    // 未指定の環境変数は設定しない（Lambda 側は環境変数の有無で処理を切り替えるため）
    const environment: { [key: string]: string } = {
      PROJECT_NAME: props.pjName,
      ENV_NAME: props.envName,
      LOG_LEVEL: defaultLambdaLogLevel,
      DAYS: props.days ?? '60',
    };
    if (props.invalidGroupName) environment.INVALID_GROUP_NAME = props.invalidGroupName;
    if (props.excludeUserTagName) environment.EXCLUDE_USER_TAG_NAME = props.excludeUserTagName;
    if (props.snsTopicArn) environment.TOPICARN = props.snsTopicArn;

    const lambdaFunction = new lambda.Function(
      this,
      'lambdaFunction',
      {
        functionName:[props.pjName, props.envName, props.functionName].join('-'),
        description: props.functionDescription ?? 'Reports IAM users that have not logged in for a long time, disables unused access keys, and adds inactive users to the invalid group.',
        code: lambda.Code.fromAsset(
          path.join(__dirname, lambdaSrcPath)
        ),
        handler: 'index.lambda_handler',
        runtime: lambda.Runtime.PYTHON_3_12,
        timeout: cdk.Duration.seconds(defaultLambdaTimeoutSeconds),
        architecture: lambda.Architecture.ARM_64,
        environment,
        role: lambdaFunctionRole,
        tracing: lambda.Tracing.ACTIVE,
      }
    );

    // 定期起動のイベント
    const eventRule = new events.Rule(this, 'EventRule', {
      schedule: events.Schedule.expression(props.scheduleExpression ?? defaultScheduleExpression),
      enabled: props.enableSchedule ?? true,
      description: `Run ${[props.pjName, props.envName, props.functionName].join('-')} on schedule`,
    });
    eventRule.addTarget(new targets.LambdaFunction(lambdaFunction));
  }
}

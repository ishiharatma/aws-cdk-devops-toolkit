import * as cdk from 'aws-cdk-lib';
import { StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as path from 'path';
import {
  aws_lambda as lambda,
  aws_logs as logs,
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
   * 保持期限が未設定のロググループに設定する保持期限（Lambda 環境変数 RETENTION_IN_DAYS）
   * RetentionDays.INFINITE は指定不可
   * @default logs.RetentionDays.ONE_MONTH (30日)
   */
  readonly retentionInDays?: logs.RetentionDays;
  /**
   * EventBridge ルールを有効にするか
   * false の場合もルールは作成されるが無効（DISABLED）状態となる
   * @default true
   */
  readonly enableRule?: boolean;
}

export class CloudwatchLogsRetentionInDaysAutoConfigureStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: myStackProps) {
    super(scope, id, props);

    const retentionInDays = props.retentionInDays ?? logs.RetentionDays.ONE_MONTH;
    if (retentionInDays === logs.RetentionDays.INFINITE) {
      throw new Error('retentionInDays must not be RetentionDays.INFINITE.');
    }

    // Lambda
    const lambdaSrcPath:string = `../src/lambda/${props.functionName}/python`;
    const defaultLambdaLogLevel:string = 'INFO';
    const defaultLambdaTimeoutSeconds:number = 60;
    const functionName = [props.pjName, props.envName, props.functionName].join('-');
    if (!cdk.Token.isUnresolved(functionName) && functionName.length > 64) {
      throw new Error(`Lambda function name must be 64 characters or less: ${functionName} (${functionName.length})`);
    }

    const lambdaFunctionRole = new iam.Role(this, 'LambdaFunctionRole',{
      // ロール名は関数名が長く IAM の上限（64文字）を超えるため、CDK の自動生成に任せる
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
      inlinePolicies: {
        lambdaFunctionPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions:[
                'logs:DescribeLogGroups',
                'logs:PutRetentionPolicy',
              ],
              resources: ['*'],
            }),
          ]
        }),
      },
    });

    // Lambda 自身のロググループも保持期限付きで作成する
    const lambdaLogGroup = new logs.LogGroup(this, 'LambdaLogGroup', {
      logGroupName: `/aws/lambda/${functionName}`,
      retention: retentionInDays,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const lambdaFunction = new lambda.Function(
      this,
      'lambdaFunction',
      {
        functionName: functionName,
        description: props.functionDescription ?? 'Sets the default retention period on newly created CloudWatch Logs log groups that have no retention policy.',
        code: lambda.Code.fromAsset(
          path.join(__dirname, lambdaSrcPath)
        ),
        handler: 'index.lambda_handler',
        runtime: lambda.Runtime.PYTHON_3_12,
        timeout: cdk.Duration.seconds(defaultLambdaTimeoutSeconds),
        architecture: lambda.Architecture.ARM_64,
        environment: {
          PROJECT_NAME: props.pjName,
          ENV_NAME: props.envName,
          LOG_LEVEL: defaultLambdaLogLevel,
          RETENTION_IN_DAYS: String(retentionInDays),
        },
        role: lambdaFunctionRole,
        logGroup: lambdaLogGroup,
        tracing: lambda.Tracing.ACTIVE,
      }
    );

    // ロググループ作成（CloudTrail 経由の CreateLogGroup API コール）をトリガーに起動
    // 失敗した API コール（errorCode あり）は対象外
    const eventRule = new events.Rule(this, 'EventRule', {
      eventPattern: {
        source: ['aws.logs'],
        detailType: ['AWS API Call via CloudTrail'],
        detail: {
          eventSource: ['logs.amazonaws.com'],
          eventName: ['CreateLogGroup'],
          errorCode: [{ exists: false }],
        },
      },
      enabled: props.enableRule ?? true,
      description: `Invoke ${functionName} when a CloudWatch Logs log group is created`,
    });
    eventRule.addTarget(new targets.LambdaFunction(lambdaFunction));
  }
}

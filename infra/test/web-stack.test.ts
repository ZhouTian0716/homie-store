import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WebStack } from '../lib/web-stack';

function synth(envName: 'dev' | 'prod') {
  const dist = mkdtempSync(join(tmpdir(), 'homie-web-'));
  writeFileSync(join(dist, 'index.html'), '<!doctype html>');
  const app = new App();
  const stack = new WebStack(app, `Test-${envName}`, {
    envName,
    webDistPath: dist,
    env: { account: '123456789012', region: 'ap-southeast-2' },
  });
  return Template.fromStack(stack);
}

describe('WebStack', () => {
  it('keeps the bucket private and encrypted', () => {
    synth('dev').hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      BucketEncryption: Match.anyValue(),
    });
  });

  it('serves the site through CloudFront with OAC, HTTPS and SPA fallback', () => {
    const template = synth('dev');
    template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: 'index.html',
        PriceClass: 'PriceClass_All',
        DefaultCacheBehavior: Match.objectLike({ ViewerProtocolPolicy: 'redirect-to-https' }),
        CustomErrorResponses: [
          Match.objectLike({ ErrorCode: 403, ResponseCode: 200, ResponsePagePath: '/index.html' }),
          Match.objectLike({ ErrorCode: 404, ResponseCode: 200, ResponsePagePath: '/index.html' }),
        ],
      }),
    });
  });

  it('removes dev buckets but retains prod buckets', () => {
    const dev = synth('dev').findResources('AWS::S3::Bucket');
    const prod = synth('prod').findResources('AWS::S3::Bucket');
    expect(Object.values(dev)[0]?.DeletionPolicy).toBe('Delete');
    expect(Object.values(prod)[0]?.DeletionPolicy).toBe('Retain');
  });

  it('fails clearly when the web app has not been built', () => {
    expect(
      () =>
        new WebStack(new App(), 'Missing', {
          envName: 'dev',
          webDistPath: join(tmpdir(), 'does-not-exist'),
        }),
    ).toThrow(/pnpm --filter @homie\/web build/);
  });
});

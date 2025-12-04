#!/usr/bin/env node

import { Command } from 'commander';
import * as path from 'path';
import { PolicyLoader } from './policy-loader';
import { Auditor } from './auditor';
import { Reporter } from './reporter';

const program = new Command();

program
  .name('npm-checker')
  .description('A CLI tool to audit npm projects for vulnerable package versions')
  .version('1.0.1');

program
  .command('check')
  .description('Check npm dependencies against vulnerability policy')
  .requiredOption('-p, --policy <path>', 'Path or URL to vulnerability policy file (JSON)')
  .option('-d, --dir <path>', 'Root directory to scan (default: current directory)', process.cwd())
  .option('-e, --exclude <dirs...>', 'Directories to exclude (default: node_modules, .git, dist, build)')
  .option('-j, --json', 'Output results in JSON format')
  .action(async (options) => {
    try {
      const policyPath = options.policy;
      const rootDir = path.resolve(options.dir);
      const excludeDirs = options.exclude || [];

      // 加载策略（支持 URL 和本地文件，支持单个策略或策略数组）
      const policyOrPolicies = await PolicyLoader.loadPolicy(policyPath);
      
      // 统一转换为数组格式
      const policies = Array.isArray(policyOrPolicies) ? policyOrPolicies : [policyOrPolicies];

      // 执行审计（对每个策略执行审计）
      const results = Auditor.auditMultiple(rootDir, policies, excludeDirs);

      // 输出结果
      if (options.json) {
        // JSON 输出：如果是单个策略，输出单个结果；如果是多个，输出数组
        if (policies.length === 1) {
          Reporter.reportJson(results[0]);
        } else {
          console.log(JSON.stringify(results, null, 2));
        }
      } else {
        // 文本输出：使用 reportMultiple 来显示所有策略的结果
        Reporter.reportMultiple(results);
      }

      // 如果有任何漏洞，退出码为 1
      const hasVulnerabilities = results.some(r => r.vulnerableCount > 0);
      if (hasVulnerabilities) {
        process.exit(1);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('check-multiple')
  .description('Check npm dependencies against multiple vulnerability policies')
  .requiredOption('-p, --policies <paths...>', 'Paths or URLs to vulnerability policy files (JSON)')
  .option('-d, --dir <path>', 'Root directory to scan (default: current directory)', process.cwd())
  .option('-e, --exclude <dirs...>', 'Directories to exclude (default: node_modules, .git, dist, build)')
  .option('-j, --json', 'Output results in JSON format')
  .action(async (options) => {
    try {
      const policyPaths = options.policies;
      const rootDir = path.resolve(options.dir);
      const excludeDirs = options.exclude || [];

      // 加载策略（支持 URL 和本地文件）
      const policies = await PolicyLoader.loadPolicies(policyPaths);

      // 执行审计
      const results = Auditor.auditMultiple(rootDir, policies, excludeDirs);

      // 输出结果
      if (options.json) {
        console.log(JSON.stringify(results, null, 2));
      } else {
        Reporter.reportMultiple(results);
      }

      // 如果有任何漏洞，退出码为 1
      const hasVulnerabilities = results.some(r => r.vulnerableCount > 0);
      if (hasVulnerabilities) {
        process.exit(1);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();


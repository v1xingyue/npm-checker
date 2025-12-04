import chalk from 'chalk';
import { AuditResult, CheckResult } from './types';
import * as path from 'path';

export class Reporter {
  /**
   * 格式化输出审计结果
   */
  static report(result: AuditResult): void {
    console.log('\n' + chalk.bold.underline('审计结果'));
    console.log('='.repeat(60));

    if (result.policy.cve) {
      console.log(chalk.bold(`CVE: ${result.policy.cve}`));
    }
    if (result.policy.cvss !== undefined) {
      const cvssColor = result.policy.cvss >= 9 ? chalk.red : 
                        result.policy.cvss >= 7 ? chalk.yellow : chalk.green;
      console.log(cvssColor(`CVSS 评分: ${result.policy.cvss}`));
    }
    if (result.policy.description) {
      console.log(chalk.gray(`描述: ${result.policy.description}`));
    }

    console.log(chalk.bold(`\n检查的包: ${result.policy.packages.join(', ')}`));
    console.log(chalk.bold(`受影响版本: ${result.policy.affectedVersions.join(', ')}`));
    console.log(chalk.bold(`已修复版本: ${result.policy.fixedVersions.join(', ')}`));

    console.log(`\n总计检查: ${result.totalChecked} 个依赖`);
    console.log(
      result.vulnerableCount > 0
        ? chalk.red(`发现漏洞: ${result.vulnerableCount} 个`)
        : chalk.green(`未发现漏洞`)
    );

    if (result.vulnerableCount > 0) {
      console.log('\n' + chalk.bold.red('漏洞详情:'));
      console.log('-'.repeat(60));

      result.results
        .filter((r: CheckResult) => r.isVulnerable)
        .forEach((result: CheckResult, index: number) => {
          this.reportVulnerability(result, index + 1);
        });
    }

    console.log('\n' + '='.repeat(60) + '\n');
  }

  /**
   * 报告单个漏洞
   */
  private static reportVulnerability(result: CheckResult, index: number): void {
    console.log(`\n${index}. ${chalk.bold(result.package.name)}`);
    console.log(`   路径: ${chalk.gray(result.package.path)}`);
    console.log(`   当前版本: ${chalk.red(result.currentVersion)}`);
    console.log(`   受影响版本: ${chalk.yellow(result.affectedVersions.join(', '))}`);
    
    if (result.recommendedVersion) {
      console.log(`   建议升级到: ${chalk.green(result.recommendedVersion)}`);
    }
    
    if (result.cve) {
      console.log(`   CVE: ${chalk.bold(result.cve)}`);
    }
    if (result.cvss !== undefined) {
      const cvssColor = result.cvss >= 9 ? chalk.red : 
                        result.cvss >= 7 ? chalk.yellow : chalk.green;
      console.log(`   CVSS: ${cvssColor(result.cvss.toString())}`);
    }
  }

  /**
   * 以 JSON 格式输出结果
   */
  static reportJson(result: AuditResult): void {
    console.log(JSON.stringify(result, null, 2));
  }

  /**
   * 报告多个审计结果
   */
  static reportMultiple(results: AuditResult[]): void {
    results.forEach((result, index) => {
      if (index > 0) {
        console.log('\n' + '='.repeat(60) + '\n');
      }
      this.report(result);
    });
  }
}


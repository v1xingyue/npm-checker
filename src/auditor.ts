import { FileFinder } from './file-finder';
import { VersionChecker } from './version-checker';
import { VulnerabilityPolicy, AuditResult, CheckResult } from './types';

export class Auditor {
  /**
   * 执行审计
   */
  static audit(
    rootDir: string,
    policy: VulnerabilityPolicy,
    excludeDirs: string[] = []
  ): AuditResult {
    // 查找所有 package.json 文件
    const packageJsonFiles = FileFinder.findPackageJsonFiles(rootDir, excludeDirs);
    
    // 提取所有依赖
    const allDependencies: { name: string; version: string; path: string }[] = [];
    for (const filePath of packageJsonFiles) {
      const deps = FileFinder.extractDependencies(filePath);
      allDependencies.push(...deps);
    }

    // 检查每个依赖
    const results: CheckResult[] = [];
    for (const dep of allDependencies) {
      const result = VersionChecker.checkPackage(dep, policy);
      if (result) {
        results.push(result);
      }
    }

    const vulnerableCount = results.filter(r => r.isVulnerable).length;

    return {
      policy,
      results,
      totalChecked: results.length,
      vulnerableCount,
    };
  }

  /**
   * 执行多个策略的审计
   */
  static auditMultiple(
    rootDir: string,
    policies: VulnerabilityPolicy[],
    excludeDirs: string[] = []
  ): AuditResult[] {
    return policies.map(policy => this.audit(rootDir, policy, excludeDirs));
  }
}


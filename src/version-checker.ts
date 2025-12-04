import semver from 'semver';
import { VulnerabilityPolicy, PackageInfo, CheckResult } from './types';

export class VersionChecker {
  /**
   * 检查包版本是否在受影响版本列表中
   */
  static isVersionAffected(version: string, affectedVersions: string[]): boolean {
    try {
      // 清理版本号（移除 ^, ~, >= 等前缀）
      const cleanVersion = this.cleanVersion(version);
      
      // 检查是否匹配任何受影响版本
      for (const affected of affectedVersions) {
        if (this.matchesVersion(cleanVersion, affected)) {
          return true;
        }
      }
      
      return false;
    } catch (error) {
      // 如果版本解析失败，保守处理，认为可能受影响
      console.warn(`Failed to parse version: ${version}`, error);
      return true;
    }
  }

  /**
   * 清理版本号，移除范围符号
   */
  private static cleanVersion(version: string): string {
    // 移除 ^, ~, >=, <=, >, <, = 等前缀
    return version.replace(/^[\^~><=]+/, '').trim();
  }

  /**
   * 检查版本是否匹配受影响版本模式
   */
  private static matchesVersion(version: string, affectedPattern: string): boolean {
    try {
      // 首先尝试作为范围处理（如 >=14.3.0-canary.77, >=15, >=16）
      if (semver.validRange(affectedPattern)) {
        return semver.satisfies(version, affectedPattern);
      }

      // 如果受影响版本是精确版本
      if (semver.valid(affectedPattern)) {
        return semver.eq(version, affectedPattern);
      }

      // 处理部分版本（如 19.0, 19.1.0）
      if (semver.valid(version)) {
        const major = semver.major(version);
        const minor = semver.minor(version);
        const patch = semver.patch(version);

        // 解析受影响版本模式
        const parts = affectedPattern.split('.');
        if (parts.length === 1) {
          // 只有主版本号，如 "19" - 匹配所有 19.x.x
          return major === parseInt(parts[0]);
        } else if (parts.length === 2) {
          // 主版本和次版本，如 "19.0" - 匹配所有 19.0.x
          return major === parseInt(parts[0]) && minor === parseInt(parts[1]);
        } else if (parts.length >= 3) {
          // 完整版本，如 "19.0.1" - 精确匹配
          const affectedVersion = semver.coerce(affectedPattern);
          if (affectedVersion) {
            return semver.eq(version, affectedVersion.version);
          }
        }
      }

      return false;
    } catch (error) {
      console.warn(`Failed to match version ${version} with pattern ${affectedPattern}`, error);
      return false;
    }
  }

  /**
   * 获取推荐的修复版本
   */
  static getRecommendedVersion(
    currentVersion: string,
    fixedVersions: string[]
  ): string | undefined {
    try {
      const cleanCurrent = this.cleanVersion(currentVersion);
      const validCurrent = semver.valid(cleanCurrent);
      
      if (!validCurrent) {
        return fixedVersions[0]; // 如果无法解析当前版本，返回第一个修复版本
      }

      // 找到所有大于当前版本的修复版本
      const newerVersions = fixedVersions
        .map(v => {
          const cleaned = this.cleanVersion(v);
          const valid = semver.valid(cleaned);
          return valid ? semver.parse(valid) : null;
        })
        .filter((v): v is semver.SemVer => v !== null)
        .filter(v => semver.gt(v, validCurrent))
        .sort((a, b) => semver.rcompare(a, b));

      // 返回最小的修复版本（最接近当前版本的修复版本）
      if (newerVersions.length > 0) {
        return newerVersions[newerVersions.length - 1].version;
      }

      // 如果没有更新的版本，返回第一个修复版本
      return fixedVersions[0];
    } catch (error) {
      console.warn(`Failed to get recommended version for ${currentVersion}`, error);
      return fixedVersions[0];
    }
  }

  /**
   * 检查包是否符合策略
   */
  static checkPackage(
    packageInfo: PackageInfo,
    policy: VulnerabilityPolicy
  ): CheckResult | null {
    // 检查包名是否在策略中
    if (!policy.packages.includes(packageInfo.name)) {
      return null;
    }

    const isVulnerable = this.isVersionAffected(
      packageInfo.version,
      policy.affectedVersions
    );

    const recommendedVersion = isVulnerable
      ? this.getRecommendedVersion(packageInfo.version, policy.fixedVersions)
      : undefined;

    return {
      package: packageInfo,
      isVulnerable,
      currentVersion: packageInfo.version,
      affectedVersions: policy.affectedVersions,
      fixedVersions: policy.fixedVersions,
      recommendedVersion,
      cve: policy.cve,
      cvss: policy.cvss,
    };
  }
}


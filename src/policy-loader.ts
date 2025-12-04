import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';
import { VulnerabilityPolicy } from './types';

export class PolicyLoader {
  /**
   * 检查是否是 URL
   */
  private static isUrl(pathOrUrl: string): boolean {
    // 先检查是否以 http:// 或 https:// 开头（快速检查）
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      try {
        const url = new URL(pathOrUrl);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * 从 URL 加载策略文件
   */
  private static async loadPolicyFromUrl(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const client = urlObj.protocol === 'https:' ? https : http;
      
      const request = client.get(url, (response) => {
        // 处理重定向
        if (response.statusCode === 301 || response.statusCode === 302 || response.statusCode === 307 || response.statusCode === 308) {
          const location = response.headers.location;
          if (location) {
            return this.loadPolicyFromUrl(location).then(resolve).catch(reject);
          }
        }

        if (response.statusCode && (response.statusCode < 200 || response.statusCode >= 300)) {
          reject(new Error(`Failed to fetch policy from URL: ${url}. Status code: ${response.statusCode}`));
          return;
        }

        let data = '';
        response.on('data', (chunk) => {
          data += chunk;
        });
        response.on('end', () => {
          resolve(data);
        });
      });

      request.on('error', (error) => {
        reject(new Error(`Failed to fetch policy from URL: ${url}. ${error.message}`));
      });

      request.setTimeout(30000, () => {
        request.destroy();
        reject(new Error(`Timeout while fetching policy from URL: ${url}`));
      });
    });
  }

  /**
   * 加载策略文件（支持本地文件和 URL）
   * 支持单个策略对象或策略对象数组
   */
  static async loadPolicy(policyPath: string): Promise<VulnerabilityPolicy | VulnerabilityPolicy[]> {
    try {
      let content: string;

      if (this.isUrl(policyPath)) {
        // 从 URL 加载
        content = await this.loadPolicyFromUrl(policyPath);
      } else {
        // 从本地文件加载
        const resolvedPath = path.resolve(policyPath);
        content = fs.readFileSync(resolvedPath, 'utf-8');
      }

      const policy = JSON.parse(content);

      // 检查是否是数组
      if (Array.isArray(policy)) {
        // 如果是数组，验证每个策略
        policy.forEach((p, index) => {
          this.validatePolicy(p, `Policy item ${index + 1} in array`);
        });
        return policy as VulnerabilityPolicy[];
      } else {
        // 单个策略对象
        this.validatePolicy(policy);
        return policy as VulnerabilityPolicy;
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`Invalid JSON in policy file: ${policyPath}`);
      }
      if (error instanceof Error && error.message.includes('validate')) {
        throw error;
      }
      throw new Error(`Failed to load policy file: ${policyPath}. ${error instanceof Error ? error.message : error}`);
    }
  }

  /**
   * 验证策略文件格式
   */
  private static validatePolicy(policy: any, context: string = 'Policy'): void {
    if (!policy.packages || !Array.isArray(policy.packages) || policy.packages.length === 0) {
      throw new Error(`${context} must contain a non-empty "packages" array`);
    }

    if (!policy.affectedVersions || !Array.isArray(policy.affectedVersions) || policy.affectedVersions.length === 0) {
      throw new Error(`${context} must contain a non-empty "affectedVersions" array`);
    }

    if (!policy.fixedVersions || !Array.isArray(policy.fixedVersions) || policy.fixedVersions.length === 0) {
      throw new Error(`${context} must contain a non-empty "fixedVersions" array`);
    }
  }

  /**
   * 加载多个策略文件（支持本地文件和 URL）
   * 返回扁平化的策略数组
   */
  static async loadPolicies(policyPaths: string[]): Promise<VulnerabilityPolicy[]> {
    const results = await Promise.all(policyPaths.map(path => this.loadPolicy(path)));
    // 扁平化结果（处理数组和单个对象）
    const flattened: VulnerabilityPolicy[] = [];
    for (const result of results) {
      if (Array.isArray(result)) {
        flattened.push(...result);
      } else {
        flattened.push(result);
      }
    }
    return flattened;
  }
}


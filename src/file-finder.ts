import * as fs from 'fs';
import * as path from 'path';
import { PackageInfo } from './types';

export class FileFinder {
  /**
   * 递归查找所有 package.json 文件
   */
  static findPackageJsonFiles(rootDir: string, excludeDirs: string[] = []): string[] {
    const packageJsonFiles: string[] = [];
    const defaultExcludeDirs = [
      'node_modules',
      '.git',
      'dist',
      'build',
      '.next',
      '.cache',
      'coverage',
      '.nyc_output',
      ...excludeDirs,
    ];

    const walkDir = (dir: string): void => {
      try {
        const files = fs.readdirSync(dir);

        for (const file of files) {
          const filePath = path.join(dir, file);
          const stat = fs.statSync(filePath);

          if (stat.isDirectory()) {
            // 跳过排除的目录
            if (defaultExcludeDirs.includes(file)) {
              continue;
            }
            walkDir(filePath);
          } else if (file === 'package.json') {
            packageJsonFiles.push(filePath);
          }
        }
      } catch (error) {
        // 忽略无法访问的目录
        console.warn(`Cannot access directory: ${dir}`, error);
      }
    };

    walkDir(rootDir);
    return packageJsonFiles;
  }

  /**
   * 从 package.json 文件中提取依赖信息
   */
  static extractDependencies(packageJsonPath: string): PackageInfo[] {
    try {
      const content = fs.readFileSync(packageJsonPath, 'utf-8');
      const packageJson = JSON.parse(content);
      const dependencies: PackageInfo[] = [];

      // 检查 dependencies
      if (packageJson.dependencies) {
        for (const [name, version] of Object.entries(packageJson.dependencies)) {
          dependencies.push({
            name,
            version: version as string,
            path: packageJsonPath,
          });
        }
      }

      // 检查 devDependencies
      if (packageJson.devDependencies) {
        for (const [name, version] of Object.entries(packageJson.devDependencies)) {
          dependencies.push({
            name,
            version: version as string,
            path: packageJsonPath,
          });
        }
      }

      // 检查 peerDependencies
      if (packageJson.peerDependencies) {
        for (const [name, version] of Object.entries(packageJson.peerDependencies)) {
          dependencies.push({
            name,
            version: version as string,
            path: packageJsonPath,
          });
        }
      }

      // 检查 optionalDependencies
      if (packageJson.optionalDependencies) {
        for (const [name, version] of Object.entries(packageJson.optionalDependencies)) {
          dependencies.push({
            name,
            version: version as string,
            path: packageJsonPath,
          });
        }
      }

      return dependencies;
    } catch (error) {
      console.warn(`Failed to parse package.json: ${packageJsonPath}`, error);
      return [];
    }
  }
}


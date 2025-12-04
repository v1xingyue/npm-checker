# npm-vuln-checker

一个用于审计 npm 项目依赖漏洞的 CLI 工具。可以递归检查项目中的 `package.json` 文件，确定是否包含指定版本或低版本的某个包。

## 功能特性

- 🔍 递归扫描目录中的所有 `package.json` 文件
- 📋 支持策略文件（JSON 格式）定义漏洞规则
- 📦 **支持策略文件为数组格式，可同时检测多个 CVE**
- 🌐 支持从本地文件或 URL 加载策略文件
- ✅ 检查 dependencies、devDependencies、peerDependencies、optionalDependencies
- 🎯 精确的版本匹配和范围检查（支持精确版本、主版本、版本范围等）
- 📊 友好的命令行输出和 JSON 格式输出
- 🚫 自动排除 node_modules、.git 等目录
- ⚡ 支持 HTTP 重定向和超时保护

## 安装

### 方式一：使用 npx（推荐，无需安装）

```bash
# 直接使用最新版本
npx npm-vuln-checker check -p policy.json
```

### 方式二：全局安装

```bash
npm install -g npm-vuln-checker
npm-vuln-checker check -p policy.json
```

### 方式三：作为项目依赖

```bash
npm install --save-dev npm-vuln-checker
npx npm-vuln-checker check -p policy.json
```

### 方式四：从源码构建

```bash
git clone https://github.com/v1xingyue/npm-checker.git
cd npm-checker
npm install
npm run build
npm start check -p policy.json
```

## 使用方法

### 基本用法

检查当前目录的依赖：

```bash
npx npm-vuln-checker check -p policy.json
```

### 从 URL 加载策略文件

```bash
# 使用 GitHub raw URL
npx npm-vuln-checker check -p https://raw.githubusercontent.com/v1xingyue/npm-checker/main/policy.json

# 使用其他 HTTP/HTTPS URL
npx npm-vuln-checker check -p https://example.com/policies/vulnerability.json
```

### 指定扫描目录

```bash
npx npm-vuln-checker check -p policy.json -d /path/to/project

# 或使用相对路径
npx npm-vuln-checker check -p policy.json -d ./my-project
```

### 排除特定目录

```bash
# 排除多个目录
npx npm-vuln-checker check -p policy.json -e vendor build test

# 排除单个目录
npx npm-vuln-checker check -p policy.json -e node_modules
```

### JSON 格式输出

```bash
# 输出 JSON 格式，便于脚本处理
npx npm-vuln-checker check -p policy.json --json

# JSON 输出示例
{
  "policy": { ... },
  "results": [ ... ],
  "totalChecked": 10,
  "vulnerableCount": 2
}
```

### 检查多个策略文件

```bash
# 支持混合使用本地文件和 URL
npx npm-vuln-checker check-multiple -p policy1.json policy2.json

# 混合使用本地文件和 URL
npx npm-vuln-checker check-multiple -p policy1.json https://raw.githubusercontent.com/v1xingyue/npm-checker/main/policy.json
```

### 在 CI/CD 中使用

```bash
# 在 CI 中，如果发现漏洞，退出码为 1
npx npm-vuln-checker check -p policy.json || exit 1

# 或使用 JSON 输出进行进一步处理
npx npm-vuln-checker check -p policy.json --json | jq '.vulnerableCount'
```

## 策略文件（Policy）构建指南

策略文件是一个 JSON 文件，用于定义要检查的漏洞规则。支持两种格式：单个策略对象或策略对象数组。

### 格式一：单个策略对象

适用于单个 CVE 检测：

```json
{
  "cve": "CVE-2025-66478",
  "cvss": 10.0,
  "description": "React Server Components 安全漏洞",
  "packages": [
    "react-server-dom-webpack",
    "react-server-dom-parcel",
    "react-server-dom-turbopack"
  ],
  "affectedVersions": [
    "19.0",
    "19.1.0",
    "19.1.1",
    "19.2.0"
  ],
  "fixedVersions": [
    "19.0.1",
    "19.1.2",
    "19.2.1"
  ]
}
```

### 格式二：策略数组（推荐）

适用于同时检测多个 CVE，更高效：

```json
[
  {
    "cve": "CVE-2025-66478",
    "cvss": 10.0,
    "description": "React Server Components 安全漏洞",
    "packages": [
      "react-server-dom-webpack",
      "react-server-dom-parcel",
      "react-server-dom-turbopack"
    ],
    "affectedVersions": [
      "19.0",
      "19.1.0",
      "19.1.1",
      "19.2.0"
    ],
    "fixedVersions": [
      "19.0.1",
      "19.1.2",
      "19.2.1"
    ]
  },
  {
    "cve": "CVE-2025-XXXXX",
    "cvss": 9.8,
    "description": "Next.js App Router 安全漏洞",
    "packages": [
      "next"
    ],
    "affectedVersions": [
      ">=14.3.0-canary.77",
      ">=15",
      ">=16"
    ],
    "fixedVersions": [
      "16.0.7",
      "15.5.7",
      "15.4.8",
      "15.3.6",
      "15.2.6",
      "15.1.9",
      "15.0.5"
    ]
  }
]
```

### 字段详细说明

#### 必需字段

- **`packages`** (array, 必需): 受影响的 npm 包名数组
  ```json
  "packages": ["react", "react-dom", "@types/react"]
  ```

- **`affectedVersions`** (array, 必需): 受影响的版本列表，支持多种格式：
  - **精确版本**: `"19.0.1"` - 精确匹配该版本
  - **主版本**: `"19"` - 匹配所有 19.x.x 版本
  - **主次版本**: `"19.0"` - 匹配所有 19.0.x 版本
  - **版本范围**: `">=14.3.0-canary.77"` - 使用 semver 范围语法
  - **多个版本**: `["19.0", "19.1.0", ">=20"]` - 匹配任意一个条件

- **`fixedVersions`** (array, 必需): 已修复的安全版本列表
  ```json
  "fixedVersions": ["19.0.1", "19.1.2", "19.2.1"]
  ```
  工具会自动选择最接近当前版本的修复版本作为升级建议。

#### 可选字段

- **`cve`** (string, 可选): CVE 编号
  ```json
  "cve": "CVE-2025-66478"
  ```

- **`cvss`** (number, 可选): CVSS 评分（0-10）
  ```json
  "cvss": 10.0
  ```

- **`description`** (string, 可选): 漏洞描述
  ```json
  "description": "React Server Components 安全漏洞，可能导致服务器端代码执行"
  ```

### 构建策略文件的步骤

#### 步骤 1：收集漏洞信息

从以下来源收集信息：
- CVE 数据库（如 https://cve.mitre.org/）
- 包维护者的安全公告
- GitHub Security Advisories
- npm 安全公告

#### 步骤 2：确定受影响的包

列出所有受影响的 npm 包名：

```json
"packages": [
  "package-name-1",
  "package-name-2",
  "@scope/package-name"
]
```

#### 步骤 3：确定受影响版本

根据安全公告确定受影响的版本范围：

```json
"affectedVersions": [
  "1.0.0",           // 精确版本
  "1.0",             // 主次版本（匹配 1.0.x）
  "1",                // 主版本（匹配 1.x.x）
  ">=1.0.0 <1.2.0",  // 版本范围
  ">=2.0.0"          // 大于等于某个版本
]
```

#### 步骤 4：确定修复版本

列出所有已修复的安全版本：

```json
"fixedVersions": [
  "1.0.1",  // 第一个修复版本
  "1.1.0",  // 后续修复版本
  "2.0.0"   // 主版本升级
]
```

#### 步骤 5：添加元数据

添加 CVE 编号、CVSS 评分和描述：

```json
{
  "cve": "CVE-2025-XXXXX",
  "cvss": 9.8,
  "description": "详细的漏洞描述",
  ...
}
```

#### 步骤 6：验证策略文件

使用工具验证策略文件：

```bash
# 检查 JSON 格式
cat policy.json | jq .

# 使用工具测试
npx npm-vuln-checker check -p policy.json --json
```

### 实际示例

#### 示例 1：React Server Components 漏洞

```json
{
  "cve": "CVE-2025-66478",
  "cvss": 10.0,
  "description": "React Server Components 安全漏洞",
  "packages": [
    "react-server-dom-webpack",
    "react-server-dom-parcel",
    "react-server-dom-turbopack"
  ],
  "affectedVersions": [
    "19.0",
    "19.1.0",
    "19.1.1",
    "19.2.0"
  ],
  "fixedVersions": [
    "19.0.1",
    "19.1.2",
    "19.2.1"
  ]
}
```

#### 示例 2：Next.js 漏洞（使用版本范围）

```json
{
  "cve": "CVE-2025-XXXXX",
  "cvss": 9.8,
  "description": "Next.js App Router 安全漏洞",
  "packages": ["next"],
  "affectedVersions": [
    ">=14.3.0-canary.77",
    ">=15",
    ">=16"
  ],
  "fixedVersions": [
    "16.0.7",
    "15.5.7",
    "15.4.8"
  ]
}
```

#### 示例 3：合并多个 CVE

```json
[
  {
    "cve": "CVE-2025-66478",
    "cvss": 10.0,
    "description": "React Server Components 漏洞",
    "packages": ["react-server-dom-webpack"],
    "affectedVersions": ["19.0", "19.1.0"],
    "fixedVersions": ["19.0.1", "19.1.2"]
  },
  {
    "cve": "CVE-2025-XXXXX",
    "cvss": 9.8,
    "description": "Next.js 漏洞",
    "packages": ["next"],
    "affectedVersions": [">=15", ">=16"],
    "fixedVersions": ["16.0.7", "15.5.7"]
  }
]
```

### 版本匹配规则

工具使用 [semver](https://semver.org/) 进行版本匹配：

1. **精确匹配**: `"1.0.0"` 只匹配 `1.0.0`
2. **主版本匹配**: `"1"` 匹配所有 `1.x.x` 版本
3. **主次版本匹配**: `"1.0"` 匹配所有 `1.0.x` 版本
4. **范围匹配**: `">=1.0.0 <2.0.0"` 匹配 1.x.x 版本
5. **多个条件**: 如果任意一个条件匹配，则认为受影响

## 输出示例

### 文本输出

```
审计结果
============================================================
CVE: CVE-2025-66478
CVSS 评分: 10

检查的包: react-server-dom-webpack, react-server-dom-parcel
受影响版本: 19.0, 19.1.0, 19.1.1, 19.2.0
已修复版本: 19.0.1, 19.1.2, 19.2.1

总计检查: 5 个依赖
发现漏洞: 2 个

漏洞详情:
------------------------------------------------------------

1. react-server-dom-webpack
   路径: /path/to/project/package.json
   当前版本: 19.0
   受影响版本: 19.0, 19.1.0, 19.1.1, 19.2.0
   建议升级到: 19.0.1
   CVE: CVE-2025-66478
   CVSS: 10

2. react-server-dom-parcel
   路径: /path/to/project/package.json
   当前版本: 19.1.0
   受影响版本: 19.0, 19.1.0, 19.1.1, 19.2.0
   建议升级到: 19.1.2
   CVE: CVE-2025-66478
   CVSS: 10

============================================================
```

### JSON 输出

使用 `--json` 标志获取 JSON 格式输出：

```json
{
  "policy": {
    "cve": "CVE-2025-66478",
    "cvss": 10.0,
    "packages": ["react-server-dom-webpack"],
    "affectedVersions": ["19.0"],
    "fixedVersions": ["19.0.1"]
  },
  "results": [
    {
      "package": {
        "name": "react-server-dom-webpack",
        "version": "19.0",
        "path": "/path/to/project/package.json"
      },
      "isVulnerable": true,
      "currentVersion": "19.0",
      "recommendedVersion": "19.0.1",
      "cve": "CVE-2025-66478",
      "cvss": 10.0
    }
  ],
  "totalChecked": 1,
  "vulnerableCount": 1
}
```

## 命令行选项

### `check` 命令

检查项目依赖是否符合策略文件定义的规则。

```bash
npx npm-vuln-checker check [options]
```

**选项：**

- `-p, --policy <path>` (必需): 策略文件路径或 URL
- `-d, --dir <path>`: 要扫描的根目录（默认：当前目录）
- `-e, --exclude <dirs...>`: 要排除的目录（默认：node_modules, .git, dist, build）
- `-j, --json`: 以 JSON 格式输出结果

### `check-multiple` 命令

使用多个策略文件进行检查。

```bash
npx npm-vuln-checker check-multiple [options]
```

**选项：**

- `-p, --policies <paths...>` (必需): 策略文件路径或 URL 列表
- `-d, --dir <path>`: 要扫描的根目录（默认：当前目录）
- `-e, --exclude <dirs...>`: 要排除的目录
- `-j, --json`: 以 JSON 格式输出结果

## 退出码

- `0`: 未发现漏洞，检查成功
- `1`: 发现漏洞或发生错误

在 CI/CD 管道中，可以使用退出码来判断检查是否通过：

```bash
#!/bin/bash
if npx npm-vuln-checker check -p policy.json; then
  echo "✓ 未发现漏洞"
else
  echo "✗ 发现漏洞，请修复"
  exit 1
fi
```

## 最佳实践

### 1. 使用策略文件数组

对于多个 CVE，使用数组格式更高效：

```json
[
  { "cve": "CVE-1", ... },
  { "cve": "CVE-2", ... }
]
```

### 2. 从 URL 加载策略文件

将策略文件托管在 GitHub 或其他地方，便于团队共享：

```bash
npx npm-vuln-checker check -p https://raw.githubusercontent.com/your-org/security-policies/main/policy.json
```

### 3. 在 CI/CD 中集成

在 GitHub Actions、GitLab CI 等中集成：

```yaml
# .github/workflows/security-check.yml
- name: Check vulnerabilities
  run: |
    npx npm-vuln-checker check \
      -p https://raw.githubusercontent.com/your-org/policies/main/policy.json \
      --json > security-report.json
```

### 4. 定期更新策略文件

定期更新策略文件以包含最新的 CVE 信息。

### 5. 使用 JSON 输出进行自动化

使用 `--json` 标志进行自动化处理：

```bash
npx npm-vuln-checker check -p policy.json --json | \
  jq 'if .vulnerableCount > 0 then "发现 \(.vulnerableCount) 个漏洞" else "未发现漏洞" end'
```

## 常见问题

### Q: 如何检查特定目录？

A: 使用 `-d` 选项：

```bash
npx npm-vuln-checker check -p policy.json -d ./src
```

### Q: 如何排除某些目录？

A: 使用 `-e` 选项：

```bash
npx npm-vuln-checker check -p policy.json -e node_modules test
```

### Q: 策略文件支持哪些版本格式？

A: 支持精确版本、主版本、主次版本和 semver 范围：

- `"1.0.0"` - 精确版本
- `"1"` - 主版本
- `"1.0"` - 主次版本
- `">=1.0.0 <2.0.0"` - 版本范围

### Q: 如何同时检查多个 CVE？

A: 使用策略数组格式，或使用 `check-multiple` 命令：

```bash
# 方式 1: 使用数组格式的策略文件
npx npm-vuln-checker check -p policy-array.json

# 方式 2: 使用 check-multiple 命令
npx npm-vuln-checker check-multiple -p policy1.json policy2.json
```

### Q: URL 加载失败怎么办？

A: 检查：
1. URL 是否可访问
2. 网络连接是否正常
3. URL 是否返回有效的 JSON
4. 是否设置了代理（需要时）

## 开发

### 从源码构建

```bash
git clone https://github.com/v1xingyue/npm-checker.git
cd npm-checker
npm install
npm run build
```

### 开发模式运行

```bash
# 使用 ts-node 直接运行 TypeScript
npm run dev check -p policy.json

# 或编译后运行
npm run build
npm start check -p policy.json
```

### 项目结构

```
npm-checker/
├── src/
│   ├── cli.ts           # CLI 入口
│   ├── auditor.ts        # 审计核心逻辑
│   ├── file-finder.ts   # 文件查找
│   ├── policy-loader.ts # 策略加载
│   ├── reporter.ts       # 结果输出
│   ├── version-checker.ts # 版本检查
│   └── types.ts          # 类型定义
├── dist/                 # 编译输出
├── examples/             # 示例策略文件
├── policy.json           # 默认策略文件
└── README.md
```

## 版本历史

- **1.1.0** - 支持策略文件数组格式，可同时检测多个 CVE
- **1.0.1** - 修复 URL 检测问题，改进错误处理
- **1.0.0** - 初始版本，支持基本的漏洞检测功能

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT

## 相关链接

- GitHub: https://github.com/v1xingyue/npm-checker
- npm: https://www.npmjs.com/package/npm-vuln-checker

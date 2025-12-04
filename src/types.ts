export interface VulnerabilityPolicy {
  cve?: string;
  cvss?: number;
  affectedVersions: string[];
  fixedVersions: string[];
  packages: string[];
  description?: string;
}

export interface PackageInfo {
  name: string;
  version: string;
  path: string;
}

export interface CheckResult {
  package: PackageInfo;
  isVulnerable: boolean;
  currentVersion: string;
  affectedVersions: string[];
  fixedVersions: string[];
  recommendedVersion?: string;
  cve?: string;
  cvss?: number;
}

export interface AuditResult {
  policy: VulnerabilityPolicy;
  results: CheckResult[];
  totalChecked: number;
  vulnerableCount: number;
}


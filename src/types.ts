export interface ServerConfig {
  headers?: Record<string, string>;
  env?: Record<string, string>;
  config?: Record<string, any>;
  source: string;
  type?: string;
  command?: string;
  url?: string;
  path?: string;
  name?: string;
  description?: string;
  args?: string[];
}

export interface ConfigAlias {
  path: string;
  jsonPath: string;
  source?: string;
}

export interface ConfigsFile {
  aliases: Record<string, ConfigAlias>;
}

export interface FormatOptions {
  format?: 'json' | 'pretty' | 'table';
  useColors?: boolean;
}

export interface SyncOptions {
  outputAlias?: string;
  defaultChoice?: 'first' | 'second' | 'interactive';
}

export interface ServerConfigOptions {
  headers?: string;
  env?: string;
  configFile?: string;
}

export const DEFAULT_JSON_PATH = '$.mcpServers';
export const FORMAT_JSON = 'json';
export const FORMAT_PRETTY = 'pretty';
export const FORMAT_TABLE = 'table';

export const DIR_PERMISSIONS = 0o750;
export const FILE_PERMISSIONS = 0o600;
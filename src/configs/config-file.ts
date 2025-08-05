import * as fs from 'fs/promises';
import * as path from 'path';
import { ConfigsFile, ConfigAlias, FILE_PERMISSIONS, DEFAULT_JSON_PATH } from './types';
import { getConfigsFilePath, expandPath } from './path-utils';

/**
 * Default configuration aliases for common MCP applications
 */
const getDefaultAliases = (): Record<string, ConfigAlias> => ({
  'vscode': {
    path: '~/Library/Application Support/Code/User/settings.json',
    jsonPath: '$.mcp.servers',
    source: 'VS Code'
  },
  'vscode-insiders': {
    path: '~/Library/Application Support/Code - Insiders/User/settings.json',
    jsonPath: '$.mcp.servers',
    source: 'VS Code Insiders'
  },
  'windsurf': {
    path: '~/.codeium/windsurf/mcp_config.json',
    jsonPath: DEFAULT_JSON_PATH,
    source: 'Windsurf'
  },
  'cursor': {
    path: '~/.cursor/mcp.json',
    jsonPath: DEFAULT_JSON_PATH,
    source: 'Cursor'
  },
  'claude-desktop': {
    path: '~/Library/Application Support/Claude/claude_desktop_config.json',
    jsonPath: DEFAULT_JSON_PATH,
    source: 'Claude Desktop'
  },
  'claude-code': {
    path: '~/.claude.json',
    jsonPath: DEFAULT_JSON_PATH,
    source: 'Claude Code'
  }
});

/**
 * Loads the configs file, creating it with defaults if it doesn't exist
 */
export async function loadConfigsFile(): Promise<ConfigsFile> {
  const configsPath = await getConfigsFilePath();
  
  try {
    const stats = await fs.stat(configsPath);
    
    if (!stats.isFile()) {
      throw new Error('Config path exists but is not a regular file');
    }
    
    const data = await fs.readFile(configsPath, 'utf-8');
    const config: ConfigsFile = JSON.parse(data);
    
    // Initialize aliases if null
    if (!config.aliases) {
      config.aliases = {};
    }
    
    return config;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      // File doesn't exist, create default config
      const defaultConfig: ConfigsFile = {
        aliases: getDefaultAliases()
      };
      
      await fs.writeFile(
        configsPath, 
        JSON.stringify(defaultConfig, null, 2),
        { mode: FILE_PERMISSIONS }
      );
      
      return defaultConfig;
    }
    
    throw new Error(`Failed to load config file: ${error.message}`);
  }
}

/**
 * Saves the configs file
 */
export async function saveConfigsFile(config: ConfigsFile): Promise<void> {
  const configsPath = await getConfigsFilePath();
  
  try {
    await fs.writeFile(
      configsPath,
      JSON.stringify(config, null, 2),
      { mode: FILE_PERMISSIONS }
    );
  } catch (error: any) {
    throw new Error(`Failed to save config file: ${error.message}`);
  }
}

/**
 * Reads and parses a config file
 */
export async function readConfigFile(configFile: string): Promise<Record<string, any>> {
  try {
    await fs.access(configFile);
    const data = await fs.readFile(configFile, 'utf-8');
    
    try {
      return JSON.parse(data);
    } catch {
      // Return empty config if file exists but isn't valid JSON
      return {};
    }
  } catch {
    // Return empty config if file doesn't exist
    return {};
  }
}

/**
 * Gets the config file path and json path from an alias or direct file path
 */
export async function getConfigFileAndPath(
  configs: ConfigsFile,
  aliasName: string,
  configFile?: string
): Promise<{ configFile: string; jsonPath: string }> {
  let jsonPath: string;
  
  if (!configFile) {
    // Check if the name is an alias
    const aliasConfig = configs.aliases[aliasName.toLowerCase()];
    if (!aliasConfig) {
      throw new Error(`Alias '${aliasName}' not found and no config file specified`);
    }
    configFile = aliasConfig.path;
    jsonPath = aliasConfig.jsonPath;
  } else {
    // Default JSON path if using direct file path
    jsonPath = DEFAULT_JSON_PATH;
  }
  
  // Expand the path if needed
  configFile = expandPath(configFile);
  return { configFile, jsonPath };
}
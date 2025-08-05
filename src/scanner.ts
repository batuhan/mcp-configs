import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { ServerConfig } from './types';

/**
 * Scans a VS Code settings.json file for MCP servers
 */
export async function scanVSCodeConfig(
  configPath: string,
  source: string
): Promise<ServerConfig[]> {
  try {
    const data = await fs.readFile(configPath, 'utf-8');
    const settings = JSON.parse(data);
    
    const mcpObject = settings.mcp;
    if (!mcpObject || typeof mcpObject !== 'object') {
      throw new Error(`No mcp configuration found in ${source} settings`);
    }
    
    const mcpServers = mcpObject.servers;
    if (!mcpServers || typeof mcpServers !== 'object') {
      throw new Error(`No mcp.servers found in ${source} settings`);
    }
    
    const result: ServerConfig[] = [];
    
    for (const [name, config] of Object.entries(mcpServers)) {
      if (!config || typeof config !== 'object') {
        continue;
      }
      
      const serverConfig = config as Record<string, any>;
      
      // Extract common properties
      const serverType = serverConfig.type as string | undefined;
      const command = serverConfig.command as string | undefined;
      const description = serverConfig.description as string | undefined;
      const url = serverConfig.url as string | undefined;
      
      // Extract args if available
      const args: string[] = [];
      if (Array.isArray(serverConfig.args)) {
        for (const arg of serverConfig.args) {
          if (typeof arg === 'string') {
            args.push(arg);
          }
        }
      }
      
      // Extract headers if available
      const headers: Record<string, string> = {};
      if (serverConfig.headers && typeof serverConfig.headers === 'object') {
        for (const [k, v] of Object.entries(serverConfig.headers)) {
          if (typeof v === 'string') {
            headers[k] = v;
          }
        }
      }
      
      // Extract env if available
      const env: Record<string, string> = {};
      if (serverConfig.env && typeof serverConfig.env === 'object') {
        for (const [k, v] of Object.entries(serverConfig.env)) {
          if (typeof v === 'string') {
            env[k] = v;
          }
        }
      }
      
      result.push({
        source,
        type: serverType,
        command,
        args,
        url,
        headers,
        env,
        name,
        config: serverConfig,
        description
      });
    }
    
    return result;
  } catch (error: any) {
    throw new Error(`Failed to read ${source} config: ${error.message}`);
  }
}

/**
 * Scans a config file with mcpServers as the top-level key
 */
export async function scanMCPServersConfig(
  configPath: string,
  source: string
): Promise<ServerConfig[]> {
  try {
    const data = await fs.readFile(configPath, 'utf-8');
    const config = JSON.parse(data);
    
    const mcpServers = config.mcpServers;
    if (!mcpServers || typeof mcpServers !== 'object') {
      throw new Error(`No mcpServers key found in ${source} config`);
    }
    
    const result: ServerConfig[] = [];
    
    for (const [name, serverData] of Object.entries(mcpServers)) {
      if (!serverData || typeof serverData !== 'object') {
        continue;
      }
      
      const serverConfig = serverData as Record<string, any>;
      
      // Extract common properties
      const command = serverConfig.command as string | undefined;
      const url = serverConfig.url as string | undefined;
      
      // Extract args if available
      const args: string[] = [];
      if (Array.isArray(serverConfig.args)) {
        for (const arg of serverConfig.args) {
          if (typeof arg === 'string') {
            args.push(arg);
          }
        }
      }
      
      // Extract headers if available
      const headers: Record<string, string> = {};
      if (serverConfig.headers && typeof serverConfig.headers === 'object') {
        for (const [k, v] of Object.entries(serverConfig.headers)) {
          if (typeof v === 'string') {
            headers[k] = v;
          }
        }
      }
      
      // Extract env if available
      const env: Record<string, string> = {};
      if (serverConfig.env && typeof serverConfig.env === 'object') {
        for (const [k, v] of Object.entries(serverConfig.env)) {
          if (typeof v === 'string') {
            env[k] = v;
          }
        }
      }
      
      // Determine type based on whether URL is present
      const serverType = url ? 'sse' : undefined;
      
      result.push({
        source,
        type: serverType,
        command,
        args,
        url,
        headers,
        env,
        name,
        config: serverConfig
      });
    }
    
    return result;
  } catch (error: any) {
    throw new Error(`Failed to read ${source} config: ${error.message}`);
  }
}

/**
 * Scans various configuration files for MCP servers
 */
export async function scanForServers(): Promise<ServerConfig[]> {
  const homeDir = os.homedir();
  const servers: ServerConfig[] = [];
  
  // Configuration paths for different applications
  const configs = [
    {
      path: path.join(homeDir, 'Library', 'Application Support', 'Code - Insiders', 'User', 'settings.json'),
      source: 'VS Code Insiders',
      scanner: scanVSCodeConfig
    },
    {
      path: path.join(homeDir, 'Library', 'Application Support', 'Code', 'User', 'settings.json'),
      source: 'VS Code',
      scanner: scanVSCodeConfig
    },
    {
      path: path.join(homeDir, '.codeium', 'windsurf', 'mcp_config.json'),
      source: 'Windsurf',
      scanner: scanMCPServersConfig
    },
    {
      path: path.join(homeDir, '.cursor', 'mcp.json'),
      source: 'Cursor',
      scanner: scanMCPServersConfig
    },
    {
      path: path.join(homeDir, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json'),
      source: 'Claude Desktop',
      scanner: scanMCPServersConfig
    },
    {
      path: path.join(homeDir, '.claude.json'),
      source: 'Claude Code',
      scanner: scanMCPServersConfig
    }
  ];
  
  // Scan each configuration
  for (const { path: configPath, source, scanner } of configs) {
    try {
      const configServers = await scanner(configPath, source);
      servers.push(...configServers);
    } catch {
      // Silently skip if config doesn't exist or has errors
      continue;
    }
  }
  
  return servers;
}
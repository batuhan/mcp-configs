import * as fs from 'fs/promises';
import { expandPath } from './path-utils';

/**
 * Adds a server configuration to the config data
 */
export function addServerToConfig(
  configData: Record<string, any>,
  jsonPath: string,
  serverName: string,
  serverConfig: Record<string, any>
): void {
  if (jsonPath.includes('mcp.servers')) {
    // VS Code format
    if (!configData.mcp) {
      configData.mcp = {};
    }
    
    if (typeof configData.mcp !== 'object') {
      configData.mcp = {};
    }
    
    if (!configData.mcp.servers) {
      configData.mcp.servers = {};
    }
    
    if (typeof configData.mcp.servers !== 'object') {
      configData.mcp.servers = {};
    }
    
    configData.mcp.servers[serverName] = serverConfig;
  } else {
    // Other formats with mcpServers
    if (!configData.mcpServers) {
      configData.mcpServers = {};
    }
    
    if (typeof configData.mcpServers !== 'object') {
      configData.mcpServers = {};
    }
    
    configData.mcpServers[serverName] = serverConfig;
  }
}

/**
 * Gets a server configuration from the config data
 */
export function getServerFromConfig(
  configData: Record<string, any>,
  jsonPath: string,
  serverName: string
): Record<string, any> | null {
  if (jsonPath.includes('mcp.servers')) {
    // VS Code format
    const mcpMap = configData.mcp;
    if (!mcpMap || typeof mcpMap !== 'object') {
      return null;
    }
    
    const serversMap = mcpMap.servers;
    if (!serversMap || typeof serversMap !== 'object') {
      return null;
    }
    
    return serversMap[serverName] || null;
  } else {
    // Other formats with mcpServers
    const serversMap = configData.mcpServers;
    if (!serversMap || typeof serversMap !== 'object') {
      return null;
    }
    
    return serversMap[serverName] || null;
  }
}

/**
 * Removes a server configuration from the config data
 */
export function removeServerFromConfig(
  configData: Record<string, any>,
  jsonPath: string,
  serverName: string
): boolean {
  if (jsonPath.includes('mcp.servers')) {
    // VS Code format
    const mcpMap = configData.mcp;
    if (!mcpMap || typeof mcpMap !== 'object') {
      return false;
    }
    
    const serversMap = mcpMap.servers;
    if (!serversMap || typeof serversMap !== 'object') {
      return false;
    }
    
    if (!(serverName in serversMap)) {
      return false;
    }
    
    delete serversMap[serverName];
    return true;
  } else {
    // Other formats with mcpServers
    const serversMap = configData.mcpServers;
    if (!serversMap || typeof serversMap !== 'object') {
      return false;
    }
    
    if (!(serverName in serversMap)) {
      return false;
    }
    
    delete serversMap[serverName];
    return true;
  }
}

/**
 * Extracts all servers from a config file
 */
export async function getServersFromConfig(
  configFile: string,
  jsonPath: string
): Promise<Record<string, Record<string, any>>> {
  const expandedPath = expandPath(configFile);
  
  try {
    const data = await fs.readFile(expandedPath, 'utf-8');
    const configData = JSON.parse(data);
    
    let serversMap: Record<string, any>;
    
    if (jsonPath.includes('mcp.servers')) {
      // VS Code format
      const mcpMap = configData.mcp;
      if (!mcpMap || typeof mcpMap !== 'object') {
        throw new Error('No mcp key found in config');
      }
      
      serversMap = mcpMap.servers;
      if (!serversMap || typeof serversMap !== 'object') {
        throw new Error('No mcp.servers key found in config');
      }
    } else {
      // Other formats with mcpServers
      serversMap = configData.mcpServers;
      if (!serversMap || typeof serversMap !== 'object') {
        throw new Error('No mcpServers key found in config');
      }
    }
    
    // Convert to typed structure
    const result: Record<string, Record<string, any>> = {};
    for (const [name, server] of Object.entries(serversMap)) {
      if (server && typeof server === 'object') {
        result[name] = server as Record<string, any>;
      }
    }
    
    return result;
  } catch (error: any) {
    throw new Error(`Failed to read config file: ${error.message}`);
  }
}
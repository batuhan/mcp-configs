/**
 * Example usage of MCP Config Manager in an Electron application
 */

import { 
  scan, 
  view, 
  set, 
  remove, 
  alias, 
  sync, 
  asJson,
  loadConfigsFile,
  saveConfigsFile
} from 'mcp-config-manager';

import type {
  ServerConfig,
  FormatOptions,
  ConfigsFile,
  SyncOptions
} from 'mcp-config-manager';

// Example: Electron main process
export class MCPConfigService {
  /**
   * Get all MCP servers from all applications
   */
  async getAllServers(): Promise<ServerConfig[]> {
    // Get raw server data instead of formatted string
    const servers = await this.scanServersRaw();
    return servers;
  }

  /**
   * Internal method to get raw server data
   */
  private async scanServersRaw(): Promise<ServerConfig[]> {
    // You can import and use the internal scanner directly
    const { scanForServers } = await import('mcp-config-manager/dist/scanner');
    return scanForServers();
  }

  /**
   * Get servers from a specific application
   */
  async getServersForApp(appAlias: string): Promise<ServerConfig[]> {
    const { scanVSCodeConfig, scanMCPServersConfig } = await import('mcp-config-manager/dist/scanner');
    const { loadConfigsFile, expandPath } = await import('mcp-config-manager');
    
    const configs = await loadConfigsFile();
    const aliasConfig = configs.aliases[appAlias.toLowerCase()];
    
    if (!aliasConfig) {
      throw new Error(`Unknown application: ${appAlias}`);
    }
    
    const expandedPath = expandPath(aliasConfig.path);
    
    if (aliasConfig.jsonPath.includes('mcp.servers')) {
      return scanVSCodeConfig(expandedPath, aliasConfig.source || appAlias);
    } else {
      return scanMCPServersConfig(expandedPath, aliasConfig.source || appAlias);
    }
  }

  /**
   * Add a new server to an application's config
   */
  async addServer(
    appAlias: string,
    serverName: string,
    config: {
      command?: string;
      url?: string;
      args?: string[];
      headers?: Record<string, string>;
      env?: Record<string, string>;
    }
  ): Promise<void> {
    if (config.url) {
      // URL-based server
      const headersStr = config.headers 
        ? Object.entries(config.headers).map(([k, v]) => `${k}=${v}`).join(',')
        : undefined;
      
      const envStr = config.env
        ? Object.entries(config.env).map(([k, v]) => `${k}=${v}`).join(',')
        : undefined;
      
      await set(appAlias, serverName, config.url, undefined, {
        headers: headersStr,
        env: envStr
      });
    } else if (config.command) {
      // Command-based server
      const envStr = config.env
        ? Object.entries(config.env).map(([k, v]) => `${k}=${v}`).join(',')
        : undefined;
      
      await set(appAlias, serverName, config.command, config.args, {
        env: envStr
      });
    }
  }

  /**
   * Remove a server from an application's config
   */
  async removeServer(appAlias: string, serverName: string): Promise<void> {
    await remove(appAlias, serverName);
  }

  /**
   * Sync servers across multiple applications
   */
  async syncServers(
    appAliases: string[],
    conflictResolution: 'first' | 'second' = 'first'
  ): Promise<string[]> {
    return sync(appAliases, {
      defaultChoice: conflictResolution
    });
  }

  /**
   * Get available application aliases
   */
  async getAvailableApps(): Promise<Array<{ name: string; path: string; source: string }>> {
    const configs = await loadConfigsFile();
    
    return Object.entries(configs.aliases).map(([name, config]) => ({
      name,
      path: config.path,
      source: config.source || name
    }));
  }

  /**
   * Create a custom alias for a config file
   */
  async createAlias(name: string, path: string, jsonPath?: string): Promise<void> {
    await alias(name, path, jsonPath);
  }
}

// Example: Electron renderer process (with IPC)
export interface ElectronMCPAPI {
  getAllServers: () => Promise<ServerConfig[]>;
  getServersForApp: (appAlias: string) => Promise<ServerConfig[]>;
  addServer: (
    appAlias: string, 
    serverName: string, 
    config: any
  ) => Promise<void>;
  removeServer: (appAlias: string, serverName: string) => Promise<void>;
  syncServers: (apps: string[], conflictResolution?: string) => Promise<string[]>;
  getAvailableApps: () => Promise<Array<{ name: string; path: string; source: string }>>;
}

// Example: Electron main process IPC handlers
import { ipcMain } from 'electron';

export function setupMCPHandlers() {
  const mcpService = new MCPConfigService();

  ipcMain.handle('mcp:getAllServers', async () => {
    return mcpService.getAllServers();
  });

  ipcMain.handle('mcp:getServersForApp', async (event, appAlias: string) => {
    return mcpService.getServersForApp(appAlias);
  });

  ipcMain.handle('mcp:addServer', async (event, appAlias: string, serverName: string, config: any) => {
    return mcpService.addServer(appAlias, serverName, config);
  });

  ipcMain.handle('mcp:removeServer', async (event, appAlias: string, serverName: string) => {
    return mcpService.removeServer(appAlias, serverName);
  });

  ipcMain.handle('mcp:syncServers', async (event, apps: string[], conflictResolution?: string) => {
    return mcpService.syncServers(apps, conflictResolution as any);
  });

  ipcMain.handle('mcp:getAvailableApps', async () => {
    return mcpService.getAvailableApps();
  });
}

// Example: Preload script
import { contextBridge, ipcRenderer } from 'electron';

export function exposeMCPAPI() {
  contextBridge.exposeInMainWorld('mcpAPI', {
    getAllServers: () => ipcRenderer.invoke('mcp:getAllServers'),
    getServersForApp: (appAlias: string) => 
      ipcRenderer.invoke('mcp:getServersForApp', appAlias),
    addServer: (appAlias: string, serverName: string, config: any) => 
      ipcRenderer.invoke('mcp:addServer', appAlias, serverName, config),
    removeServer: (appAlias: string, serverName: string) => 
      ipcRenderer.invoke('mcp:removeServer', appAlias, serverName),
    syncServers: (apps: string[], conflictResolution?: string) => 
      ipcRenderer.invoke('mcp:syncServers', apps, conflictResolution),
    getAvailableApps: () => ipcRenderer.invoke('mcp:getAvailableApps')
  });
}
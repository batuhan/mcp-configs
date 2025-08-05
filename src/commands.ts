import * as fs from 'fs/promises';
import * as readline from 'readline';
import { 
  ServerConfig, 
  ConfigsFile, 
  FormatOptions, 
  SyncOptions,
  FILE_PERMISSIONS,
  DEFAULT_JSON_PATH
} from './types';
import { expandPath } from './path-utils';
import { 
  loadConfigsFile, 
  saveConfigsFile, 
  readConfigFile, 
  getConfigFileAndPath 
} from './config-file';
import { 
  addServerToConfig, 
  getServerFromConfig, 
  removeServerFromConfig,
  getServersFromConfig
} from './server-config';
import { 
  scanForServers, 
  scanVSCodeConfig, 
  scanMCPServersConfig 
} from './scanner';
import { 
  formatColoredGroupedServers, 
  formatSourceGroupedJSON, 
  formatJSONForComparison 
} from './formatter';
import { 
  parseKeyValueOption, 
  areConfigsIdentical, 
  toTitleCase,
  isTerminal,
  isValidUrl,
  splitAliases,
  createServerConfig
} from './utils';

/**
 * Scans for available MCP servers in various configurations
 */
export async function scan(options?: FormatOptions): Promise<string> {
  const servers = await scanForServers();
  const format = options?.format || 'table';
  const useColors = options?.useColors !== false && isTerminal();
  
  if (format === 'json') {
    return formatSourceGroupedJSON(servers);
  } else if (format === 'table' || format === 'pretty') {
    return formatColoredGroupedServers(servers, useColors);
  } else {
    return JSON.stringify(servers, null, 2);
  }
}

/**
 * Views MCP servers in configurations
 */
export async function view(
  target?: string,
  options?: FormatOptions & { all?: boolean }
): Promise<string> {
  const configs = await loadConfigsFile();
  const servers: ServerConfig[] = [];
  
  if (options?.all) {
    // Scan all configured aliases
    for (const [alias, config] of Object.entries(configs.aliases)) {
      if (!config.path) continue;
      
      const expandedPath = expandPath(config.path);
      let configServers: ServerConfig[] = [];
      
      const source = config.source || toTitleCase(alias);
      
      try {
        if (config.jsonPath.includes('mcp.servers')) {
          configServers = await scanVSCodeConfig(expandedPath, source);
        } else if (config.jsonPath.includes('mcpServers')) {
          configServers = await scanMCPServersConfig(expandedPath, source);
        }
        servers.push(...configServers);
      } catch {
        // Skip on error
      }
    }
  } else {
    if (!target) {
      throw new Error('Must specify an alias or path, or use --all flag');
    }
    
    let configPath: string;
    let source: string;
    let jsonPath: string;
    
    // Check if target is an alias
    const aliasConfig = configs.aliases[target.toLowerCase()];
    if (aliasConfig) {
      configPath = aliasConfig.path;
      source = aliasConfig.source || toTitleCase(target);
      jsonPath = aliasConfig.jsonPath;
    } else {
      // Assume it's a direct path
      configPath = target;
      source = target.split('/').pop() || target;
      jsonPath = DEFAULT_JSON_PATH;
    }
    
    const expandedPath = expandPath(configPath);
    
    if (jsonPath.includes('mcp.servers')) {
      servers.push(...await scanVSCodeConfig(expandedPath, source));
    } else {
      servers.push(...await scanMCPServersConfig(expandedPath, source));
    }
  }
  
  if (servers.length === 0) {
    return 'No MCP servers found';
  }
  
  const format = options?.format || 'table';
  const useColors = options?.useColors !== false && isTerminal();
  
  if (format === 'json') {
    return formatSourceGroupedJSON(servers);
  } else if (format === 'table' || format === 'pretty') {
    return formatColoredGroupedServers(servers, useColors);
  } else {
    return JSON.stringify(servers, null, 2);
  }
}

/**
 * Adds or updates an MCP server configuration
 */
export async function set(
  aliases: string,
  serverName: string,
  commandOrUrl: string,
  args?: string[],
  options?: {
    headers?: string;
    env?: string;
    configFile?: string;
  }
): Promise<string[]> {
  const configs = await loadConfigsFile();
  const aliasList = splitAliases(aliases);
  const results: string[] = [];
  
  for (const aliasName of aliasList) {
    try {
      const { configFile, jsonPath } = await getConfigFileAndPath(
        configs,
        aliasName,
        options?.configFile
      );
      
      const configData = await readConfigFile(configFile);
      const existingServer = getServerFromConfig(configData, jsonPath, serverName);
      
      // Build server configuration
      let serverConfig: Record<string, any>;
      if (existingServer) {
        serverConfig = existingServer;
      } else {
        serverConfig = {};
      }
      
      // Configure based on command type
      if (isValidUrl(commandOrUrl)) {
        serverConfig = createServerConfig({
          url: commandOrUrl,
          headers: options?.headers ? parseKeyValueOption(options.headers) : undefined,
          env: options?.env ? parseKeyValueOption(options.env) : undefined
        });
      } else {
        serverConfig = createServerConfig({
          command: commandOrUrl,
          args,
          env: options?.env ? parseKeyValueOption(options.env) : undefined
        });
      }
      
      // Add/update the server
      addServerToConfig(configData, jsonPath, serverName, serverConfig);
      
      // Write the updated config
      await fs.writeFile(
        configFile,
        JSON.stringify(configData, null, 2),
        { mode: FILE_PERMISSIONS }
      );
      
      const action = existingServer ? 'updated' : 'added';
      results.push(`Server '${serverName}' ${action} for alias '${aliasName}' in ${configFile}`);
    } catch (error: any) {
      results.push(`Error for alias '${aliasName}': ${error.message}`);
    }
  }
  
  return results;
}

/**
 * Removes an MCP server configuration
 */
export async function remove(
  aliases: string,
  serverName: string,
  options?: { configFile?: string }
): Promise<string[]> {
  const configs = await loadConfigsFile();
  const aliasList = splitAliases(aliases);
  const results: string[] = [];
  
  for (const aliasName of aliasList) {
    try {
      const { configFile, jsonPath } = await getConfigFileAndPath(
        configs,
        aliasName,
        options?.configFile
      );
      
      const configData = await readConfigFile(configFile);
      
      if (!removeServerFromConfig(configData, jsonPath, serverName)) {
        results.push(`Error: server '${serverName}' not found for alias '${aliasName}'`);
        continue;
      }
      
      // Write the updated config
      await fs.writeFile(
        configFile,
        JSON.stringify(configData, null, 2),
        { mode: FILE_PERMISSIONS }
      );
      
      results.push(`Server '${serverName}' removed for alias '${aliasName}' from ${configFile}`);
    } catch (error: any) {
      results.push(`Error for alias '${aliasName}': ${error.message}`);
    }
  }
  
  return results;
}

/**
 * Creates an alias for a config file
 */
export async function alias(
  name: string,
  path: string,
  jsonPath?: string
): Promise<string> {
  const configs = await loadConfigsFile();
  
  configs.aliases[name.toLowerCase()] = {
    path,
    jsonPath: jsonPath || DEFAULT_JSON_PATH,
    source: name
  };
  
  await saveConfigsFile(configs);
  
  return `Alias '${name}' created for ${path} with JSONPath '${jsonPath || DEFAULT_JSON_PATH}'`;
}

/**
 * Synchronizes and merges MCP server configurations
 */
export async function sync(
  aliases: string[],
  options?: SyncOptions
): Promise<string[]> {
  const configs = await loadConfigsFile();
  const results: string[] = [];
  
  // Determine output alias
  const outputAlias = options?.outputAlias || aliases[0];
  const outputAliasLower = outputAlias.toLowerCase();
  
  const targetAliasConfig = configs.aliases[outputAliasLower];
  if (!targetAliasConfig) {
    throw new Error(`Output alias '${outputAlias}' not found`);
  }
  
  // Collect all servers
  const allServers: Record<string, Record<string, any>> = {};
  const serverSources: Record<string, string> = {};
  const conflicts: Record<string, Record<string, any>[]> = {};
  const conflictSources: Record<string, string[]> = {};
  
  // Process each alias to collect servers
  for (const aliasName of aliases) {
    const aliasLower = aliasName.toLowerCase();
    const aliasConfig = configs.aliases[aliasLower];
    
    if (!aliasConfig) {
      results.push(`Warning: alias '${aliasName}' not found, skipping`);
      continue;
    }
    
    const expandedPath = expandPath(aliasConfig.path);
    
    try {
      const servers = await getServersFromConfig(expandedPath, aliasConfig.jsonPath);
      
      for (const [name, server] of Object.entries(servers)) {
        if (name in allServers) {
          if (!areConfigsIdentical(allServers[name], server)) {
            // This is a conflict
            if (!conflicts[name]) {
              conflicts[name] = [allServers[name], server];
              conflictSources[name] = [serverSources[name], aliasName];
            } else {
              conflicts[name].push(server);
              conflictSources[name].push(aliasName);
            }
          }
        } else {
          allServers[name] = server;
          serverSources[name] = aliasName;
        }
      }
    } catch (error: any) {
      results.push(`Warning: failed to read servers from alias '${aliasName}': ${error.message}`);
    }
  }
  
  // Resolve conflicts
  if (Object.keys(conflicts).length > 0) {
    results.push(`Found ${Object.keys(conflicts).length} server name conflicts`);
    
    const defaultChoice = options?.defaultChoice || 'interactive';
    
    for (const [name, conflictingConfigs] of Object.entries(conflicts)) {
      const sources = conflictSources[name];
      
      if (defaultChoice === 'first') {
        allServers[name] = conflictingConfigs[0];
        results.push(`Conflict for '${name}': selected version from '${sources[0]}'`);
      } else if (defaultChoice === 'second') {
        allServers[name] = conflictingConfigs[1];
        results.push(`Conflict for '${name}': selected version from '${sources[1]}'`);
      } else {
        // For non-interactive environments, default to first
        allServers[name] = conflictingConfigs[0];
        results.push(`Conflict for '${name}': defaulted to version from '${sources[0]}'`);
      }
    }
  }
  
  // Update all configuration files
  let successful = 0;
  
  for (const aliasName of aliases) {
    const aliasLower = aliasName.toLowerCase();
    const aliasConfig = configs.aliases[aliasLower];
    
    if (!aliasConfig) continue;
    
    const configFile = expandPath(aliasConfig.path);
    const jsonPath = aliasConfig.jsonPath;
    
    try {
      let configData = await readConfigFile(configFile);
      
      // Structure the output based on the JSONPath
      if (jsonPath.includes('mcp.servers')) {
        if (!configData.mcp) configData.mcp = {};
        configData.mcp.servers = allServers;
      } else {
        configData.mcpServers = allServers;
      }
      
      await fs.writeFile(
        configFile,
        JSON.stringify(configData, null, 2),
        { mode: FILE_PERMISSIONS }
      );
      
      successful++;
      results.push(`Updated configuration for alias '${aliasName}' at ${configFile}`);
    } catch (error: any) {
      results.push(`Error updating '${aliasName}': ${error.message}`);
    }
  }
  
  results.push(`Successfully synced ${Object.keys(allServers).length} servers across ${successful}/${aliases.length} configurations`);
  
  return results;
}

/**
 * Converts a command or URL to MCP server JSON configuration
 */
export function asJson(
  commandOrUrl: string,
  args?: string[],
  options?: {
    headers?: string;
    env?: string;
  }
): string {
  const isUrl = isValidUrl(commandOrUrl);
  
  const serverConfig = createServerConfig({
    url: isUrl ? commandOrUrl : undefined,
    command: !isUrl ? commandOrUrl : undefined,
    args: !isUrl ? args : undefined,
    headers: isUrl && options?.headers ? parseKeyValueOption(options.headers) : undefined,
    env: options?.env ? parseKeyValueOption(options.env) : undefined
  });
  
  return JSON.stringify(serverConfig, null, 2);
}
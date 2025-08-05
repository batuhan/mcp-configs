import { ServerConfig } from './types';

/**
 * Formats a server config as indented JSON for display
 */
export function formatJSONForComparison(config: Record<string, any>): string {
  try {
    return JSON.stringify(config, null, 2);
  } catch (error: any) {
    return `Error formatting JSON: ${error.message}`;
  }
}

/**
 * Formats servers grouped by source with raw JSON
 */
export function formatSourceGroupedJSON(servers: ServerConfig[]): string {
  if (servers.length === 0) {
    return 'No MCP servers found';
  }
  
  // Group servers by source
  const serversBySource: Record<string, ServerConfig[]> = {};
  const sourceOrder: string[] = [];
  
  for (const server of servers) {
    if (!(server.source in serversBySource)) {
      sourceOrder.push(server.source);
      serversBySource[server.source] = [];
    }
    serversBySource[server.source].push(server);
  }
  
  // Sort sources
  sourceOrder.sort();
  
  const output: string[] = [];
  
  for (const source of sourceOrder) {
    // Print source header
    output.push(`${source}:\n`);
    
    // Reconstruct the original JSON structure
    const sourceServers = serversBySource[source];
    
    if (source.includes('VS Code')) {
      // VS Code format with mcp.servers
      const vsCodeJSON: any = {
        mcp: {
          servers: {}
        }
      };
      
      for (const server of sourceServers) {
        if (server.name && server.config) {
          vsCodeJSON.mcp.servers[server.name] = server.config;
        }
      }
      
      output.push(JSON.stringify(vsCodeJSON, null, 2));
      output.push('\n');
    } else {
      // Other formats with mcpServers
      const otherJSON: any = {
        mcpServers: {}
      };
      
      for (const server of sourceServers) {
        if (server.name && server.config) {
          otherJSON.mcpServers[server.name] = server.config;
        }
      }
      
      output.push(JSON.stringify(otherJSON, null, 2));
      output.push('\n');
    }
  }
  
  return output.join('\n');
}

/**
 * Formats servers in a colored, grouped display by source
 */
export function formatColoredGroupedServers(
  servers: ServerConfig[],
  useColors: boolean = true
): string {
  if (servers.length === 0) {
    return 'No MCP servers found';
  }
  
  // Group servers by source
  const serversBySource: Record<string, ServerConfig[]> = {};
  const sourceOrder: string[] = [];
  
  for (const server of servers) {
    if (!(server.source in serversBySource)) {
      sourceOrder.push(server.source);
      serversBySource[server.source] = [];
    }
    serversBySource[server.source].push(server);
  }
  
  // Sort sources
  sourceOrder.sort();
  
  const output: string[] = [];
  
  // ANSI color codes
  const colors = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    green: '\x1b[32m',
    yellow: '\x1b[33m'
  };
  
  for (const source of sourceOrder) {
    // Print source header with bold blue
    if (useColors) {
      output.push(`${colors.bold}${colors.blue}${source}${colors.reset}`);
    } else {
      output.push(source);
    }
    
    const sourceServers = serversBySource[source];
    // Sort servers by name
    sourceServers.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    
    for (const server of sourceServers) {
      // Determine server type
      let serverType = server.type;
      if (!serverType) {
        serverType = server.url ? 'sse' : 'stdio';
      }
      
      // Print server name and type
      let line = '  ';
      if (useColors) {
        line += `${colors.bold}${colors.magenta}${server.name}${colors.reset}`;
        line += ` ${colors.bold}${colors.cyan}(${serverType})${colors.reset}:`;
      } else {
        line += `${server.name} (${serverType}):`;
      }
      output.push(line);
      
      // Print command or URL
      if (serverType === 'sse' && server.url) {
        if (useColors) {
          output.push(`    ${colors.green}${server.url}${colors.reset}`);
        } else {
          output.push(`    ${server.url}`);
        }
        
        // Print headers for SSE servers
        if (server.headers && Object.keys(server.headers).length > 0) {
          const headerKeys = Object.keys(server.headers).sort();
          for (const k of headerKeys) {
            if (useColors) {
              output.push(`      ${colors.yellow}${k}${colors.reset}: ${server.headers[k]}`);
            } else {
              output.push(`      ${k}: ${server.headers[k]}`);
            }
          }
        }
      } else {
        // Print command and args
        let commandStr = server.command || '';
        
        // Add args with quotes for ones containing spaces
        if (server.args && server.args.length > 0) {
          const quotedArgs = server.args.map(arg => {
            if (arg.includes(' ') && !arg.startsWith('"') && !arg.endsWith('"')) {
              return `"${arg}"`;
            }
            return arg;
          });
          commandStr += ' ' + quotedArgs.join(' ');
        }
        
        if (useColors) {
          output.push(`    ${colors.green}${commandStr}${colors.reset}`);
        } else {
          output.push(`    ${commandStr}`);
        }
        
        // Print env vars
        if (server.env && Object.keys(server.env).length > 0) {
          const envKeys = Object.keys(server.env).sort();
          for (const k of envKeys) {
            if (useColors) {
              output.push(`      ${colors.yellow}${k}${colors.reset}: ${server.env[k]}`);
            } else {
              output.push(`      ${k}: ${server.env[k]}`);
            }
          }
        }
      }
      
      // Add a newline after each server for readability
      output.push('');
    }
  }
  
  return output.join('\n');
}
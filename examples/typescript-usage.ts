/**
 * Example showing proper TypeScript type usage with the MCP Config Manager library
 */

// Import functions
import {
  scan,
  view,
  set,
  remove,
  alias,
  sync,
  asJson,
  loadConfigsFile,
  saveConfigsFile,
  parseKeyValueOption,
  areConfigsIdentical,
  expandPath,
  getConfigsFilePath
} from 'mcp-config-manager';

// Import types separately for better tree-shaking
import type {
  ServerConfig,
  ConfigAlias,
  ConfigsFile,
  FormatOptions,
  SyncOptions,
  ServerConfigOptions
} from 'mcp-config-manager';

// You can also import constants
import {
  DEFAULT_JSON_PATH,
  FORMAT_JSON,
  FORMAT_PRETTY,
  FORMAT_TABLE
} from 'mcp-config-manager';

/**
 * Example: Working with types
 */
async function typeExamples() {
  // Using ServerConfig type
  const myServer: ServerConfig = {
    source: 'My Application',
    name: 'api-server',
    command: 'node',
    args: ['server.js', '--port', '3000'],
    env: {
      NODE_ENV: 'production',
      DEBUG: 'app:*'
    }
  };

  // Using ConfigAlias type
  const myAlias: ConfigAlias = {
    path: '~/my-app/config.json',
    jsonPath: DEFAULT_JSON_PATH,
    source: 'My App'
  };

  // Using FormatOptions type
  const formatOptions: FormatOptions = {
    format: FORMAT_TABLE,
    useColors: true
  };

  // Using SyncOptions type
  const syncOptions: SyncOptions = {
    outputAlias: 'vscode',
    defaultChoice: 'first'
  };

  // Using ServerConfigOptions type
  const serverOptions: ServerConfigOptions = {
    headers: 'Authorization=Bearer token',
    env: 'DEBUG=true',
    configFile: '~/custom-config.json'
  };

  // ConfigsFile type usage
  const configsFile: ConfigsFile = {
    aliases: {
      'my-app': myAlias,
      'another-app': {
        path: '/path/to/config.json',
        jsonPath: '$.servers'
      }
    }
  };

  console.log('Types example:', { 
    myServer, 
    myAlias, 
    formatOptions, 
    syncOptions 
  });
}

/**
 * Example: Type-safe function with proper return types
 */
async function getTypedServers(): Promise<ServerConfig[]> {
  // This function returns ServerConfig[] array
  const { scanForServers } = await import('mcp-config-manager/dist/scanner');
  return scanForServers();
}

/**
 * Example: Creating a type-safe wrapper class
 */
class MCPManager {
  private configs: ConfigsFile | null = null;

  async initialize(): Promise<void> {
    this.configs = await loadConfigsFile();
  }

  async addTypedServer(
    aliasName: string,
    server: Omit<ServerConfig, 'source' | 'config'>
  ): Promise<void> {
    if (!server.name) {
      throw new Error('Server name is required');
    }

    const options: ServerConfigOptions = {};
    
    if (server.headers) {
      options.headers = Object.entries(server.headers)
        .map(([k, v]) => `${k}=${v}`)
        .join(',');
    }

    if (server.env) {
      options.env = Object.entries(server.env)
        .map(([k, v]) => `${k}=${v}`)
        .join(',');
    }

    if (server.url) {
      await set(aliasName, server.name, server.url, undefined, options);
    } else if (server.command) {
      await set(aliasName, server.name, server.command, server.args, options);
    }
  }

  async getServersForAlias(aliasName: string): Promise<ServerConfig[]> {
    const servers = await getTypedServers();
    return servers.filter(s => 
      s.source.toLowerCase().includes(aliasName.toLowerCase())
    );
  }

  async syncWithOptions(
    aliases: string[],
    options: SyncOptions
  ): Promise<string[]> {
    return sync(aliases, options);
  }

  async formatServers(format: FormatOptions['format']): Promise<string> {
    const options: FormatOptions = {
      format,
      useColors: process.stdout.isTTY
    };
    return scan(options);
  }
}

/**
 * Example: Type guards and validation
 */
function isValidServerConfig(obj: any): obj is ServerConfig {
  return (
    typeof obj === 'object' &&
    typeof obj.source === 'string' &&
    (typeof obj.command === 'string' || typeof obj.url === 'string')
  );
}

function validateFormatOption(format: string): format is FormatOptions['format'] {
  return ['json', 'pretty', 'table'].includes(format);
}

/**
 * Example: Using with async/await and proper error handling
 */
async function main() {
  try {
    // Initialize manager with proper typing
    const manager = new MCPManager();
    await manager.initialize();

    // Add a server with full type checking
    const newServer: Omit<ServerConfig, 'source' | 'config'> = {
      name: 'typed-server',
      command: 'python',
      args: ['app.py'],
      env: { PYTHONPATH: '/app' },
      type: 'stdio'
    };

    await manager.addTypedServer('vscode', newServer);

    // Get formatted output with type-safe format option
    const format: FormatOptions['format'] = 'json';
    const output = await manager.formatServers(format);
    console.log(output);

    // Use type guards
    const someData: any = { 
      source: 'test', 
      command: 'node',
      name: 'test-server' 
    };
    
    if (isValidServerConfig(someData)) {
      console.log('Valid server config:', someData.source);
    }

    // Validate format option
    const userFormat = 'json';
    if (validateFormatOption(userFormat)) {
      const result = await scan({ format: userFormat });
      console.log(result);
    }

  } catch (error) {
    console.error('Error:', error);
  }
}

/**
 * Example: Creating custom types that extend library types
 */
interface ExtendedServerConfig extends ServerConfig {
  customField?: string;
  metadata?: {
    created: Date;
    modified: Date;
    author: string;
  };
}

const extendedServer: ExtendedServerConfig = {
  source: 'Extended App',
  name: 'extended-server',
  command: 'node',
  customField: 'custom value',
  metadata: {
    created: new Date(),
    modified: new Date(),
    author: 'developer'
  }
};

// Type assertion example
function processExtendedServer(server: ExtendedServerConfig) {
  // Strip custom fields when passing to library
  const { customField, metadata, ...standardConfig } = server;
  // Now standardConfig is a valid ServerConfig
  return standardConfig as ServerConfig;
}

// Export for use in other files
export {
  MCPManager,
  isValidServerConfig,
  validateFormatOption,
  type ExtendedServerConfig
};

// Run examples if executed directly
if (require.main === module) {
  typeExamples().then(() => main()).catch(console.error);
}
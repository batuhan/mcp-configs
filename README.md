# MCP Config Manager

A modern TypeScript library for managing MCP (Model Context Protocol) server configurations across multiple applications like VS Code, Cursor, Claude Desktop, and more.

## Features

- 📁 **Configuration Management**: Read, write, and manage MCP server configurations
- 🔍 **Server Scanning**: Automatically discover MCP servers across different applications
- 🎨 **Flexible Formatting**: Output in JSON, table, or pretty-printed formats with color support
- 🔄 **Configuration Sync**: Synchronize server configurations across multiple applications
- 🏷️ **Alias Support**: Create shortcuts for commonly used configuration files
- 🛠️ **Server Operations**: Add, update, and remove server configurations programmatically

## Installation

```bash
npm install mcp-config-manager
```

## Usage

### Import the library

```typescript
import * as mcpConfig from 'mcp-config-manager';
// Or import specific functions
import { scan, view, set, remove, alias, sync, asJson } from 'mcp-config-manager';
```

### Scan for MCP Servers

Discover all MCP servers configured across your system:

```typescript
import { scan } from 'mcp-config-manager';

// Scan with default table format
const servers = await scan();
console.log(servers);

// Scan with JSON format
const jsonOutput = await scan({ format: 'json' });
console.log(jsonOutput);

// Scan without colors (for non-TTY environments)
const plainOutput = await scan({ format: 'table', useColors: false });
```

### View Server Configurations

View servers in specific configuration files or aliases:

```typescript
import { view } from 'mcp-config-manager';

// View all configured aliases
const allServers = await view(undefined, { all: true });

// View servers from a specific alias
const vscodeServers = await view('vscode');

// View servers from a specific file path
const customServers = await view('/path/to/config.json');

// View with different formats
const jsonView = await view('cursor', { format: 'json' });
```

### Add or Update Servers

```typescript
import { set } from 'mcp-config-manager';

// Add a command-based server
const results = await set(
  'vscode',              // alias
  'my-server',           // server name
  'node',                // command
  ['server.js'],         // args
  { env: 'NODE_ENV=production' }
);

// Add a URL-based server
const urlResults = await set(
  'claude-desktop',
  'api-server',
  'https://api.example.com',
  undefined,  // no args for URL servers
  { 
    headers: 'Authorization=Bearer token,Content-Type=application/json',
    env: 'DEBUG=true'
  }
);

// Add to multiple aliases at once
const multiResults = await set(
  'vscode,cursor,windsurf',
  'shared-server',
  'python',
  ['app.py', '--port', '8080']
);
```

### Remove Servers

```typescript
import { remove } from 'mcp-config-manager';

// Remove a server from an alias
const removeResults = await remove('vscode', 'my-server');

// Remove from multiple aliases
const multiRemove = await remove('vscode,cursor', 'old-server');
```

### Create Aliases

```typescript
import { alias } from 'mcp-config-manager';

// Create an alias for a custom config file
const aliasResult = await alias(
  'my-app',
  '~/my-app/config.json',
  '$.mcpServers'  // optional JSONPath, defaults to $.mcpServers
);
```

### Synchronize Configurations

Merge and synchronize server configurations across multiple applications:

```typescript
import { sync } from 'mcp-config-manager';

// Sync servers across applications
const syncResults = await sync(
  ['vscode', 'cursor', 'claude-desktop'],
  {
    outputAlias: 'vscode',  // Optional: specify which config to use as base
    defaultChoice: 'first'   // Optional: 'first', 'second', or 'interactive' for conflicts
  }
);
```

### Convert to JSON Configuration

Convert command-line arguments to MCP server JSON configuration:

```typescript
import { asJson } from 'mcp-config-manager';

// Convert a command to JSON config
const commandJson = asJson('node', ['server.js', '--port', '3000'], {
  env: 'NODE_ENV=production,DEBUG=true'
});
console.log(commandJson);
// Output: { "command": "node", "args": ["server.js", "--port", "3000"], "env": { "NODE_ENV": "production", "DEBUG": "true" } }

// Convert a URL to JSON config
const urlJson = asJson('https://api.example.com', undefined, {
  headers: 'Authorization=Bearer token'
});
console.log(urlJson);
// Output: { "url": "https://api.example.com", "headers": { "Authorization": "Bearer token" } }
```

## API Reference

### Types

```typescript
interface ServerConfig {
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

interface ConfigAlias {
  path: string;
  jsonPath: string;
  source?: string;
}

interface FormatOptions {
  format?: 'json' | 'pretty' | 'table';
  useColors?: boolean;
}

interface SyncOptions {
  outputAlias?: string;
  defaultChoice?: 'first' | 'second' | 'interactive';
}
```

### Main Functions

- `scan(options?: FormatOptions): Promise<string>` - Scan for all MCP servers
- `view(target?: string, options?: FormatOptions & { all?: boolean }): Promise<string>` - View server configurations
- `set(aliases: string, serverName: string, commandOrUrl: string, args?: string[], options?: {...}): Promise<string[]>` - Add or update servers
- `remove(aliases: string, serverName: string, options?: {...}): Promise<string[]>` - Remove servers
- `alias(name: string, path: string, jsonPath?: string): Promise<string>` - Create configuration aliases
- `sync(aliases: string[], options?: SyncOptions): Promise<string[]>` - Synchronize configurations
- `asJson(commandOrUrl: string, args?: string[], options?: {...}): string` - Convert to JSON configuration

### Utility Functions

- `expandPath(filePath: string): string` - Expand ~ to home directory
- `parseKeyValueOption(option: string): Record<string, string>` - Parse comma-separated key=value pairs
- `areConfigsIdentical(config1: Record<string, any>, config2: Record<string, any>): boolean` - Compare configurations
- `isValidUrl(str: string): boolean` - Check if string is a valid URL

## Supported Applications

The library includes built-in support for:

- VS Code
- VS Code Insiders
- Windsurf
- Cursor
- Claude Desktop
- Claude Code

## Testing

Run the test suite:

```bash
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

## Building

Build the TypeScript source:

```bash
npm run build
```

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
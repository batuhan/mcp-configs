# @bi/mcp

Simple MCP (Model Context Protocol) client and server management for TypeScript/Node.js applications.

## Features

- 🔍 **Discover installed MCP clients** - Find which MCP clients are installed on your system
- ➕ **Add servers to clients** - Easily add MCP servers to one or more clients
- 📋 **List client servers** - See which servers are configured in each client
- 🗑️ **Remove servers** - Remove servers from clients when no longer needed

## Installation

```bash
npm install @bi/mcp
```

## Usage

### Get Installed MCP Clients

Find all MCP clients installed on your system:

```typescript
import { getInstalledClients } from '@bi/mcp/configs';

const clients = await getInstalledClients();

// Example output:
[
  {
    name: 'claude-desktop',
    displayName: 'Claude Desktop',
    configPath: '/Users/you/Library/Application Support/Claude/claude_desktop_config.json',
    installed: true,
    servers: {
      'filesystem': { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem'] }
    }
  },
  {
    name: 'vscode',
    displayName: 'VS Code',
    configPath: '/Users/you/Library/Application Support/Code/User/settings.json',
    installed: true,
    servers: {}
  },
  {
    name: 'cursor',
    displayName: 'Cursor',
    configPath: '/Users/you/.cursor/mcp.json',
    installed: false  // Not installed
  }
]
```

### Add a Server to a Client

Add an MCP server to a specific client:

```typescript
import { addServerToClient } from '@bi/mcp/configs';

// Add a command-based server
await addServerToClient(
  'claude-desktop',
  'my-server',
  {
    command: 'node',
    args: ['server.js'],
    env: { NODE_ENV: 'production' }
  }
);

// Add a URL-based server
await addServerToClient(
  'vscode',
  'api-server',
  {
    url: 'https://api.example.com',
    headers: { 'Authorization': 'Bearer token' }
  }
);
```

### Add a Server to Multiple Clients

To add the same server to multiple clients, just loop:

```typescript
import { addServerToClient } from '@bi/mcp/configs';

const clients = ['claude-desktop', 'vscode', 'cursor'];
const server = {
  command: 'npx',
  args: ['-y', '@modelcontextprotocol/server-filesystem']
};

for (const client of clients) {
  try {
    await addServerToClient(client, 'shared-server', server);
    console.log(`Added to ${client}`);
  } catch (error) {
    console.error(`Failed to add to ${client}:`, error);
  }
}
```

### Get Servers from a Client

Get all servers configured in a specific client:

```typescript
import { getClientServers } from '@bi/mcp/configs';

const servers = await getClientServers('claude-desktop');
// Returns: Record<string, MCPServer>
```

### Remove a Server from a Client

Remove a server from a specific client:

```typescript
import { removeServerFromClient } from '@bi/mcp/configs';

await removeServerFromClient('claude-desktop', 'my-server');
```

### Scan All Servers Across All Clients

Discover all MCP servers configured across all clients:

```typescript
import { scan } from '@bi/mcp/configs';

const servers = await scan({
  onProgress: (current, total, source) => {
    console.log(`Scanning ${source} (${current}/${total})`);
  }
});
```

## API Reference

### Types

```typescript
interface MCPClient {
  name: string;           // Internal name (e.g., 'claude-desktop')
  displayName: string;    // Display name (e.g., 'Claude Desktop')
  configPath: string;     // Path to configuration file
  installed: boolean;     // Whether the client is installed
  servers?: Record<string, MCPServer>;  // Configured servers (if installed)
}

interface MCPServer {
  command?: string;       // Command to run (for local servers)
  args?: string[];        // Command arguments
  url?: string;          // URL (for remote servers)
  headers?: Record<string, string>;  // HTTP headers (for URL servers)
  env?: Record<string, string>;      // Environment variables
}
```

### Functions

- `getInstalledClients(): Promise<MCPClient[]>` - Get all MCP clients on the system
- `addServerToClient(clientName: string, serverName: string, server: MCPServer): Promise<void>` - Add a server to a client
- `getClientServers(clientName: string): Promise<Record<string, MCPServer>>` - Get servers from a client
- `removeServerFromClient(clientName: string, serverName: string): Promise<void>` - Remove a server from a client
- `scan(options?: ScanOptions): Promise<ServerConfig[]>` - Scan all servers across all clients

## Supported Clients

The library supports the following MCP clients:

- **Claude Desktop** (`claude-desktop`)
- **Claude Code** (`claude-code`)
- **VS Code** (`vscode`)
- **VS Code Insiders** (`vscode-insiders`)
- **Cursor** (`cursor`)
- **Windsurf** (`windsurf`)
- **Zed** (`zed`)

## License

MIT
# Using MCP Config Manager in Electron Applications

This guide shows how to integrate the MCP Config Manager library into your Electron application.

## Installation

```bash
npm install mcp-config-manager
# or
yarn add mcp-config-manager
```

## Architecture Overview

The library works perfectly in Electron apps with a typical architecture:

1. **Main Process**: Uses the library directly to manage MCP configurations
2. **Preload Script**: Exposes safe APIs to the renderer
3. **Renderer Process**: UI components interact with the configs via IPC

## Basic Setup

### 1. Main Process Service

Create a service class in your main process to handle MCP operations:

```typescript
// main/services/mcp-config.service.ts
import { 
  scan, 
  view, 
  set, 
  remove, 
  alias, 
  sync,
  loadConfigsFile,
  scanForServers
} from 'mcp-config-manager';

export class MCPConfigService {
  async getAllServers() {
    // Returns raw ServerConfig[] instead of formatted string
    const { scanForServers } = await import('mcp-config-manager/dist/scanner');
    return scanForServers();
  }

  async addServer(appAlias: string, serverName: string, config: any) {
    // Add server to specific app config
    if (config.url) {
      await set(appAlias, serverName, config.url, undefined, {
        headers: this.objectToString(config.headers),
        env: this.objectToString(config.env)
      });
    } else {
      await set(appAlias, serverName, config.command, config.args, {
        env: this.objectToString(config.env)
      });
    }
  }

  private objectToString(obj?: Record<string, string>): string | undefined {
    if (!obj) return undefined;
    return Object.entries(obj).map(([k, v]) => `${k}=${v}`).join(',');
  }
}
```

### 2. IPC Handlers

Set up IPC handlers in your main process:

```typescript
// main/ipc-handlers.ts
import { ipcMain } from 'electron';
import { MCPConfigService } from './services/mcp-config.service';

export function setupMCPHandlers() {
  const mcpService = new MCPConfigService();

  ipcMain.handle('mcp:getAllServers', async () => {
    return mcpService.getAllServers();
  });

  ipcMain.handle('mcp:addServer', async (event, appAlias, serverName, config) => {
    return mcpService.addServer(appAlias, serverName, config);
  });

  // Add other handlers...
}

// Call this in your main process
setupMCPHandlers();
```

### 3. Preload Script

Expose the API safely to your renderer:

```typescript
// preload.ts
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('mcpAPI', {
  getAllServers: () => ipcRenderer.invoke('mcp:getAllServers'),
  addServer: (appAlias: string, serverName: string, config: any) => 
    ipcRenderer.invoke('mcp:addServer', appAlias, serverName, config),
  removeServer: (appAlias: string, serverName: string) => 
    ipcRenderer.invoke('mcp:removeServer', appAlias, serverName),
  // Add other methods...
});
```

### 4. Renderer Process Usage

Use in your React/Vue/Angular components:

```typescript
// React component example
const MCPManager = () => {
  const [servers, setServers] = useState([]);

  useEffect(() => {
    window.mcpAPI.getAllServers().then(setServers);
  }, []);

  const addServer = async () => {
    await window.mcpAPI.addServer('vscode', 'my-server', {
      command: 'node',
      args: ['server.js'],
      env: { NODE_ENV: 'production' }
    });
    // Refresh servers
    const updated = await window.mcpAPI.getAllServers();
    setServers(updated);
  };

  return (
    <div>
      {/* Your UI here */}
    </div>
  );
};
```

## Direct Usage (Without IPC)

If you're building an Electron app without strict context isolation, you can use the library directly:

```typescript
// In main process or with nodeIntegration: true
import * as mcpConfig from 'mcp-config-manager';

async function manageServers() {
  // Scan all servers
  const servers = await mcpConfig.scan({ format: 'json' });
  
  // Add a new server
  await mcpConfig.set(
    'vscode',
    'my-server', 
    'python',
    ['app.py'],
    { env: 'PYTHONPATH=/app' }
  );
  
  // Sync configurations
  await mcpConfig.sync(['vscode', 'cursor', 'claude-desktop']);
}
```

## Key Features for Electron Apps

### 1. No CLI Dependencies
The library is purely programmatic - all functions return data or promises, not console output.

### 2. Raw Data Access
You can access raw server configurations instead of formatted strings:

```typescript
import { scanForServers } from 'mcp-config-manager/dist/scanner';
const servers = await scanForServers(); // Returns ServerConfig[]
```

### 3. File System Access
The library handles all file system operations internally, working with standard Node.js fs APIs that Electron supports.

### 4. Cross-Platform
Works on macOS, Windows, and Linux (though default paths are macOS-focused, you can create custom aliases for other platforms).

## Advanced Usage

### Custom Configuration Paths

Handle platform-specific paths:

```typescript
import { alias } from 'mcp-config-manager';
import { platform } from 'os';

async function setupPlatformAliases() {
  if (platform() === 'win32') {
    await alias('vscode-windows', 
      '%APPDATA%\\Code\\User\\settings.json',
      '$.mcp.servers'
    );
  } else if (platform() === 'linux') {
    await alias('vscode-linux',
      '~/.config/Code/User/settings.json',
      '$.mcp.servers'
    );
  }
}
```

### Error Handling

```typescript
try {
  await mcpConfig.set('invalid-alias', 'server', 'command');
} catch (error) {
  // Handle errors gracefully in your UI
  console.error('Failed to add server:', error.message);
}
```

### TypeScript Support

The library includes full TypeScript definitions:

```typescript
import { ServerConfig, ConfigAlias, FormatOptions } from 'mcp-config-manager';

const config: ServerConfig = {
  source: 'My App',
  name: 'test-server',
  command: 'node',
  args: ['index.js'],
  env: { NODE_ENV: 'production' }
};
```

## Example Electron App Structure

```
electron-app/
├── src/
│   ├── main/
│   │   ├── index.ts           # Main process entry
│   │   ├── ipc-handlers.ts    # IPC handler setup
│   │   └── services/
│   │       └── mcp-config.service.ts
│   ├── preload/
│   │   └── index.ts           # Preload script
│   └── renderer/
│       ├── App.tsx            # React app
│       └── components/
│           └── MCPManager.tsx # MCP management UI
├── package.json
└── tsconfig.json
```

## Security Considerations

1. **Use IPC**: Always use IPC to communicate between renderer and main process
2. **Validate Input**: Validate all input from the renderer before passing to the library
3. **Context Isolation**: Keep context isolation enabled and use preload scripts
4. **Sanitize Paths**: Be careful with user-provided file paths

## Troubleshooting

### Permission Issues
Ensure your Electron app has proper file system permissions to read/write config files.

### Path Resolution
The library uses `os.homedir()` for `~` expansion, which works correctly in Electron.

### Async Operations
All file operations are async - ensure proper error handling and loading states in your UI.

## Complete Example

See the `examples/` directory for complete examples:
- `electron-usage.ts` - Full service implementation
- `electron-react-component.tsx` - Complete React component

## Support

For issues specific to Electron integration, please open an issue on the GitHub repository.
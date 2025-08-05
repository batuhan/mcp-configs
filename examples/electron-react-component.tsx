/**
 * Example React component for Electron app using MCP Config Manager
 */

import React, { useState, useEffect } from 'react';

// Types that match the library
interface ServerConfig {
  name?: string;
  source: string;
  command?: string;
  url?: string;
  args?: string[];
  headers?: Record<string, string>;
  env?: Record<string, string>;
  type?: string;
}

interface AppInfo {
  name: string;
  path: string;
  source: string;
}

// Assuming the API is exposed via window.mcpAPI in the renderer
declare global {
  interface Window {
    mcpAPI: {
      getAllServers: () => Promise<ServerConfig[]>;
      getServersForApp: (appAlias: string) => Promise<ServerConfig[]>;
      addServer: (appAlias: string, serverName: string, config: any) => Promise<void>;
      removeServer: (appAlias: string, serverName: string) => Promise<void>;
      syncServers: (apps: string[], conflictResolution?: string) => Promise<string[]>;
      getAvailableApps: () => Promise<AppInfo[]>;
    };
  }
}

export const MCPConfigManager: React.FC = () => {
  const [servers, setServers] = useState<ServerConfig[]>([]);
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [selectedApp, setSelectedApp] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state for adding new server
  const [newServer, setNewServer] = useState({
    name: '',
    type: 'command' as 'command' | 'url',
    command: '',
    url: '',
    args: '',
    env: ''
  });

  useEffect(() => {
    loadApps();
    loadAllServers();
  }, []);

  const loadApps = async () => {
    try {
      const availableApps = await window.mcpAPI.getAvailableApps();
      setApps(availableApps);
      if (availableApps.length > 0) {
        setSelectedApp(availableApps[0].name);
      }
    } catch (err) {
      setError(`Failed to load apps: ${err}`);
    }
  };

  const loadAllServers = async () => {
    setLoading(true);
    try {
      const allServers = await window.mcpAPI.getAllServers();
      setServers(allServers);
      setError(null);
    } catch (err) {
      setError(`Failed to load servers: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  const loadAppServers = async (appName: string) => {
    setLoading(true);
    try {
      const appServers = await window.mcpAPI.getServersForApp(appName);
      setServers(appServers);
      setError(null);
    } catch (err) {
      setError(`Failed to load servers for ${appName}: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddServer = async () => {
    if (!selectedApp || !newServer.name) {
      setError('Please select an app and enter a server name');
      return;
    }

    try {
      const config: any = {};
      
      if (newServer.type === 'url') {
        config.url = newServer.url;
      } else {
        config.command = newServer.command;
        if (newServer.args) {
          config.args = newServer.args.split(' ');
        }
      }

      if (newServer.env) {
        const envPairs = newServer.env.split(',');
        config.env = {};
        for (const pair of envPairs) {
          const [key, value] = pair.split('=');
          if (key && value) {
            config.env[key.trim()] = value.trim();
          }
        }
      }

      await window.mcpAPI.addServer(selectedApp, newServer.name, config);
      
      // Reload servers
      await loadAppServers(selectedApp);
      
      // Reset form
      setNewServer({
        name: '',
        type: 'command',
        command: '',
        url: '',
        args: '',
        env: ''
      });
      
      setError(null);
    } catch (err) {
      setError(`Failed to add server: ${err}`);
    }
  };

  const handleRemoveServer = async (serverName: string) => {
    if (!selectedApp) return;
    
    try {
      await window.mcpAPI.removeServer(selectedApp, serverName);
      await loadAppServers(selectedApp);
      setError(null);
    } catch (err) {
      setError(`Failed to remove server: ${err}`);
    }
  };

  const handleSyncServers = async () => {
    try {
      const appNames = apps.map(app => app.name);
      const results = await window.mcpAPI.syncServers(appNames, 'first');
      alert(`Sync completed:\n${results.join('\n')}`);
      await loadAllServers();
    } catch (err) {
      setError(`Failed to sync servers: ${err}`);
    }
  };

  return (
    <div className="mcp-config-manager">
      <h1>MCP Server Configuration Manager</h1>
      
      {error && (
        <div className="error-message" style={{ color: 'red', padding: '10px' }}>
          {error}
        </div>
      )}

      <div className="controls">
        <select 
          value={selectedApp} 
          onChange={(e) => {
            setSelectedApp(e.target.value);
            loadAppServers(e.target.value);
          }}
        >
          <option value="">All Apps</option>
          {apps.map(app => (
            <option key={app.name} value={app.name}>
              {app.source} ({app.name})
            </option>
          ))}
        </select>

        <button onClick={loadAllServers}>Refresh All</button>
        <button onClick={handleSyncServers}>Sync All Apps</button>
      </div>

      <div className="add-server-form">
        <h2>Add New Server</h2>
        <input
          type="text"
          placeholder="Server Name"
          value={newServer.name}
          onChange={(e) => setNewServer({ ...newServer, name: e.target.value })}
        />
        
        <select 
          value={newServer.type}
          onChange={(e) => setNewServer({ ...newServer, type: e.target.value as any })}
        >
          <option value="command">Command</option>
          <option value="url">URL</option>
        </select>

        {newServer.type === 'command' ? (
          <>
            <input
              type="text"
              placeholder="Command (e.g., node)"
              value={newServer.command}
              onChange={(e) => setNewServer({ ...newServer, command: e.target.value })}
            />
            <input
              type="text"
              placeholder="Arguments (space-separated)"
              value={newServer.args}
              onChange={(e) => setNewServer({ ...newServer, args: e.target.value })}
            />
          </>
        ) : (
          <input
            type="text"
            placeholder="URL (e.g., https://api.example.com)"
            value={newServer.url}
            onChange={(e) => setNewServer({ ...newServer, url: e.target.value })}
          />
        )}

        <input
          type="text"
          placeholder="Environment (e.g., KEY1=value1,KEY2=value2)"
          value={newServer.env}
          onChange={(e) => setNewServer({ ...newServer, env: e.target.value })}
        />

        <button onClick={handleAddServer}>Add Server</button>
      </div>

      <div className="servers-list">
        <h2>Configured Servers</h2>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Name</th>
                <th>Type</th>
                <th>Command/URL</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {servers.map((server, index) => (
                <tr key={`${server.source}-${server.name}-${index}`}>
                  <td>{server.source}</td>
                  <td>{server.name}</td>
                  <td>{server.type || (server.url ? 'sse' : 'stdio')}</td>
                  <td>
                    {server.url || server.command}
                    {server.args && ` ${server.args.join(' ')}`}
                  </td>
                  <td>
                    {selectedApp && server.name && (
                      <button onClick={() => handleRemoveServer(server.name!)}>
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
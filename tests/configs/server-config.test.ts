import { describe, it, expect } from 'vitest';
import { 
  addServerToConfig, 
  getServerFromConfig, 
  removeServerFromConfig 
} from '../../src/configs/server-config';

describe('addServerToConfig', () => {
  it('should add server to VS Code format', () => {
    const configData: Record<string, any> = {};
    const serverConfig = { command: 'test', args: ['arg1'] };
    
    addServerToConfig(configData, '$.mcp.servers', 'myserver', serverConfig);
    
    expect(configData).toEqual({
      mcp: {
        servers: {
          myserver: serverConfig
        }
      }
    });
  });

  it('should add server to mcpServers format', () => {
    const configData: Record<string, any> = {};
    const serverConfig = { url: 'http://example.com' };
    
    addServerToConfig(configData, '$.mcpServers', 'myserver', serverConfig);
    
    expect(configData).toEqual({
      mcpServers: {
        myserver: serverConfig
      }
    });
  });

  it('should preserve existing servers', () => {
    const configData: Record<string, any> = {
      mcpServers: {
        existing: { command: 'existing' }
      }
    };
    const serverConfig = { command: 'new' };
    
    addServerToConfig(configData, '$.mcpServers', 'newserver', serverConfig);
    
    expect(configData.mcpServers).toEqual({
      existing: { command: 'existing' },
      newserver: serverConfig
    });
  });
});

describe('getServerFromConfig', () => {
  it('should get server from VS Code format', () => {
    const configData = {
      mcp: {
        servers: {
          myserver: { command: 'test' }
        }
      }
    };
    
    const server = getServerFromConfig(configData, '$.mcp.servers', 'myserver');
    expect(server).toEqual({ command: 'test' });
  });

  it('should get server from mcpServers format', () => {
    const configData = {
      mcpServers: {
        myserver: { url: 'http://example.com' }
      }
    };
    
    const server = getServerFromConfig(configData, '$.mcpServers', 'myserver');
    expect(server).toEqual({ url: 'http://example.com' });
  });

  it('should return null for non-existent server', () => {
    const configData = {
      mcpServers: {}
    };
    
    const server = getServerFromConfig(configData, '$.mcpServers', 'notfound');
    expect(server).toBeNull();
  });

  it('should return null for invalid config structure', () => {
    const configData = {};
    
    const server = getServerFromConfig(configData, '$.mcpServers', 'myserver');
    expect(server).toBeNull();
  });
});

describe('removeServerFromConfig', () => {
  it('should remove server from VS Code format', () => {
    const configData = {
      mcp: {
        servers: {
          server1: { command: 'test1' },
          server2: { command: 'test2' }
        }
      }
    };
    
    const removed = removeServerFromConfig(configData, '$.mcp.servers', 'server1');
    
    expect(removed).toBe(true);
    expect(configData.mcp.servers).toEqual({
      server2: { command: 'test2' }
    });
  });

  it('should remove server from mcpServers format', () => {
    const configData = {
      mcpServers: {
        server1: { url: 'http://example1.com' },
        server2: { url: 'http://example2.com' }
      }
    };
    
    const removed = removeServerFromConfig(configData, '$.mcpServers', 'server1');
    
    expect(removed).toBe(true);
    expect(configData.mcpServers).toEqual({
      server2: { url: 'http://example2.com' }
    });
  });

  it('should return false for non-existent server', () => {
    const configData = {
      mcpServers: {
        server1: { command: 'test' }
      }
    };
    
    const removed = removeServerFromConfig(configData, '$.mcpServers', 'notfound');
    expect(removed).toBe(false);
  });

  it('should return false for invalid config structure', () => {
    const configData = {};
    
    const removed = removeServerFromConfig(configData, '$.mcpServers', 'server');
    expect(removed).toBe(false);
  });
});
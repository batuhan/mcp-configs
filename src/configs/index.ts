// MCP Config Manager - Simple API for managing MCP clients and servers

// Export main client management functions
export {
  getInstalledClients,
  addServerToClient,
  removeServerFromClient,
  getClientServers,
  type MCPClient,
  type MCPServer
} from './clients';

// Also export scan for discovering servers across all clients
export { scan } from './commands';
export { type ServerConfig, type ScanOptions } from './types';
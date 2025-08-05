#!/usr/bin/env tsx
/**
 * Basic usage examples for the MCP Config Manager library
 */

import { 
  scan, 
  view, 
  set, 
  remove, 
  alias, 
  sync, 
  asJson 
} from '../../src/configs';

async function main() {
  console.log('=== MCP Config Manager Examples ===\n');
  
  try {
    // Example 1: Scan for all MCP servers
    console.log('1. Scanning for MCP servers across all applications:');
    console.log('---------------------------------------------------');
    const scanResult = await scan({ format: 'table' });
    console.log(scanResult);
    console.log();
    
    // Example 2: View servers from a specific alias
    console.log('2. Viewing servers from VS Code configuration:');
    console.log('----------------------------------------------');
    try {
      const vscodeServers = await view('vscode', { format: 'pretty' });
      console.log(vscodeServers);
    } catch (error) {
      console.log('VS Code configuration not found or no servers configured');
    }
    console.log();
    
    // Example 3: Convert a command to JSON configuration
    console.log('3. Converting command to JSON configuration:');
    console.log('--------------------------------------------');
    const commandJson = asJson(
      'node',
      ['server.js', '--port', '3000'],
      { env: 'NODE_ENV=production,DEBUG=true' }
    );
    console.log('Command: node server.js --port 3000');
    console.log('JSON Config:');
    console.log(commandJson);
    console.log();
    
    // Example 4: Convert a URL to JSON configuration
    console.log('4. Converting URL to JSON configuration:');
    console.log('----------------------------------------');
    const urlJson = asJson(
      'https://api.example.com/mcp',
      undefined,
      { 
        headers: 'Authorization=Bearer token123,Content-Type=application/json' 
      }
    );
    console.log('URL: https://api.example.com/mcp');
    console.log('JSON Config:');
    console.log(urlJson);
    console.log();
    
    // Example 5: Create an alias for a custom config file
    console.log('5. Creating an alias for a custom configuration:');
    console.log('------------------------------------------------');
    const aliasResult = await alias(
      'my-custom-app',
      '~/my-app/mcp-config.json',
      '$.mcpServers'
    );
    console.log(aliasResult);
    console.log();
    
    // Example 6: Add a server to a configuration
    console.log('6. Adding a server to configuration:');
    console.log('------------------------------------');
    console.log('Note: This would modify your actual config files.');
    console.log('Example command that would be used:');
    console.log(`
await set(
  'my-custom-app',           // alias
  'example-server',           // server name
  'python',                   // command
  ['server.py', '--host', '0.0.0.0'],  // args
  { env: 'PYTHONPATH=/app' }  // options
);`);
    console.log();
    
    // Example 7: Synchronize configurations
    console.log('7. Synchronizing configurations:');
    console.log('--------------------------------');
    console.log('Note: This would modify your actual config files.');
    console.log('Example command that would be used:');
    console.log(`
await sync(
  ['vscode', 'cursor', 'claude-desktop'],
  {
    outputAlias: 'vscode',
    defaultChoice: 'first'
  }
);`);
    
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the examples
main().catch(console.error);
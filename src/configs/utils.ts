/**
 * Parses a comma-separated list of key=value pairs
 */
export function parseKeyValueOption(option: string): Record<string, string> {
  const result: Record<string, string> = {};
  
  if (!option) {
    return result;
  }
  
  const pairs = option.split(',');
  for (const pair of pairs) {
    const [key, ...valueParts] = pair.split('=');
    if (valueParts.length === 0) {
      throw new Error(`Invalid key-value pair: ${pair}`);
    }
    
    const trimmedKey = key.trim();
    const value = valueParts.join('=').trim();
    
    if (!trimmedKey) {
      throw new Error(`Invalid key in pair: ${pair}`);
    }
    
    result[trimmedKey] = value;
  }
  
  return result;
}

/**
 * Checks if two server configurations are identical
 */
export function areConfigsIdentical(
  config1: Record<string, any>,
  config2: Record<string, any>
): boolean {
  try {
    // Deep comparison via JSON serialization
    const json1 = JSON.stringify(config1, Object.keys(config1).sort());
    const json2 = JSON.stringify(config2, Object.keys(config2).sort());
    return json1 === json2;
  } catch {
    // If we can't serialize, consider them different
    return false;
  }
}

/**
 * Capitalizes the first letter of each word (title case)
 */
export function toTitleCase(str: string): string {
  return str.replace(/\w\S*/g, (txt) => {
    return txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase();
  });
}

/**
 * Checks if the output is going to a TTY (terminal)
 */
export function isTerminal(): boolean {
  return process.stdout.isTTY || false;
}

/**
 * Validates if a string is a valid URL
 */
export function isValidUrl(str: string): boolean {
  return str.startsWith('http://') || str.startsWith('https://');
}

/**
 * Splits a comma-separated list of aliases
 */
export function splitAliases(aliasInput: string): string[] {
  return aliasInput
    .split(',')
    .map(alias => alias.trim())
    .filter(alias => alias.length > 0);
}

/**
 * Creates a default server configuration
 */
export function createServerConfig(options: {
  url?: string;
  command?: string;
  args?: string[];
  headers?: Record<string, string>;
  env?: Record<string, string>;
}): Record<string, any> {
  const config: Record<string, any> = {};
  
  if (options.url) {
    config.url = options.url;
    if (options.headers && Object.keys(options.headers).length > 0) {
      config.headers = options.headers;
    }
  } else if (options.command) {
    config.command = options.command;
    if (options.args && options.args.length > 0) {
      config.args = options.args;
    }
  }
  
  if (options.env && Object.keys(options.env).length > 0) {
    config.env = options.env;
  }
  
  return config;
}
import { describe, it, expect } from 'vitest';
import { 
  parseKeyValueOption, 
  areConfigsIdentical, 
  toTitleCase,
  isValidUrl,
  splitAliases,
  createServerConfig
} from '../../src/configs/utils';

describe('parseKeyValueOption', () => {
  it('should parse simple key=value pairs', () => {
    const result = parseKeyValueOption('key1=value1,key2=value2');
    expect(result).toEqual({
      key1: 'value1',
      key2: 'value2'
    });
  });

  it('should handle values with equals signs', () => {
    const result = parseKeyValueOption('url=http://example.com?foo=bar');
    expect(result).toEqual({
      url: 'http://example.com?foo=bar'
    });
  });

  it('should trim whitespace', () => {
    const result = parseKeyValueOption(' key1 = value1 , key2 = value2 ');
    expect(result).toEqual({
      key1: 'value1',
      key2: 'value2'
    });
  });

  it('should return empty object for empty string', () => {
    const result = parseKeyValueOption('');
    expect(result).toEqual({});
  });

  it('should throw error for invalid pairs', () => {
    expect(() => parseKeyValueOption('invalid')).toThrow('Invalid key-value pair');
  });
});

describe('areConfigsIdentical', () => {
  it('should return true for identical configs', () => {
    const config1 = { command: 'test', args: ['a', 'b'] };
    const config2 = { command: 'test', args: ['a', 'b'] };
    expect(areConfigsIdentical(config1, config2)).toBe(true);
  });

  it('should return false for different configs', () => {
    const config1 = { command: 'test1' };
    const config2 = { command: 'test2' };
    expect(areConfigsIdentical(config1, config2)).toBe(false);
  });

  it('should handle nested objects', () => {
    const config1 = { env: { KEY: 'value' }, command: 'test' };
    const config2 = { env: { KEY: 'value' }, command: 'test' };
    expect(areConfigsIdentical(config1, config2)).toBe(true);
  });

  it('should handle different key orders', () => {
    const config1 = { a: 1, b: 2 };
    const config2 = { b: 2, a: 1 };
    expect(areConfigsIdentical(config1, config2)).toBe(true);
  });
});

describe('toTitleCase', () => {
  it('should capitalize first letter of each word', () => {
    expect(toTitleCase('hello world')).toBe('Hello World');
    expect(toTitleCase('vs code')).toBe('Vs Code');
    expect(toTitleCase('claude-desktop')).toBe('Claude-desktop');
  });
});

describe('isValidUrl', () => {
  it('should return true for valid URLs', () => {
    expect(isValidUrl('http://example.com')).toBe(true);
    expect(isValidUrl('https://example.com')).toBe(true);
  });

  it('should return false for non-URLs', () => {
    expect(isValidUrl('example.com')).toBe(false);
    expect(isValidUrl('/path/to/file')).toBe(false);
    expect(isValidUrl('command')).toBe(false);
  });
});

describe('splitAliases', () => {
  it('should split comma-separated aliases', () => {
    expect(splitAliases('alias1,alias2,alias3')).toEqual(['alias1', 'alias2', 'alias3']);
  });

  it('should trim whitespace', () => {
    expect(splitAliases(' alias1 , alias2 , alias3 ')).toEqual(['alias1', 'alias2', 'alias3']);
  });

  it('should filter empty strings', () => {
    expect(splitAliases('alias1,,alias2,')).toEqual(['alias1', 'alias2']);
  });

  it('should handle single alias', () => {
    expect(splitAliases('alias1')).toEqual(['alias1']);
  });
});

describe('createServerConfig', () => {
  it('should create URL-based config', () => {
    const config = createServerConfig({
      url: 'http://example.com',
      headers: { 'X-API-Key': 'secret' }
    });
    expect(config).toEqual({
      url: 'http://example.com',
      headers: { 'X-API-Key': 'secret' }
    });
  });

  it('should create command-based config', () => {
    const config = createServerConfig({
      command: 'node',
      args: ['server.js', '--port', '3000'],
      env: { NODE_ENV: 'production' }
    });
    expect(config).toEqual({
      command: 'node',
      args: ['server.js', '--port', '3000'],
      env: { NODE_ENV: 'production' }
    });
  });

  it('should omit empty properties', () => {
    const config = createServerConfig({
      command: 'node',
      args: [],
      env: {}
    });
    expect(config).toEqual({
      command: 'node'
    });
  });
});
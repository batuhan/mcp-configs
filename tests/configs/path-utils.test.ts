import { describe, it, expect } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { expandPath } from '../../src/configs/path-utils';

describe('expandPath', () => {
  it('should expand ~ to home directory', () => {
    const homeDir = os.homedir();
    expect(expandPath('~/test/file.json')).toBe(path.join(homeDir, 'test/file.json'));
    expect(expandPath('~')).toBe(homeDir);
  });

  it('should not modify paths without ~', () => {
    expect(expandPath('/absolute/path')).toBe('/absolute/path');
    expect(expandPath('./relative/path')).toBe('./relative/path');
    expect(expandPath('relative/path')).toBe('relative/path');
  });

  it('should only expand ~ at the beginning', () => {
    expect(expandPath('/path/with~tilde')).toBe('/path/with~tilde');
    expect(expandPath('path/~middle/tilde')).toBe('path/~middle/tilde');
  });
});
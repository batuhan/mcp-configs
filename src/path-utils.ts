import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs/promises';
import { DIR_PERMISSIONS } from './types';

/**
 * Expands the ~ in the path to the user's home directory
 */
export function expandPath(filePath: string): string {
  if (!filePath.startsWith('~')) {
    return filePath;
  }
  
  const homeDir = os.homedir();
  return path.join(homeDir, filePath.slice(1));
}

/**
 * Returns the path to the configs file
 */
export async function getConfigsFilePath(): Promise<string> {
  const homeDir = os.homedir();
  const configDir = path.join(homeDir, '.mcpt');
  
  try {
    await fs.mkdir(configDir, { recursive: true, mode: DIR_PERMISSIONS });
  } catch (error) {
    throw new Error(`Failed to create config directory: ${error}`);
  }
  
  return path.join(configDir, 'configs.json');
}
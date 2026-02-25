import * as crypto from 'crypto';
import { logger } from '../logger';

// AES-256-GCM encryption with envelope encryption pattern
const ALGORITHM = 'aes-256-gcm';
const KEY_VERSION = 'v1';

/**
 * Get master encryption key from environment or KMS
 */
function getMasterKey(): Buffer {
  const keyHex = process.env['ENCRYPTION_KEY'] || process.env['HELMASTER_KEY'];
  if (!keyHex) {
    throw new Error('ENCRYPTION_KEY environment variable not set');
  }
  return Buffer.from(keyHex, 'hex');
}

/**
 * Generate a data encryption key (DEK)
 */
function generateDEK(): Buffer {
  return crypto.randomBytes(32); // 256 bits
}

/**
 * Encrypt token - alias for encrypt function
 */
export function encryptToken(token: string): string {
  return encrypt(token);
}

/**
 * Encrypt data using envelope encryption
 * Returns: base64(encryptedDEK:iv:authTag:encryptedData)
 */
export function encrypt(plaintext: string): string {
  try {
    const masterKey = getMasterKey();
    const dek = generateDEK();
    
    // Encrypt the plaintext with DEK
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, dek, iv);
    
    let encrypted = cipher.update(plaintext, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    const authTag = cipher.getAuthTag();
    
    // Encrypt the DEK with master key
    const dekCipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);
    let encryptedDEK = dekCipher.update(dek);
    encryptedDEK = Buffer.concat([encryptedDEK, dekCipher.final()]);
    const dekAuthTag = dekCipher.getAuthTag();
    
    // Combine: encryptedDEK:dekAuthTag:iv:authTag:encryptedData
    const combined = Buffer.concat([
      encryptedDEK,
      dekAuthTag,
      iv,
      authTag,
      Buffer.from(encrypted, 'base64'),
    ]);
    
    return combined.toString('base64');
  } catch (error) {
    logger.error({ error }, 'Encryption failed');
    throw new Error('Encryption failed');
  }
}

/**
 * Decrypt data using envelope encryption
 */
export function decrypt(encryptedData: string): string {
  try {
    const masterKey = getMasterKey();
    const combined = Buffer.from(encryptedData, 'base64');
    
    // Extract components
    let offset = 0;
    const encryptedDEK = combined.subarray(offset, offset + 32);
    offset += 32;
    const dekAuthTag = combined.subarray(offset, offset + 16);
    offset += 16;
    const iv = combined.subarray(offset, offset + 16);
    offset += 16;
    const authTag = combined.subarray(offset, offset + 16);
    offset += 16;
    const ciphertext = combined.subarray(offset);
    
    // Decrypt DEK with master key
    const dekDecipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
    dekDecipher.setAuthTag(dekAuthTag);
    let dek = dekDecipher.update(encryptedDEK);
    dek = Buffer.concat([dek, dekDecipher.final()]);
    
    // Decrypt data with DEK
    const decipher = crypto.createDecipheriv(ALGORITHM, dek, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(ciphertext, undefined, 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    logger.error({ error }, 'Decryption failed');
    throw new Error('Decryption failed');
  }
}

/**
 * Hash data (one-way) for audit trails
 */
export function hash(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Generate secure random token
 */
export function generateToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Mask sensitive data for display
 */
export function maskSensitive(data: string, visibleChars: number = 4): string {
  if (data.length <= visibleChars) {
    return '***';
  }
  const visible = data.slice(-visibleChars);
  return `***${visible}`;
}

/**
 * Get current key version
 */
export function getKeyVersion(): string {
  return KEY_VERSION;
}


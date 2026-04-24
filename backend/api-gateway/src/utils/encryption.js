import crypto from 'crypto';
import { config } from '../config/env.js';

function parseKey(raw) {
  if (!raw) throw new Error('ENCRYPTION_KEY is required');

  // 64 hex chars => 32 bytes
  const isHex = /^[0-9a-fA-F]+$/.test(raw);
  if (isHex && raw.length === 64) return Buffer.from(raw, 'hex');

  // Try base64
  try {
    const asBase64 = Buffer.from(raw, 'base64');
    if (asBase64.length === 32) return asBase64;
  } catch {
    // ignore
  }

  // Unsafe fallback: UTF-8 (only for local dev). Pad/trim to 32 bytes.
  const utf8 = Buffer.from(raw, 'utf8');
  if (utf8.length >= 32) return utf8.subarray(0, 32);
  return Buffer.concat([utf8, Buffer.alloc(32 - utf8.length, 0)]);
}

const KEY = parseKey(config.ENCRYPTION_KEY);

export function encryptText(plaintext) {
  const iv = crypto.randomBytes(12); // GCM recommended IV size
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Store tag + ciphertext together
  return { iv, ciphertext: Buffer.concat([tag, encrypted]) };
}

export function decryptText(ciphertextWithTag, iv) {
  const ciphertext = Buffer.isBuffer(ciphertextWithTag)
    ? ciphertextWithTag
    : Buffer.from(ciphertextWithTag);
  const ivBuf = Buffer.isBuffer(iv) ? iv : Buffer.from(iv);

  if (ciphertext.length < 17) throw new Error('Invalid ciphertext');
  const tag = ciphertext.subarray(0, 16);
  const enc = ciphertext.subarray(16);

  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, ivBuf);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(enc), decipher.final()]);
  return decrypted.toString('utf8');
}


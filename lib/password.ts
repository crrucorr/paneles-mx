/**
 * Helpers para hashear y verificar contraseñas (solo server-side).
 * Usa crypto.scrypt de Node.
 */
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

const SALT_LEN = 16;
const KEY_LEN = 32;
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 };

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LEN).toString("hex");
  const hash = scryptSync(password, salt, KEY_LEN, SCRYPT_OPTS).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const key = scryptSync(password, salt, KEY_LEN, SCRYPT_OPTS);
  const hashBuf = Buffer.from(hash, "hex");
  return key.length === hashBuf.length && timingSafeEqual(key, hashBuf);
}

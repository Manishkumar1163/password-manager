/**
 * Cryptography functions for zero-knowledge password manager
 * Uses Web Crypto API (browser built-in cryptography)
 */

/**
 * Generate a random salt
 */
export function generateSalt() {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return arrayBufferToBase64(salt);
}


/**
 * Derive encryption key from master password using PBKDF2
 */
export async function deriveMasterKey(masterPassword, salt) {

  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(masterPassword);
  const saltBuffer = base64ToArrayBuffer(salt);

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    passwordBuffer,
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: 100000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt","decrypt"]
  );

  const exportedKey = await crypto.subtle.exportKey("raw", key);

  return new Uint8Array(exportedKey);
}


/**
 * Hash master password for authentication
 */
export async function hashMasterPassword(masterPassword) {

  const encoder = new TextEncoder();
  const data = encoder.encode(masterPassword);

  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    data
  );

  return arrayBufferToBase64(hashBuffer);
}


/**
 * Encrypt vault data
 */
export async function encryptVault(vaultData, masterKey, userEmail) {

  try {

    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify(vaultData));

    const iv = crypto.getRandomValues(new Uint8Array(12));

    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      masterKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );

    const encryptedData = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
        additionalData: encoder.encode(userEmail),
        tagLength: 128
      },
      cryptoKey,
      data
    );

    const combined = new Uint8Array(iv.length + encryptedData.byteLength);

    combined.set(iv,0);
    combined.set(new Uint8Array(encryptedData), iv.length);

    return arrayBufferToBase64(combined);

  } catch(error) {

    console.error("Encryption failed:", error);
    throw new Error("Failed to encrypt vault");

  }

}


/**
 * Decrypt vault data
 */
export async function decryptVault(encryptedBase64, masterKey, userEmail) {

  try {

    const combined = base64ToArrayBuffer(encryptedBase64);

    const iv = combined.slice(0,12);
    const encryptedData = combined.slice(12);

    const encoder = new TextEncoder();

    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      masterKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const decryptedData = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
        additionalData: encoder.encode(userEmail),
        tagLength: 128
      },
      cryptoKey,
      encryptedData
    );

    const decoder = new TextDecoder();
    const json = decoder.decode(decryptedData);

    return JSON.parse(json);

  } catch(error) {

    console.error("Decryption failed:", error);

    throw new Error(
      "Failed to decrypt vault - incorrect password or corrupted data"
    );

  }

}


/**
 * Generate secure random password
 */
export function generatePassword(options = {}) {

  const {
    length = 16,
    useUppercase = true,
    useLowercase = true,
    useNumbers = true,
    useSymbols = true
  } = options;

  let charset = "";

  if(useLowercase) charset += "abcdefghijklmnopqrstuvwxyz";
  if(useUppercase) charset += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if(useNumbers) charset += "0123456789";
  if(useSymbols) charset += "!@#$%^&*()_+-=[]{}|;:,.<>?";

  if(charset.length === 0)
    charset = "abcdefghijklmnopqrstuvwxyz";

  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);

  const password = [];

  for(let i=0;i<length;i++){
    password.push(
      charset[randomValues[i] % charset.length]
    );
  }

  return password.join("");
}


/**
 * Password strength calculator
 */
export function calculatePasswordStrength(password) {

  if(!password)
    return { score:0, label:"None" };

  let score = 0;

  if(password.length >= 8) score++;
  if(password.length >= 12) score++;
  if(password.length >= 16) score++;

  if(/[a-z]/.test(password)) score++;
  if(/[A-Z]/.test(password)) score++;
  if(/[0-9]/.test(password)) score++;
  if(/[^a-zA-Z0-9]/.test(password)) score++;

  score = Math.min(4,score);

  const labels = [
    "Very Weak",
    "Weak",
    "Fair",
    "Good",
    "Strong"
  ];

  return { score, label:labels[score] };

}


/**
 * Helper: ArrayBuffer → Base64
 */
function arrayBufferToBase64(buffer){

  const bytes = new Uint8Array(buffer);

  let binary = "";

  for(let i=0;i<bytes.length;i++){
    binary += String.fromCharCode(bytes[i]);
  }

  return btoa(binary);
}


/**
 * Helper: Base64 → ArrayBuffer
 */
function base64ToArrayBuffer(base64){

  const binary = atob(base64);

  const bytes = new Uint8Array(binary.length);

  for(let i=0;i<binary.length;i++){
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}
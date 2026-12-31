// UTF-8 safe base64. Plain btoa/atob break on non-Latin1 characters.
export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function decodeBase64(b64: string): string {
  // Accept URL-safe base64 (- and _) and missing padding, as in JWT segments.
  let clean = b64.trim().replace(/-/g, "+").replace(/_/g, "/");
  if (!clean) return "";
  clean = clean.replace(/\s+/g, "");
  if (clean.length % 4) clean += "=".repeat(4 - (clean.length % 4));
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

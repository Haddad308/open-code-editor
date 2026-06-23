function sanitize(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "");
}

function toBase64(data: ArrayBuffer): string {
  const bytes = new Uint8Array(data);
  let binary = "";
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export async function putUpload(db: D1Database, filename: string, data: ArrayBuffer, contentType: string): Promise<string> {
  const b64 = toBase64(data);
  await db.prepare("INSERT OR REPLACE INTO uploads (filename, data, content_type) VALUES (?, ?, ?)")
    .bind(filename, b64, contentType).run();
  return `/api/uploads/${filename}`;
}

export async function getUpload(db: D1Database, filename: string): Promise<{ data: ArrayBuffer; contentType: string } | null> {
  const safe = sanitize(filename);
  const row = await db.prepare("SELECT data, content_type FROM uploads WHERE filename = ?")
    .bind(safe).first<{ data: string; content_type: string }>();
  if (!row) return null;
  return { data: fromBase64(row.data), contentType: row.content_type };
}

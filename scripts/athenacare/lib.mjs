// Shared helpers for the agent-tester scripts. Node 22 or newer (global fetch, FormData, Blob).
// The reset token is read from ATHENA_TEST_SUPPORT_TOKEN and is never printed, logged or written.
import { createHash } from "node:crypto";
import zlib from "node:zlib";

export const API = (process.env.ATHENA_API_URL ?? "https://care-dev.athenaos.in").replace(/\/$/, "") + "/v1";
export const CODE = "123456";
export const TEST_PHONES = Array.from({ length: 20 }, (_, i) => "+9190000000" + String(i + 1).padStart(2, "0"));
export const DOCTOR_PHONES = Array.from({ length: 20 }, (_, i) => "+9190000001" + String(i + 1).padStart(2, "0"));
export const label = phone => "TA-" + String(TEST_PHONES.indexOf(phone) + 1).padStart(2, "0");
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function supportToken() {
  const token = process.env.ATHENA_TEST_SUPPORT_TOKEN?.trim();
  if (!token) throw new Error("Set ATHENA_TEST_SUPPORT_TOKEN in the environment (never in a file).");
  return token;
}

/** One API call. Returns status, parsed body, request_id and when it was sent; never the request's headers. */
export async function call(method, path, { body, form, token, headers = {}, support = false } = {}) {
  const h = new Headers(headers);
  if (token) h.set("Authorization", "Bearer " + token);
  if (support) h.set("X-Test-Support-Token", supportToken());
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { h.set("Content-Type", "application/json"); payload = JSON.stringify(body); }
  const at = new Date().toISOString();
  const response = await fetch(API + path, { method, headers: h, body: payload });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text.slice(0, 300); }
  return {
    method, path, at, status: response.status, data,
    request_id: response.headers.get("X-Request-Id") ?? data?.request_id ?? null,
    retry_after: response.headers.get("Retry-After"),
  };
}

export const requestCode = (mode, phone) => call("POST", `/auth/${mode}/request`, { body: { phone } });
export const verifyCode = (mode, challenge_id, code, name) =>
  call("POST", `/auth/${mode}/verify`, { body: { challenge_id, code, ...(mode === "register" ? { name } : {}) } });

/** Deletes test accounts. `phones` = list of test numbers, or "all". */
export async function reset(phones) {
  if (phones !== "all" && !phones.every(p => TEST_PHONES.includes(p))) throw new Error("Only test numbers can be reset.");
  return call("POST", "/dev/test-accounts/reset", { support: true, body: phones === "all" ? { all: true } : { phones } });
}

/** Registers a test number with the fixed code. Waits out the 30-second code gap if the server asks. */
export async function register(phone, name) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const req = await requestCode("register", phone);
    if (req.status === 429 && req.retry_after) { await sleep((Number(req.retry_after) + 1) * 1000); continue; }
    if (req.status !== 200) throw Object.assign(new Error(`${label(phone)}: code request answered ${req.status}`), { evidence: req });
    const ver = await verifyCode("register", req.data.challenge_id, CODE, name);
    if (ver.status !== 201) throw Object.assign(new Error(`${label(phone)}: verify answered ${ver.status}`), { evidence: ver });
    return ver.data;
  }
  throw new Error(`${label(phone)}: still rate limited after waiting`);
}

/**
 * A small, valid one-page PDF. `lines` is a string or a list of lines (plain ASCII); the first is the heading.
 * With `password`, the PDF is encrypted (Standard security handler, revision 2, RC4 40-bit) and needs that
 * password to open, like the reports Indian laboratories often send.
 */
export function pdf(lines, { password } = {}) {
  const list = (Array.isArray(lines) ? lines : [lines]).map(l => l.replace(/[()\\]/g, ""));
  const content = ["BT", "/F1 16 Tf 72 770 Td", `(${list[0]}) Tj`, "/F1 11 Tf",
    ...list.slice(1).flatMap(l => ["0 -22 Td", `(${l}) Tj`]), "ET"].join("\n");
  const id = createHash("md5").update(list.join("|") + (password ?? "")).digest();
  let stream = Buffer.from(content, "latin1"), encrypt = null;
  if (password) {
    const key = rc4Key(password, id);
    stream = rc4(objectKey(key.key, 4), stream);
    encrypt = `<< /Filter /Standard /V 1 /R 2 /O <${key.O.toString("hex")}> /U <${key.U.toString("hex")}> /P ${key.P} >>`;
  }
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    [`<< /Length ${stream.length} >>\nstream\n`, stream, "\nendstream"],
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ...(encrypt ? [encrypt] : []),
  ];
  const parts = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  let length = parts[0].length;
  const push = b => { const buf = Buffer.isBuffer(b) ? b : Buffer.from(b, "latin1"); parts.push(buf); length += buf.length; };
  const offsets = objects.map((object, i) => {
    const at = length;
    push(`${i + 1} 0 obj\n`);
    (Array.isArray(object) ? object : [object]).forEach(push);
    push("\nendobj\n");
    return at;
  });
  const xref = length;
  push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.map(o => String(o).padStart(10, "0") + " 00000 n \n").join(""));
  const idHex = id.toString("hex");
  push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R${encrypt ? ` /Encrypt ${objects.length} 0 R` : ""} /ID [<${idHex}> <${idHex}>] >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(parts);
}

const PAD = Buffer.from("28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a", "hex");
const padded = pw => Buffer.concat([Buffer.from(pw, "latin1"), PAD]).subarray(0, 32);
function rc4(key, data) {
  const s = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; }
  const out = Buffer.alloc(data.length);
  for (let k = 0, i = 0, j = 0; k < data.length; k++) {
    i = (i + 1) & 255; j = (j + s[i]) & 255; [s[i], s[j]] = [s[j], s[i]];
    out[k] = data[k] ^ s[(s[i] + s[j]) & 255];
  }
  return out;
}
// PDF 1.7 section 7.6.3, algorithms 2 to 4, revision 2. The owner password equals the user password here.
function rc4Key(password, id) {
  const P = -44;
  const ownerKey = createHash("md5").update(padded(password)).digest().subarray(0, 5);
  const O = rc4(ownerKey, padded(password));
  const p = Buffer.alloc(4); p.writeInt32LE(P);
  const key = createHash("md5").update(Buffer.concat([padded(password), O, p, id])).digest().subarray(0, 5);
  return { key, O, U: rc4(key, PAD), P };
}
function objectKey(key, number, generation = 0) {
  const n = Buffer.from([number & 255, (number >> 8) & 255, (number >> 16) & 255, generation & 255, (generation >> 8) & 255]);
  return createHash("md5").update(Buffer.concat([key, n])).digest().subarray(0, Math.min(key.length + 5, 16));
}

/** A greyscale PNG. `shade(x, y)` returns 0-255. */
export function png(width, height, shade) {
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0;
    for (let x = 0; x < width; x++) raw[y * (width + 1) + 1 + x] = Math.max(0, Math.min(255, Math.round(shade(x, y))));
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 0; header[10] = 0; header[11] = 0; header[12] = 0;
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

/** An ultrasound-like picture: a speckled fan with a dark sac and a small bright shape inside. */
export function ultrasound(width = 640, height = 480, seed = 7) {
  let state = seed;
  const random = () => { state = (state * 1103515245 + 12345) & 0x7fffffff; return state / 0x7fffffff; };
  const cx = width / 2, top = 20;
  return png(width, height, (x, y) => {
    const dx = x - cx, dy = y - top, r = Math.hypot(dx, dy), angle = Math.atan2(dx, dy);
    if (dy < 0 || Math.abs(angle) > 0.62 || r > height - 40) return 8 + random() * 6;
    const sac = Math.hypot((x - cx) / 120, (y - 250) / 80);
    const baby = Math.hypot((x - cx - 15) / 38, (y - 255) / 24);
    const speckle = 70 + random() * 90 - r * 0.08;
    if (baby < 1) return 190 + random() * 50;
    if (sac < 1) return 18 + random() * 20;
    if (sac < 1.12) return 210 + random() * 40;
    return speckle;
  });
}

const mime = name => name.endsWith(".pdf") ? "application/pdf" : name.endsWith(".png") ? "image/png" : "image/jpeg";

export function upload(token, name, bytes) {
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mime(name) }), name);
  return call("POST", "/passport", { token, form, headers: { "Idempotency-Key": crypto.randomUUID() } });
}

/** Polls a document until it stops processing, or the time runs out. */
export async function settle(token, id, timeoutMs = 60_000) {
  const until = Date.now() + timeoutMs;
  let last;
  while (Date.now() < until) {
    last = await call("GET", "/passport/" + encodeURIComponent(id), { token });
    if (last.status !== 200 || !["queued", "extracting"].includes(last.data?.status)) return last;
    await sleep(1000);
  }
  return last;
}

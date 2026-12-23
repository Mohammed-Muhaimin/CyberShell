import bcrypt from 'bcryptjs';
import EXIF from 'exif-js';

export interface ClientToolResult {
  output: string;
  downloadUrl?: string;
  downloadName?: string;
  previewImageUrl?: string;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Buffer(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer as BufferSource);
  return bytesToHex(digest);
}

async function shaHashText(text: string, algo: 'SHA-1' | 'SHA-256' | 'SHA-512'): Promise<string> {
  const digest = await crypto.subtle.digest(algo, encoder.encode(text));
  return bytesToHex(digest);
}

function formatJson(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}

// Helper: parse IPv4 / IPv6 type (mirrors Python ipaddress module)
function checkIpType(ipStr: string): string {
  const ip = ipStr.trim();
  // IPv4 check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((o) => o < 0 || o > 255)) return 'invalid';
    const [a, b] = octets;
    if (a === 127) return 'loopback';
    if (a >= 224 && a <= 239) return 'multicast';
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254)) {
      return 'private';
    }
    return 'public';
  }
  // Basic IPv6 check
  if (ip.includes(':')) {
    const normalized = ip.toLowerCase();
    if (!/^[0-9a-f:]+$/i.test(normalized)) return 'invalid';
    if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return 'loopback';
    if (normalized.startsWith('ff')) return 'multicast';
    if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80')) {
      return 'private';
    }
    return 'public';
  }
  return 'invalid';
}

// Helper: estimate crack time for password strength checker
function estimateCrackTime(entropyBits: number): string {
  const guesses = Math.pow(2, entropyBits);
  const seconds = guesses / 10; // 10 guesses/sec online_no_throttling_10_per_second
  if (seconds < 1) return 'less than a second';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
  const years = seconds / 31536000;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1e6) return `${Math.round(years / 1000)}k years`;
  if (years < 1e9) return `${Math.round(years / 1e6)}M years`;
  return 'centuries';
}

// Helper: load File as Image for Canvas LSB steganography
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file.'));
    };
    img.src = url;
  });
}

// Helper: read EXIF tags via Promise
function readExifTags(file: File): Promise<Record<string, any>> {
  return new Promise((resolve) => {
    EXIF.getData(file as any, function (this: any) {
      resolve(EXIF.getAllTags(this) || {});
    });
  });
}

// Helper: get text from uploaded file OR form field
async function getContentText(file: File | null, fallbackText: string): Promise<string> {
  if (file) {
    return await file.text();
  }
  return fallbackText || '';
}

// Helper: get bytes from uploaded file OR form field
async function getContentBytes(file: File | null, fallbackText: string): Promise<Uint8Array> {
  if (file) {
    return new Uint8Array(await file.arrayBuffer());
  }
  return encoder.encode(fallbackText || '');
}

export async function runClientTool(
  toolId: string,
  data: Record<string, any>,
  files: File[]
): Promise<ClientToolResult> {
  const file = files[0] || null;

  switch (toolId) {
    // 1. Caesar Cipher
    case 'tool_1': {
      const text = String(data.text || '');
      const shift = parseInt(String(data.shift ?? ''), 10);
      const mode = String(data.mode || 'encrypt');
      if (Number.isNaN(shift)) return { output: formatJson({ error: 'Shift must be an integer' }) };
      if (mode !== 'encrypt' && mode !== 'decrypt') {
        return { output: formatJson({ error: "Mode must be 'encrypt' or 'decrypt'" }) };
      }
      const eff = mode === 'decrypt' ? -shift : shift;
      let result = '';
      for (const ch of text) {
        const code = ch.charCodeAt(0);
        if (code >= 65 && code <= 90) {
          result += String.fromCharCode((((code - 65 + eff) % 26) + 26) % 26 + 65);
        } else if (code >= 97 && code <= 122) {
          result += String.fromCharCode((((code - 97 + eff) % 26) + 26) % 26 + 97);
        } else {
          result += ch;
        }
      }
      return { output: `Mode: ${mode}\nShift: ${shift}\n\nResult:\n${result}` };
    }

    // 2. Base64 Encode/Decode (UTF-8 safe)
    case 'tool_2': {
      const text = String(data.text || '');
      const mode = String(data.mode || 'encode');
      try {
        if (mode === 'encode') {
          return { output: `Encoded (Base64):\n${bytesToBase64(encoder.encode(text))}` };
        }
        return { output: `Decoded:\n${decoder.decode(base64ToBytes(text))}` };
      } catch (e: any) {
        return { output: formatJson({ error: `Base64 operation failed: ${e.message}` }) };
      }
    }

    // 3. SHA-256 Hash Generator
    case 'tool_3': {
      const text = String(data.text || '');
      const hash = await shaHashText(text, 'SHA-256');
      return { output: `SHA-256 Hash:\n${hash}` };
    }

    // 4. Password Strength Checker (zxcvbn-style score 0-4)
    case 'tool_4': {
      const password = String(data.password || '');
      const suggestions: string[] = [];
      let warning = '';

      let charset = 0;
      const hasLower = /[a-z]/.test(password);
      const hasUpper = /[A-Z]/.test(password);
      const hasDigit = /[0-9]/.test(password);
      const hasSpecial = /[^a-zA-Z0-9]/.test(password);
      if (hasLower) charset += 26;
      if (hasUpper) charset += 26;
      if (hasDigit) charset += 10;
      if (hasSpecial) charset += 32;

      const commonPasswords = new Set([
        'password', 'password123', '123456', '12345678', 'qwerty', 'admin', 'letmein', 'welcome', 'abc123',
      ]);
      let entropy = password.length * Math.log2(Math.max(charset, 1));
      if (commonPasswords.has(password.toLowerCase())) {
        entropy = Math.min(entropy, 12);
        warning = 'This is a very common password.';
      }
      if (/(.)\1{2,}/.test(password)) {
        entropy *= 0.8;
        suggestions.push('Avoid repeated characters.');
      }
      if (password.length < 8) suggestions.push('Use at least 8–12+ characters.');
      if (!hasUpper) suggestions.push('Add uppercase letters.');
      if (!hasLower) suggestions.push('Add lowercase letters.');
      if (!hasDigit) suggestions.push('Add numbers.');
      if (!hasSpecial) suggestions.push('Add special characters.');

      let score = 0;
      if (entropy >= 80) score = 4;
      else if (entropy >= 60) score = 3;
      else if (entropy >= 40) score = 2;
      else if (entropy >= 25) score = 1;

      const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
      return {
        output: formatJson({
          score,
          rating: labels[score],
          entropy_bits: Number(entropy.toFixed(1)),
          crack_time: estimateCrackTime(entropy),
          feedback: { warning, suggestions },
        }),
      };
    }

    // 5. File Integrity Verifier
    case 'tool_5': {
      const knownHash = String(data.known_hash || '').trim().toLowerCase();
      const bytes = await getContentBytes(file, String(data.file_content || ''));
      if (bytes.length === 0 && !file) {
        return { output: formatJson({ error: 'Upload a file or paste content to verify.' }) };
      }
      const computed = await sha256Buffer(bytes);
      const match = computed === knownHash;
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          computed_hash: computed,
          known_hash: knownHash,
          match,
          status: match ? 'VERIFIED - Integrity intact' : 'MISMATCH - Content altered or hash wrong',
        }),
      };
    }

    // 6. XOR Cipher
    case 'tool_6': {
      const text = String(data.text || '');
      const key = parseInt(String(data.key ?? ''), 10);
      const mode = String(data.mode || 'encode');
      if (Number.isNaN(key) || key < 0) {
        return { output: formatJson({ error: 'Key must be a non-negative integer' }) };
      }
      if (!text) return { output: formatJson({ error: 'Input text cannot be empty' }) };
      let result = '';
      for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ key);
      }
      return { output: `Mode: ${mode}\nKey: ${key}\n\nResult:\n${result}` };
    }

    // 7. Substitution Cipher
    case 'tool_7': {
      const text = String(data.text || '');
      const useCustom = Boolean(data.custom_map_enabled);
      const customMapStr = String(data.custom_map || '');
      let map: Record<string, string> = {};
      let mapInfo = 'random';

      if (useCustom && customMapStr.trim()) {
        for (const pair of customMapStr.split(',')) {
          const idx = pair.indexOf(':');
          if (idx > 0) {
            const k = pair.slice(0, idx).trim().toLowerCase();
            const v = pair.slice(idx + 1).trim();
            if (k && v) map[k] = v;
          }
        }
        mapInfo = 'custom';
      } else {
        const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
        const shuffled = [...alphabet];
        const rnd = new Uint32Array(alphabet.length);
        crypto.getRandomValues(rnd);
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = rnd[i] % (i + 1);
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        alphabet.forEach((ch, idx) => {
          map[ch] = shuffled[idx];
        });
      }

      const encrypted = Array.from(text)
        .map((c) => map[c.toLowerCase()] ?? c)
        .join('');
      return {
        output: `Map Type: ${mapInfo}\nEncrypted Text:\n${encrypted}\n\nMapping:\n${Object.entries(map)
          .map(([k, v]) => `${k} -> ${v}`)
          .join(', ')}`,
      };
    }

    // 8. Hash Password (hashlib)
    case 'tool_8': {
      const password = String(data.password || '');
      const algo = String(data.algorithm || 'sha256').toLowerCase();
      if (algo !== 'sha256' && algo !== 'sha512') {
        return { output: formatJson({ error: "Algorithm must be 'sha256' or 'sha512'" }) };
      }
      const hash = await shaHashText(password, algo === 'sha512' ? 'SHA-512' : 'SHA-256');
      return { output: `${algo.toUpperCase()} Hash:\n${hash}` };
    }

    // 9. Salted Hash with bcrypt (REAL bcrypt via bcryptjs!)
    case 'tool_9': {
      const password = String(data.password || '');
      const rounds = parseInt(String(data.rounds ?? 10), 10);
      if (Number.isNaN(rounds) || rounds < 4 || rounds > 14) {
        return {
          output: formatJson({
            error: 'For browser responsiveness, rounds must be between 4 and 14 (default 10).',
          }),
        };
      }
      const salt = await bcrypt.genSalt(rounds);
      const hash = await bcrypt.hash(password, salt);
      return { output: `bcrypt Hash (rounds=${rounds}):\n${hash}` };
    }

    // 10. Random Password Generator (CSPRNG via crypto.getRandomValues)
    case 'tool_10': {
      const length = parseInt(String(data.length ?? 16), 10);
      if (Number.isNaN(length) || length < 1 || length > 256) {
        return { output: formatJson({ error: 'Password length must be between 1 and 256' }) };
      }
      let chars = '';
      if (data.include_lowercase !== false) chars += 'abcdefghijklmnopqrstuvwxyz';
      if (data.include_uppercase !== false) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (data.include_numbers !== false) chars += '0123456789';
      if (data.include_special !== false) chars += '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
      if (!chars) {
        return { output: formatJson({ error: 'Select at least one character type.' }) };
      }
      const rnd = new Uint32Array(length);
      crypto.getRandomValues(rnd);
      const password = Array.from(rnd, (n) => chars[n % chars.length]).join('');
      return { output: `Generated Password (${length} chars):\n${password}` };
    }

    // 13. IP Type Checker
    case 'tool_13': {
      const ip = String(data.ip_address || '').trim();
      const type = checkIpType(ip);
      return { output: formatJson({ ip_address: ip, type }) };
    }

    // 23. XSS Sanitizer (html.escape parity)
    case 'tool_23': {
      const raw = String(data.input_str || '');
      const escaped = raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
      return { output: `Sanitized Output:\n${escaped}` };
    }

    // 26. Brute-force Cracker (SHA-256 wordlist cracker)
    case 'tool_26': {
      const targetHash = String(data.target_hash || '').trim().toLowerCase();
      const maxAttempts = Math.min(Math.max(parseInt(String(data.max_attempts ?? 10000), 10) || 10000, 1), 100000);
      const rawWords = await getContentText(file, String(data.wordlist || ''));
      const words = rawWords
        .split(/\r?\n|,/)
        .map((w) => w.trim())
        .filter(Boolean);
      if (!targetHash || words.length === 0) {
        return { output: formatJson({ error: 'Provide a target SHA-256 hash and a wordlist (text or file).' }) };
      }
      let attempts = 0;
      for (const word of words) {
        if (attempts >= maxAttempts) break;
        attempts++;
        const hash = await shaHashText(word, 'SHA-256');
        if (hash === targetHash) {
          return {
            output: formatJson({
              cracked: true,
              password: word,
              attempts,
              target_hash: targetHash,
            }),
          };
        }
      }
      return {
        output: formatJson({
          cracked: false,
          attempts,
          message: 'Password not found in provided wordlist within attempt limit.',
        }),
      };
    }

    // 30. Input Validator
    case 'tool_30': {
      const inputStr = String(data.input_str || '');
      const lower = inputStr.toLowerCase();
      const sqlKeywords = ['select', 'insert', 'update', 'delete', 'drop', 'union'];
      const xssPatterns = ['<script>', 'javascript:', 'onerror='];
      const containsSql = sqlKeywords.some((k) => lower.includes(k));
      const containsXss = xssPatterns.some((p) => lower.includes(p));
      return {
        output: formatJson({
          length: inputStr.length,
          contains_sql: containsSql,
          contains_xss: containsXss,
          is_safe: !(containsSql || containsXss),
        }),
      };
    }

    // 31. Suspicious File Extensions Detector
    case 'tool_31': {
      const suspicious = ['.exe', '.bat', '.scr', '.dll', '.ps1', '.sh'];
      const names = files.length > 0
        ? files.map((f) => f.name)
        : String(data.file_path || '')
            .split(/\r?\n|,/)
            .map((s) => s.trim())
            .filter(Boolean);
      const flagged = names.filter((n) => suspicious.some((ext) => n.toLowerCase().endsWith(ext)));
      return {
        output: formatJson({
          checked_count: names.length,
          suspicious_count: flagged.length,
          suspicious_files: flagged,
        }),
      };
    }

    // 32. Executable Scanner
    case 'tool_32': {
      const execExts = ['.exe', '.dll', '.bat', '.cmd', '.sh', '.bin', '.elf', '.app', '.msi', '.ps1', '.run'];
      const results: Array<{ file: string; executable: boolean; reason: string }> = [];
      if (files.length > 0) {
        for (const f of files) {
          const slice = new Uint8Array(await f.slice(0, 4).arrayBuffer());
          const isMZ = slice[0] === 0x4d && slice[1] === 0x5a;
          const isELF = slice[0] === 0x7f && slice[1] === 0x45 && slice[2] === 0x4c && slice[3] === 0x46;
          const isShebang = slice[0] === 0x23 && slice[1] === 0x21;
          const isExt = execExts.some((e) => f.name.toLowerCase().endsWith(e));
          const reasons: string[] = [];
          if (isMZ) reasons.push('PE/MZ magic bytes');
          if (isELF) reasons.push('ELF magic bytes');
          if (isShebang) reasons.push('Shebang script (#!)');
          if (isExt) reasons.push('Executable extension');
          results.push({
            file: f.name,
            executable: reasons.length > 0,
            reason: reasons.join(', ') || 'No executable signature',
          });
        }
      } else {
        const names = String(data.file_path || '')
          .split(/\r?\n|,/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const n of names) {
          const isExt = execExts.some((e) => n.toLowerCase().endsWith(e));
          results.push({
            file: n,
            executable: isExt,
            reason: isExt ? 'Executable extension' : 'Non-executable extension',
          });
        }
      }
      return { output: formatJson({ scanned: results.length, executables: results.filter((r) => r.executable), details: results }) };
    }

    // 33. String Extractor from Files
    case 'tool_33': {
      const minLen = Math.max(parseInt(String(data.min_len ?? 4), 10) || 4, 1);
      const bytes = await getContentBytes(file, String(data.file_content || ''));
      const found: string[] = [];
      let current = '';
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        if (b >= 32 && b <= 126) {
          current += String.fromCharCode(b);
        } else {
          if (current.length >= minLen) found.push(current);
          current = '';
        }
      }
      if (current.length >= minLen) found.push(current);
      const display = found.slice(0, 500);
      return {
        output: `Extracted ${found.length} printable string(s) (min_len=${minLen})${
          found.length > 500 ? ' [showing first 500]' : ''
        }:\n\n${display.join('\n')}`,
      };
    }

    // 34. Hash Signature Comparator
    case 'tool_34': {
      const bytes = await getContentBytes(file, String(data.file_content || ''));
      const knownRaw = Array.isArray(data.known_hashes)
        ? data.known_hashes
        : String(data.known_hashes || '').split(',');
      const known = knownRaw.map((h: string) => h.trim().toLowerCase()).filter(Boolean);
      const fileHash = await sha256Buffer(bytes);
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          file_hash: fileHash,
          matches: known.includes(fileHash),
          known_hashes: known,
        }),
      };
    }

    // 35. Keylogger Detector
    case 'tool_35': {
      const content = await getContentText(file, String(data.file_content || ''));
      const patterns = [
        'keyboard\\.hook',
        'keylog',
        'keystroke',
        'GetAsyncKeyState',
        'SetWindowsHookEx',
      ];
      const matches = patterns.filter((p) => new RegExp(p, 'i').test(content));
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          suspicious: matches.length > 0,
          matched_patterns: matches,
        }),
      };
    }

    // 36. Obfuscated Code Scanner
    case 'tool_36': {
      const content = await getContentText(file, String(data.file_content || ''));
      const indicators: Record<string, RegExp> = {
        base64: /base64\.b64decode/,
        exec: /exec\(/,
        eval: /eval\(/,
        hex: /\\x[0-9a-f]{2}/i,
        long_strings: /"""[\s\S]*?"""|'''[\s\S]*?'''/,
      };
      const results: Record<string, boolean> = {};
      for (const [name, rx] of Object.entries(indicators)) {
        results[name] = rx.test(content);
      }
      return { output: formatJson({ source: file ? file.name : 'pasted content', indicators: results }) };
    }

    // 37. Malware Sample Checker
    case 'tool_37': {
      const bytes = await getContentBytes(file, String(data.file_content || ''));
      const dbRaw = Array.isArray(data.hash_db)
        ? data.hash_db
        : String(data.hash_db || '').split(',');
      const db = new Set(dbRaw.map((h: string) => h.trim().toLowerCase()).filter(Boolean));
      const fileHash = await sha256Buffer(bytes);
      const matched = db.has(fileHash);
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          file_hash: fileHash,
          malware_match: matched,
        }),
      };
    }

    // 40. Image Metadata Extractor (exif-js + image dimensions)
    case 'tool_40': {
      if (!file) {
        return { output: formatJson({ error: 'Please upload an image file.' }) };
      }
      const tags = await readExifTags(file);
      const out: Record<string, any> = {
        file_name: file.name,
        file_type: file.type,
        file_size_bytes: file.size,
      };
      try {
        const img = await loadImageFromFile(file);
        out.dimensions = `${img.width}x${img.height}`;
      } catch {
        // ignore if non-decodable image format
      }
      const exif: Record<string, string> = {};
      for (const [tag, raw] of Object.entries(tags)) {
        if (['jpegthumbnail', 'tiffthumbnail', 'makernote'].includes(tag.toLowerCase())) continue;
        if (raw && typeof raw === 'object' && 'numerator' in raw && 'denominator' in raw) {
          exif[tag] = `${raw.numerator}/${raw.denominator}`;
        } else if (raw instanceof Date) {
          exif[tag] = raw.toISOString();
        } else if (ArrayBuffer.isView(raw) || (Array.isArray(raw) && raw.length > 30)) {
          exif[tag] = `[Byte array, length=${(raw as any).length}]`;
        } else {
          exif[tag] = String(raw).slice(0, 200);
        }
      }
      out.exif_count = Object.keys(exif).length;
      out.exif = Object.keys(exif).length > 0 ? exif : 'No EXIF tags found (common for PNGs or stripped JPEGs).';
      return { output: formatJson(out) };
    }

    // 41. Hardcoded Credentials Detector
    case 'tool_41': {
      const content = await getContentText(file, String(data.file_content || ''));
      const patterns = [
        /password\s*=\s*['"][^'"]+['"]/gi,
        /api_?key\s*=\s*['"][^'"]+['"]/gi,
        /secret_?key\s*=\s*['"][^'"]+['"]/gi,
        /database_?url\s*=\s*['"][^'"]+['"]/gi,
        /"password"\s*:\s*"[^"]+"/gi,
        /password\s*:\s*[^\s]+/gi,
        /PASSWORD\s*=\s*[^\s]+/g,
      ];
      const matches: string[] = [];
      for (const rx of patterns) {
        const found = content.match(rx);
        if (found) matches.push(...found);
      }
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          findings_count: matches.length,
          findings: Array.from(new Set(matches)),
        }),
      };
    }

    // 42. Sensitive Data Remover
    case 'tool_42': {
      let text = String(data.text || '');
      text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]');
      text = text.replace(/\b(?:\d[ -]*?){13,16}\b/g, '[REDACTED_CC]');
      text = text.replace(/\b\d{3}[ -]?\d{2}[ -]?\d{4}\b/g, '[REDACTED_SSN]');
      return { output: `Redacted Text:\n${text}` };
    }

    // 43. File Permission Advisor
    case 'tool_43': {
      const filePath = String(data.file_path || (file ? file.name : '')).trim();
      if (!filePath) return { output: formatJson({ error: 'Provide a file path or name.' }) };
      let recommended = '640';
      if (/\.(pem|key|env)$/i.test(filePath)) recommended = '600';
      else if (/\.(py|sh|php)$/i.test(filePath)) recommended = '644';
      return {
        output: formatJson({
          file: filePath,
          recommended_octal: recommended,
          note: 'Serverless/browser cannot read local OS file permissions, showing recommended POSIX mode.',
        }),
      };
    }

    // 44. File Tampering Detector
    case 'tool_44': {
      const known = String(data.known_hash || '').trim().toLowerCase();
      const bytes = await getContentBytes(file, String(data.file_content || ''));
      const current = await sha256Buffer(bytes);
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          changed: current !== known,
          current_hash: current,
          known_hash: known,
        }),
      };
    }

    // 45. Secure Text File Encryptor (REAL AES-256-GCM via Web Crypto!)
    case 'tool_45': {
      const mode = String(data.mode || 'encrypt');
      let keyB64 = String(data.key || '').trim();
      try {
        if (mode === 'encrypt') {
          const plaintext = await getContentBytes(file, String(data.file_content || ''));
          let keyBytes: Uint8Array;
          let generated = false;
          if (!keyB64) {
            keyBytes = crypto.getRandomValues(new Uint8Array(32));
            keyB64 = bytesToBase64(keyBytes);
            generated = true;
          } else {
            keyBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(keyB64)));
          }
          const cryptoKey = await crypto.subtle.importKey('raw', keyBytes as BufferSource, 'AES-GCM', false, ['encrypt']);
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, plaintext as BufferSource));
          const combined = new Uint8Array(iv.length + cipher.length);
          combined.set(iv, 0);
          combined.set(cipher, iv.length);
          const payloadB64 = bytesToBase64(combined);
          const blob = new Blob([payloadB64], { type: 'text/plain' });
          const downloadUrl = URL.createObjectURL(blob);
          return {
            output: formatJson({
              algorithm: 'AES-256-GCM',
              mode: 'encrypt',
              key: generated ? keyB64 : '(derived from your provided passphrase via SHA-256)',
              key_note: generated ? 'SAVE THIS KEY! It is required to decrypt.' : undefined,
              ciphertext_base64: payloadB64,
            }),
            downloadUrl,
            downloadName: file ? `${file.name}.enc` : 'encrypted.enc',
          };
        } else {
          const payloadText = (await getContentText(file, String(data.file_content || ''))).trim();
          if (!keyB64) return { output: formatJson({ error: 'Key is required for decryption.' }) };
          const combined = base64ToBytes(payloadText);
          const iv = combined.slice(0, 12);
          const cipher = combined.slice(12);
          let keyBytes: Uint8Array;
          try {
            const decoded = base64ToBytes(keyB64);
            keyBytes = decoded.length === 32 ? decoded : new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(keyB64)));
          } catch {
            keyBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(keyB64)));
          }
          const cryptoKey = await crypto.subtle.importKey('raw', keyBytes as BufferSource, 'AES-GCM', false, ['decrypt']);
          const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cryptoKey, cipher as BufferSource);
          return { output: `Decrypted Text:\n${decoder.decode(plain)}` };
        }
      } catch (e: any) {
        return { output: formatJson({ error: `Crypto operation failed: ${e.message || 'Invalid key or ciphertext'}` }) };
      }
    }

    // 46. Unsecure Password Storage Detector
    case 'tool_46': {
      const content = await getContentText(file, String(data.file_content || ''));
      const patterns = [
        /password\s*=\s*['"][^'"]+['"]/gi,
        /passwd\s*=\s*['"][^'"]+['"]/gi,
        /pwd\s*=\s*['"][^'"]+['"]/gi,
        /"password"\s*:\s*"[^"]+"/gi,
        /password\s*:\s*[^\s]+/gi,
        /PASSWORD\s*=\s*[^\s]+/g,
      ];
      const matches: string[] = [];
      for (const rx of patterns) {
        const found = content.match(rx);
        if (found) matches.push(...found);
      }
      return {
        output: formatJson({
          source: file ? file.name : 'pasted content',
          findings_count: matches.length,
          findings: Array.from(new Set(matches)),
        }),
      };
    }

    // 47. User Authentication System (REAL bcrypt + localStorage)
    case 'tool_47': {
      const username = String(data.username || '').trim();
      const password = String(data.password || '');
      const action = String(data.action || 'login');
      const key = 'cybershell_auth_users';
      const users: Record<string, string> = JSON.parse(localStorage.getItem(key) || '{}');
      if (!username || !password) {
        return { output: formatJson({ error: 'Username and password are required.' }) };
      }
      if (action === 'register' || !(username in users)) {
        if (username in users && action === 'register') {
          return { output: formatJson({ registered: false, error: 'User already exists.' }) };
        }
        const hashed = await bcrypt.hash(password, 10);
        users[username] = hashed;
        localStorage.setItem(key, JSON.stringify(users));
        return { output: formatJson({ registered: true, username, storage: 'localStorage (bcrypt hashed)' }) };
      }
      const ok = await bcrypt.compare(password, users[username]);
      return {
        output: formatJson(
          ok ? { authenticated: true, username } : { authenticated: false, error: 'Invalid password' }
        ),
      };
    }

    // 48. Password Breach Checker (HIBP k-anonymity API — direct with server fallback)
    case 'tool_48': {
      const password = String(data.password || '');
      if (!password) return { output: formatJson({ error: 'Password is required.' }) };
      const sha1 = (await shaHashText(password, 'SHA-1')).toUpperCase();
      const prefix = sha1.slice(0, 5);
      const suffix = sha1.slice(5);
      let bodyText = '';
      try {
        const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
        if (!res.ok) throw new Error('Direct HIBP failed');
        bodyText = await res.text();
      } catch {
        const res = await fetch('/api/tool', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toolId: 'tool_48', params: { prefix } }),
        });
        const json = await res.json();
        if (json.error) return { output: formatJson({ error: json.error }) };
        bodyText = String(json.result || '');
      }
      for (const line of bodyText.split(/\r?\n/)) {
        const [hashSuffix, countStr] = line.split(':');
        if (hashSuffix?.trim().toUpperCase() === suffix) {
          const count = parseInt(countStr?.trim() || '0', 10);
          return {
            output: formatJson({
              breached: true,
              count,
              message: `Password found in ${count.toLocaleString()} breaches`,
            }),
          };
        }
      }
      return {
        output: formatJson({
          breached: false,
          count: 0,
          message: 'Password not found in known breaches',
        }),
      };
    }

    // 49. Suspicious Log Analyzer
    case 'tool_49': {
      const content = await getContentText(file, String(data.log_content || ''));
      const patterns: Record<string, RegExp> = {
        failed_login: /Failed login|Authentication failure/i,
        brute_force: /Too many failed attempts/i,
        sql_attempt: /SQL syntax|SQL command/i,
        xss_attempt: /<script>|javascript:/i,
      };
      const results: Record<string, number> = {
        failed_login: 0,
        brute_force: 0,
        sql_attempt: 0,
        xss_attempt: 0,
      };
      for (const line of content.split(/\r?\n/)) {
        for (const [name, rx] of Object.entries(patterns)) {
          if (rx.test(line)) results[name]++;
        }
      }
      return { output: formatJson(results) };
    }

    // 50. Insecure Coding Pattern Detector
    case 'tool_50': {
      const patterns: Record<string, RegExp> = {
        eval: /eval\(/i,
        exec: /exec\(/i,
        shell_true: /shell=True/i,
        hardcoded_secrets: /password\s*=\s*['"][^'"]+['"]|api_?key\s*=\s*['"][^'"]+['"]/i,
        sql_concat: /SELECT\s+.+\s+\+\s+.+FROM/i,
      };
      const results: Record<string, string[]> = {
        eval: [],
        exec: [],
        shell_true: [],
        hardcoded_secrets: [],
        sql_concat: [],
      };
      if (files.length > 0) {
        for (const f of files) {
          const text = await f.text();
          for (const [name, rx] of Object.entries(patterns)) {
            if (rx.test(text)) results[name].push(f.name);
          }
        }
      } else {
        const text = String(data.code_content || '');
        for (const [name, rx] of Object.entries(patterns)) {
          if (rx.test(text)) results[name].push('pasted_code');
        }
      }
      return { output: formatJson(results) };
    }

    // 51. Steganography Encoder (REAL LSB Steganography via Canvas!)
    case 'tool_51': {
      if (!file) return { output: formatJson({ error: 'Please upload a carrier image (PNG/JPEG).' }) };
      const message = String(data.message || '');
      if (!message) return { output: formatJson({ error: 'Please enter a secret message to hide.' }) };
      const img = await loadImageFromFile(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { output: formatJson({ error: 'Canvas context unavailable.' }) };
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const px = imgData.data;

      const msgBytes = encoder.encode(message);
      let binaryMsg = '';
      for (let i = 0; i < msgBytes.length; i++) {
        binaryMsg += msgBytes[i].toString(2).padStart(8, '0');
      }
      binaryMsg += '1111111111111110'; // exact end marker from Python script

      if (binaryMsg.length > canvas.width * canvas.height * 3) {
        return { output: formatJson({ error: 'Message too large for this image.' }) };
      }

      let bitIdx = 0;
      for (let i = 0; i < px.length && bitIdx < binaryMsg.length; i += 4) {
        for (let c = 0; c < 3 && bitIdx < binaryMsg.length; c++) {
          px[i + c] = (px[i + c] & 0xfe) | (binaryMsg[bitIdx] === '1' ? 1 : 0);
          bitIdx++;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      const blob: Blob = await new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to export PNG'))), 'image/png')
      );
      const url = URL.createObjectURL(blob);
      return {
        output: formatJson({
          encoded: true,
          message_bytes: msgBytes.length,
          carrier_dimensions: `${canvas.width}x${canvas.height}`,
          note: 'Always save/send as lossless PNG to preserve hidden LSB bits.',
        }),
        downloadUrl: url,
        downloadName: `stego_${file.name.replace(/\.[^.]+$/, '')}.png`,
        previewImageUrl: url,
      };
    }

    // 52. Steganography Decoder (REAL LSB Steganography via Canvas!)
    case 'tool_52': {
      if (!file) return { output: formatJson({ error: 'Please upload an encoded PNG image.' }) };
      const img = await loadImageFromFile(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { output: formatJson({ error: 'Canvas context unavailable.' }) };
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

      const endMarker = '1111111111111110';
      let bits = '';
      let foundAt = -1;
      for (let i = 0; i < px.length; i += 4) {
        bits += String(px[i] & 1);
        bits += String(px[i + 1] & 1);
        bits += String(px[i + 2] & 1);
        if (bits.length >= 16) {
          const tail = bits.slice(-18);
          const idx = tail.indexOf(endMarker);
          if (idx !== -1) {
            foundAt = bits.length - tail.length + idx;
            break;
          }
        }
      }
      if (foundAt === -1) {
        return { output: formatJson({ error: 'No hidden message found in image.' }) };
      }
      const msgBits = bits.slice(0, foundAt);
      const bytes: number[] = [];
      for (let i = 0; i + 8 <= msgBits.length; i += 8) {
        bytes.push(parseInt(msgBits.slice(i, i + 8), 2));
      }
      const message = decoder.decode(new Uint8Array(bytes));
      return {
        output: formatJson({ found: true, length_bytes: bytes.length, message }),
      };
    }

    // 53. Spam Domain Email Validator
    case 'tool_53': {
      const email = String(data.email || '').trim();
      const spamDomains = ['mail.ru', 'yandex.ru', 'qq.com', '163.com', '126.com', 'list.ru'];
      if (!email.includes('@')) {
        return { output: formatJson({ error: 'Invalid email format' }) };
      }
      const domain = email.split('@').pop()!.toLowerCase();
      return {
        output: formatJson({
          email,
          domain,
          is_spam_domain: spamDomains.includes(domain),
        }),
      };
    }

    // 54. Access Pattern Anomaly Detector
    case 'tool_54': {
      const content = await getContentText(file, String(data.log_content || ''));
      const threshold = parseInt(String(data.threshold ?? 10), 10) || 10;
      const counts: Record<string, number> = {};
      for (const line of content.split(/\r?\n/)) {
        const match = line.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
        if (match) {
          counts[match[0]] = (counts[match[0]] || 0) + 1;
        }
      }
      const anomalous: Record<string, number> = {};
      for (const [ip, c] of Object.entries(counts)) {
        if (c > threshold) anomalous[ip] = c;
      }
      return {
        output: formatJson({
          total_ips: Object.keys(counts).length,
          threshold,
          anomalous_ips: anomalous,
        }),
      };
    }

    // Local-OS-only tools (cannot run on browser or Vercel serverless)
    case 'tool_15':
    case 'tool_17':
    case 'tool_18':
    case 'tool_38':
    case 'tool_39':
      return {
        output: formatJson({
          available_on_vercel: false,
          reason:
            'This tool requires low-level local OS/hardware access (raw sockets, LAN ARP table, OS process table, or local POSIX filesystem) that browsers and cloud serverless platforms like Vercel do not permit.',
          recommendation:
            'Run this specific tool locally using the included Python script: python the-ultimate-cybersecurity_toolkit.py',
        }),
      };

    default:
      return { output: formatJson({ error: `Unknown tool: ${toolId}` }) };
  }
}

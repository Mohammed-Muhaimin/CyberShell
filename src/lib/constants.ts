export type ToolParameterType =
  | 'string'
  | 'text'
  | 'number'
  | 'boolean'
  | 'choice'
  | 'file_path'
  | 'url'
  | 'ip_address'
  | 'domain'
  | 'list_string'
  | 'list_number'
  | 'target_hash'
  | 'wordlist_path'
  | 'subnet'
  | 'http_method'
  | 'fernet_key';

export type ToolRuntime = 'client' | 'server' | 'local-only';

export type ToolCategory =
  | 'Cryptography & Encryption'
  | 'Password Security'
  | 'Network Security'
  | 'Web Security'
  | 'File System Security'
  | 'System Security';

export interface ToolParameterChoiceOption {
  value: string;
  label: string;
}

export interface ToolParameter {
  name: string;
  label: string;
  type: ToolParameterType;
  description?: string;
  required?: boolean;
  defaultValue?: any;
  placeholder?: string;
  options?: ToolParameterChoiceOption[];
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: RegExp;
  };
}

export interface Tool {
  id: string;
  name: string;
  category: ToolCategory;
  runtime: ToolRuntime;
  description: string;
  parameters: ToolParameter[];
  fileUpload?: {
    label: string;
    accept?: string;
    multiple?: boolean;
    required?: boolean;
    hint?: string;
  };
}

export const TOOL_CATEGORIES: ToolCategory[] = [
  'Cryptography & Encryption',
  'Password Security',
  'Network Security',
  'Web Security',
  'File System Security',
  'System Security',
];

export const CYBERSECURITY_TOOLS: Tool[] = [
  // ========================
  // Cryptography & Encryption (1-7)
  // ========================
  {
    id: 'tool_1',
    name: 'Caesar Cipher',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'Encrypts or decrypts text using a Caesar cipher with the specified shift.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, placeholder: 'Enter text...' },
      { name: 'shift', label: 'Shift Value', type: 'number', required: true, defaultValue: 3, placeholder: 'e.g., 3' },
      { name: 'mode', label: 'Mode', type: 'choice', options: [{ value: 'encrypt', label: 'Encrypt' }, { value: 'decrypt', label: 'Decrypt' }], defaultValue: 'encrypt', required: true },
    ],
  },
  {
    id: 'tool_2',
    name: 'Base64 Encode/Decode',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'UTF-8 safe Base64 encoding and decoding in the browser.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, placeholder: 'Enter text...' },
      { name: 'mode', label: 'Mode', type: 'choice', options: [{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }], defaultValue: 'encode', required: true },
    ],
  },
  {
    id: 'tool_3',
    name: 'SHA-256 Hash Generator',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'Generates a SHA-256 hash using the Web Crypto API.',
    parameters: [
      { name: 'text', label: 'Text to Hash', type: 'text', required: true, placeholder: 'Enter text...' },
    ],
  },
  {
    id: 'tool_4',
    name: 'Password Strength Checker',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'Evaluates password strength (0–4 score, entropy, crack time, and suggestions).',
    parameters: [
      { name: 'password', label: 'Password', type: 'string', required: true, placeholder: 'Enter password...' },
    ],
  },
  {
    id: 'tool_5',
    name: 'File Integrity Verifier',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'Compares the SHA-256 hash of an uploaded file or pasted content against a known hash.',
    parameters: [
      { name: 'known_hash', label: 'Known SHA-256 Hash', type: 'target_hash', required: true, placeholder: 'e.g., 9f86d081...' },
      { name: 'file_content', label: 'Or Paste Content', type: 'text', required: false, placeholder: 'Optional if you upload a file above.' },
    ],
    fileUpload: { label: 'Upload File to Verify', hint: 'Optional: upload any binary or text file.' },
  },
  {
    id: 'tool_6',
    name: 'XOR Cipher',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'Encrypts or decrypts text using an XOR cipher with a non-negative integer key.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, placeholder: 'Enter text...' },
      { name: 'key', label: 'XOR Key (non-negative integer)', type: 'number', required: true, defaultValue: 42, validation: { min: 0 } },
      { name: 'mode', label: 'Mode', type: 'choice', options: [{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }], defaultValue: 'encode', required: true },
    ],
  },
  {
    id: 'tool_7',
    name: 'Substitution Cipher',
    category: 'Cryptography & Encryption',
    runtime: 'client',
    description: 'Encrypts text using a custom or cryptographically random substitution map.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, placeholder: 'Enter text to encrypt' },
      { name: 'custom_map_enabled', label: 'Use Custom Substitution Map?', type: 'boolean', defaultValue: false },
      { name: 'custom_map', label: 'Custom Map (e.g., a:x, b:y)', type: 'string', required: false, placeholder: 'a:x, b:y, c:z' },
    ],
  },

  // ========================
  // Password Security (8-10)
  // ========================
  {
    id: 'tool_8',
    name: 'Hash Password (hashlib)',
    category: 'Password Security',
    runtime: 'client',
    description: 'Hashes a password using SHA-256 or SHA-512 via Web Crypto API.',
    parameters: [
      { name: 'password', label: 'Password to Hash', type: 'string', required: true, placeholder: 'Enter password' },
      { name: 'algorithm', label: 'Algorithm', type: 'choice', options: [{ value: 'sha256', label: 'SHA-256' }, { value: 'sha512', label: 'SHA-512' }], defaultValue: 'sha256', required: true },
    ],
  },
  {
    id: 'tool_9',
    name: 'Salted Hash with bcrypt',
    category: 'Password Security',
    runtime: 'client',
    description: 'Generates a real salted bcrypt hash using bcryptjs.',
    parameters: [
      { name: 'password', label: 'Password to Hash', type: 'string', required: true, placeholder: 'Enter password' },
      { name: 'rounds', label: 'Rounds (4–14)', type: 'number', defaultValue: 10, validation: { min: 4, max: 14 } },
    ],
  },
  {
    id: 'tool_10',
    name: 'Random Password Generator',
    category: 'Password Security',
    runtime: 'client',
    description: 'Generates a cryptographically secure random password using crypto.getRandomValues.',
    parameters: [
      { name: 'length', label: 'Password Length', type: 'number', defaultValue: 16, validation: { min: 1, max: 256 } },
      { name: 'include_uppercase', label: 'Include Uppercase?', type: 'boolean', defaultValue: true },
      { name: 'include_lowercase', label: 'Include Lowercase?', type: 'boolean', defaultValue: true },
      { name: 'include_numbers', label: 'Include Numbers?', type: 'boolean', defaultValue: true },
      { name: 'include_special', label: 'Include Special Characters?', type: 'boolean', defaultValue: true },
    ],
  },

  // ========================
  // Network Security (11-21)
  // ========================
  {
    id: 'tool_11',
    name: 'Port Scanner',
    category: 'Network Security',
    runtime: 'server',
    description: 'Real TCP connect port scan executed server-side via Node.js (up to 50 ports).',
    parameters: [
      { name: 'target', label: 'Target IP or Hostname', type: 'ip_address', required: true, placeholder: 'e.g., example.com' },
      { name: 'ports', label: 'Ports (comma-separated)', type: 'list_number', required: true, defaultValue: '80,443', placeholder: 'e.g., 22,80,443,8080' },
    ],
  },
  {
    id: 'tool_12',
    name: 'HTTP Header Extractor',
    category: 'Network Security',
    runtime: 'server',
    description: 'Fetches full HTTP response headers server-side (no CORS limitations).',
    parameters: [
      { name: 'url', label: 'URL', type: 'url', required: true, placeholder: 'https://example.com' },
    ],
  },
  {
    id: 'tool_13',
    name: 'IP Type Checker',
    category: 'Network Security',
    runtime: 'client',
    description: 'Determines whether an IPv4 or IPv6 address is private, loopback, multicast, public, or invalid.',
    parameters: [
      { name: 'ip_address', label: 'IP Address', type: 'ip_address', required: true, placeholder: 'e.g., 192.168.1.1 or ::1' },
    ],
  },
  {
    id: 'tool_14',
    name: 'Ping Tool',
    category: 'Network Security',
    runtime: 'server',
    description: 'Measures TCP reachability & latency to ports 443/80 (ICMP is disabled in serverless).',
    parameters: [
      { name: 'host', label: 'Host to Ping', type: 'string', required: true, placeholder: 'example.com or 8.8.8.8' },
      { name: 'count', label: 'Number of Probes (1–6)', type: 'number', defaultValue: 4, validation: { min: 1, max: 6 } },
    ],
  },
  {
    id: 'tool_15',
    name: 'Packet Sniffer',
    category: 'Network Security',
    runtime: 'local-only',
    description: 'Requires raw sockets / root / scapy on your local machine.',
    parameters: [
      { name: 'count', label: 'Number of Packets', type: 'number', defaultValue: 10 },
    ],
  },
  {
    id: 'tool_16',
    name: 'URL Extractor',
    category: 'Network Security',
    runtime: 'server',
    description: 'Fetches a webpage server-side and extracts all resolved hyperlink URLs.',
    parameters: [
      { name: 'page_url', label: 'Page URL', type: 'url', required: true, placeholder: 'https://example.com' },
    ],
  },
  {
    id: 'tool_17',
    name: 'MAC Spoofing Detector',
    category: 'Network Security',
    runtime: 'local-only',
    description: 'Requires local LAN ARP table access (run the Python script locally).',
    parameters: [],
  },
  {
    id: 'tool_18',
    name: 'Connected Devices Lister',
    category: 'Network Security',
    runtime: 'local-only',
    description: 'Requires local LAN ARP broadcast / root / scapy (run the Python script locally).',
    parameters: [
      { name: 'subnet', label: 'Subnet', type: 'subnet', defaultValue: '192.168.1.0/24' },
    ],
  },
  {
    id: 'tool_19',
    name: 'DNS Resolver',
    category: 'Network Security',
    runtime: 'server',
    description: 'Real DNS resolution via Node.js for A, AAAA, MX, NS, and TXT records.',
    parameters: [
      { name: 'domain', label: 'Domain', type: 'domain', required: true, placeholder: 'example.com' },
      {
        name: 'record_type',
        label: 'Record Type',
        type: 'choice',
        options: [
          { value: 'A', label: 'A' },
          { value: 'AAAA', label: 'AAAA' },
          { value: 'MX', label: 'MX' },
          { value: 'NS', label: 'NS' },
          { value: 'TXT', label: 'TXT' },
        ],
        defaultValue: 'A',
        required: true,
      },
    ],
  },
  {
    id: 'tool_20',
    name: 'SSL Certificate Checker',
    category: 'Network Security',
    runtime: 'server',
    description: 'Inspects a host’s live TLS certificate (subject, issuer, expiry, days left, SANs).',
    parameters: [
      { name: 'hostname', label: 'Hostname', type: 'domain', required: true, placeholder: 'example.com' },
      { name: 'port', label: 'Port', type: 'number', defaultValue: 443 },
    ],
  },
  {
    id: 'tool_21',
    name: 'HTTPS Checker',
    category: 'Network Security',
    runtime: 'server',
    description: 'Checks whether http://domain redirects to and enforces HTTPS.',
    parameters: [
      { name: 'domain', label: 'Domain to Check', type: 'domain', required: true, placeholder: 'example.com' },
    ],
  },

  // ========================
  // Web Security (22-30)
  // ========================
  {
    id: 'tool_22',
    name: 'SQL Injection Scanner',
    category: 'Web Security',
    runtime: 'server',
    description: 'Tests a URL parameter server-side with basic SQLi payloads (authorized targets only).',
    parameters: [
      { name: 'url', label: 'URL to Test', type: 'url', required: true, placeholder: 'https://example.com/search' },
      { name: 'param', label: 'Parameter Name', type: 'string', required: true, placeholder: 'e.g., id or q' },
      { name: 'method', label: 'HTTP Method', type: 'choice', options: [{ value: 'GET', label: 'GET' }, { value: 'POST', label: 'POST' }], defaultValue: 'GET', required: true },
    ],
  },
  {
    id: 'tool_23',
    name: 'XSS Sanitizer',
    category: 'Web Security',
    runtime: 'client',
    description: 'Escapes HTML characters to prevent XSS attacks.',
    parameters: [
      { name: 'input_str', label: 'String to Sanitize', type: 'text', required: true, placeholder: '<script>alert("xss")</script>' },
    ],
  },
  {
    id: 'tool_24',
    name: 'Metadata Extractor (Web)',
    category: 'Web Security',
    runtime: 'server',
    description: 'Extracts Server, X-Powered-By, and full HTTP headers from a URL.',
    parameters: [
      { name: 'url', label: 'URL', type: 'url', required: true, placeholder: 'https://example.com' },
    ],
  },
  {
    id: 'tool_25',
    name: 'Clickjacking Detector',
    category: 'Web Security',
    runtime: 'server',
    description: 'Checks X-Frame-Options and CSP frame-ancestors headers server-side.',
    parameters: [
      { name: 'url', label: 'URL to Check', type: 'url', required: true, placeholder: 'https://example.com' },
    ],
  },
  {
    id: 'tool_26',
    name: 'Brute-force Cracker',
    category: 'Web Security',
    runtime: 'client',
    description: 'Attempts to crack a SHA-256 hash using an uploaded wordlist file or comma/newline-separated words.',
    parameters: [
      { name: 'target_hash', label: 'Target SHA-256 Hash', type: 'target_hash', required: true, placeholder: 'e.g., 9f86d081...' },
      { name: 'wordlist', label: 'Or Paste Wordlist', type: 'text', required: false, placeholder: 'pass1,pass2,test' },
      { name: 'max_attempts', label: 'Maximum Attempts', type: 'number', defaultValue: 10000 },
    ],
    fileUpload: { label: 'Upload Wordlist (.txt)', accept: '.txt,text/plain', hint: 'One word per line (max 100,000 attempts).' },
  },
  {
    id: 'tool_27',
    name: 'Missing Security Headers Detector',
    category: 'Web Security',
    runtime: 'server',
    description: 'Checks for CSP, X-Content-Type-Options, X-Frame-Options, and HSTS headers.',
    parameters: [
      { name: 'url', label: 'URL to Check', type: 'url', required: true, placeholder: 'https://example.com' },
    ],
  },
  {
    id: 'tool_28',
    name: 'Exposed Directory Checker',
    category: 'Web Security',
    runtime: 'server',
    description: 'Probes common sensitive paths (admin, backup, config, logs, phpmyadmin, wp-admin, database).',
    parameters: [
      { name: 'base_url', label: 'Base URL', type: 'url', required: true, placeholder: 'https://example.com' },
    ],
  },
  {
    id: 'tool_29',
    name: 'Broken Link Crawler',
    category: 'Web Security',
    runtime: 'server',
    description: 'Same-host crawler checking for 4xx/5xx/unreachable links (capped at 20 pages for serverless).',
    parameters: [
      { name: 'start_url', label: 'Starting URL', type: 'url', required: true, placeholder: 'https://example.com' },
      { name: 'max_pages', label: 'Max Pages (1–20)', type: 'number', defaultValue: 10, validation: { min: 1, max: 20 } },
      { name: 'max_depth', label: 'Max Depth (0–5)', type: 'number', defaultValue: 2, validation: { min: 0, max: 5 } },
    ],
  },
  {
    id: 'tool_30',
    name: 'Input Validator',
    category: 'Web Security',
    runtime: 'client',
    description: 'Checks input for common SQL injection keywords and XSS patterns.',
    parameters: [
      { name: 'input_str', label: 'Input String', type: 'text', required: true, placeholder: 'Enter string...' },
    ],
  },

  // ========================
  // File System Security (31-46)
  // ========================
  {
    id: 'tool_31',
    name: 'Suspicious File Extensions Detector',
    category: 'File System Security',
    runtime: 'client',
    description: 'Flags filenames ending in .exe, .bat, .scr, .dll, .ps1, or .sh.',
    parameters: [
      { name: 'file_path', label: 'Or Enter File Names (comma/newline-separated)', type: 'text', required: false, placeholder: 'invoice.pdf, setup.exe, run.sh' },
    ],
    fileUpload: { label: 'Select Files to Check', multiple: true, hint: 'Upload one or more files to inspect their extensions.' },
  },
  {
    id: 'tool_32',
    name: 'Executable Scanner',
    category: 'File System Security',
    runtime: 'client',
    description: 'Checks uploaded files for executable magic bytes (PE/MZ, ELF, shebang #!) and extensions.',
    parameters: [
      { name: 'file_path', label: 'Or Enter File Names', type: 'text', required: false, placeholder: 'runme.sh, app.exe' },
    ],
    fileUpload: { label: 'Select Files to Scan', multiple: true, hint: 'Reads the first 4 bytes of each file locally in your browser.' },
  },
  {
    id: 'tool_33',
    name: 'String Extractor from Files',
    category: 'File System Security',
    runtime: 'client',
    description: 'Extracts printable ASCII strings from any uploaded binary/text file or pasted text.',
    parameters: [
      { name: 'min_len', label: 'Minimum String Length', type: 'number', defaultValue: 4, validation: { min: 1 } },
      { name: 'file_content', label: 'Or Paste Content', type: 'text', required: false, placeholder: 'Optional if you upload a file above.' },
    ],
    fileUpload: { label: 'Upload File (binary or text)', hint: 'Processed 100% locally in your browser.' },
  },
  {
    id: 'tool_34',
    name: 'Hash Signature Comparator',
    category: 'File System Security',
    runtime: 'client',
    description: 'Compares a file’s SHA-256 hash against a list of known hashes.',
    parameters: [
      { name: 'known_hashes', label: 'Known Hashes (comma-separated)', type: 'list_string', required: true, placeholder: 'hash1, hash2, ...' },
      { name: 'file_content', label: 'Or Paste Content', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload File to Hash' },
  },
  {
    id: 'tool_35',
    name: 'Keylogger Detector',
    category: 'File System Security',
    runtime: 'client',
    description: 'Scans uploaded file or code for suspicious keylogger patterns.',
    parameters: [
      { name: 'file_content', label: 'Or Paste Code/Text', type: 'text', required: false, placeholder: 'Paste source code here...' },
    ],
    fileUpload: { label: 'Upload Source File' },
  },
  {
    id: 'tool_36',
    name: 'Obfuscated Code Scanner',
    category: 'File System Security',
    runtime: 'client',
    description: 'Detects base64 decode, exec(), eval(), hex escapes, and long multiline strings.',
    parameters: [
      { name: 'file_content', label: 'Or Paste Code', type: 'text', required: false, placeholder: 'Paste code here...' },
    ],
    fileUpload: { label: 'Upload Code File' },
  },
  {
    id: 'tool_37',
    name: 'Malware Sample Checker',
    category: 'File System Security',
    runtime: 'client',
    description: 'Checks a file’s SHA-256 hash against a provided malware hash database.',
    parameters: [
      { name: 'hash_db', label: 'Known Malware Hashes (comma-separated)', type: 'list_string', required: true, placeholder: 'hash1, hash2, ...' },
      { name: 'file_content', label: 'Or Paste Content', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload Sample File' },
  },
  {
    id: 'tool_38',
    name: 'Suspicious Process Monitor',
    category: 'File System Security',
    runtime: 'local-only',
    description: 'Requires OS process table access (psutil). Run the Python script locally.',
    parameters: [],
  },
  {
    id: 'tool_39',
    name: 'Unusual File Permission Detector',
    category: 'File System Security',
    runtime: 'local-only',
    description: 'Requires local POSIX filesystem permission scanning (run the Python script locally).',
    parameters: [
      { name: 'directory', label: 'Directory', type: 'string', defaultValue: '/path/to/scan' },
    ],
  },
  {
    id: 'tool_40',
    name: 'Image Metadata Extractor',
    category: 'File System Security',
    runtime: 'client',
    description: 'Extracts dimensions, file info, and EXIF metadata from an uploaded image locally.',
    parameters: [],
    fileUpload: { label: 'Upload Image', accept: 'image/jpeg,image/png,image/tiff,image/webp', required: true, hint: 'JPEG images contain the richest EXIF metadata.' },
  },
  {
    id: 'tool_41',
    name: 'Hardcoded Credentials Detector',
    category: 'File System Security',
    runtime: 'client',
    description: 'Scans code/config files for hardcoded passwords, API keys, secrets, and DB URLs.',
    parameters: [
      { name: 'file_content', label: 'Or Paste Code/Config', type: 'text', required: false, placeholder: 'Paste code or config here...' },
    ],
    fileUpload: { label: 'Upload File to Scan' },
  },
  {
    id: 'tool_42',
    name: 'Sensitive Data Remover',
    category: 'File System Security',
    runtime: 'client',
    description: 'Redacts emails, credit card numbers, and SSNs from text.',
    parameters: [
      { name: 'text', label: 'Text to Redact', type: 'text', required: true, placeholder: 'Enter text containing emails, SSNs, or cards...' },
    ],
  },
  {
    id: 'tool_43',
    name: 'File Permission Advisor',
    category: 'File System Security',
    runtime: 'client',
    description: 'Recommends least-privilege POSIX octal permissions based on file type.',
    parameters: [
      { name: 'file_path', label: 'File Name / Path', type: 'string', required: false, placeholder: 'e.g., server.key or script.sh' },
    ],
    fileUpload: { label: 'Or Select a File' },
  },
  {
    id: 'tool_44',
    name: 'File Tampering Detector',
    category: 'File System Security',
    runtime: 'client',
    description: 'Detects tampering by comparing a file’s current SHA-256 hash to a known baseline.',
    parameters: [
      { name: 'known_hash', label: 'Known SHA-256 Hash', type: 'target_hash', required: true, placeholder: 'e.g., a1b2c3...' },
      { name: 'file_content', label: 'Or Paste Content', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload File to Check' },
  },
  {
    id: 'tool_45',
    name: 'Secure Text File Encryptor',
    category: 'File System Security',
    runtime: 'client',
    description: 'Real AES-256-GCM encryption/decryption in your browser with downloadable output.',
    parameters: [
      { name: 'mode', label: 'Mode', type: 'choice', options: [{ value: 'encrypt', label: 'Encrypt' }, { value: 'decrypt', label: 'Decrypt' }], defaultValue: 'encrypt', required: true },
      { name: 'key', label: 'Key / Passphrase (leave blank to auto-generate on encrypt)', type: 'string', required: false, placeholder: 'Optional passphrase for encrypt' },
      { name: 'file_content', label: 'Or Paste Text / Base64 Ciphertext', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload File to Encrypt/Decrypt' },
  },
  {
    id: 'tool_46',
    name: 'Unsecure Password Storage Detector',
    category: 'File System Security',
    runtime: 'client',
    description: 'Detects plaintext password assignments in uploaded files or pasted text.',
    parameters: [
      { name: 'file_content', label: 'Or Paste Config/Code', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload File to Scan' },
  },

  // ========================
  // System Security (47-55)
  // ========================
  {
    id: 'tool_47',
    name: 'User Authentication System',
    category: 'System Security',
    runtime: 'client',
    description: 'Registers and verifies users with real bcrypt hashing (stored in browser localStorage).',
    parameters: [
      { name: 'username', label: 'Username', type: 'string', required: true, placeholder: 'Enter username' },
      { name: 'password', label: 'Password', type: 'string', required: true, placeholder: 'Enter password' },
      { name: 'action', label: 'Action', type: 'choice', options: [{ value: 'register', label: 'Register' }, { value: 'login', label: 'Login' }], defaultValue: 'login', required: true },
    ],
  },
  {
    id: 'tool_48',
    name: 'Password Breach Checker',
    category: 'System Security',
    runtime: 'client',
    description: 'Live HaveIBeenPwned k-anonymity check (only the first 5 SHA-1 characters leave your device).',
    parameters: [
      { name: 'password', label: 'Password to Check', type: 'string', required: true, placeholder: 'Enter password' },
    ],
  },
  {
    id: 'tool_49',
    name: 'Suspicious Log Analyzer',
    category: 'System Security',
    runtime: 'client',
    description: 'Counts failed logins, brute force alerts, SQLi probes, and XSS attempts in logs.',
    parameters: [
      { name: 'log_content', label: 'Or Paste Log Content', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload Log File (.log, .txt)', accept: '.log,.txt,text/plain' },
  },
  {
    id: 'tool_50',
    name: 'Insecure Coding Pattern Detector',
    category: 'System Security',
    runtime: 'client',
    description: 'Scans uploaded code files or pasted code for eval, exec, shell=True, secrets, and SQL concat.',
    parameters: [
      { name: 'code_content', label: 'Or Paste Code', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload Code Files', multiple: true },
  },
  {
    id: 'tool_51',
    name: 'Steganography Encoder',
    category: 'System Security',
    runtime: 'client',
    description: 'Real LSB steganography via HTML5 Canvas. Hides a secret message inside an image and outputs a lossless PNG.',
    parameters: [
      { name: 'message', label: 'Secret Message to Hide', type: 'text', required: true, placeholder: 'Enter secret message...' },
    ],
    fileUpload: { label: 'Upload Carrier Image', accept: 'image/png,image/jpeg,image/webp', required: true, hint: 'Output is downloadable as lossless PNG.' },
  },
  {
    id: 'tool_52',
    name: 'Steganography Decoder',
    category: 'System Security',
    runtime: 'client',
    description: 'Extracts a hidden LSB message from an encoded PNG image.',
    parameters: [],
    fileUpload: { label: 'Upload Encoded PNG Image', accept: 'image/png', required: true },
  },
  {
    id: 'tool_53',
    name: 'Spam Domain Email Validator',
    category: 'System Security',
    runtime: 'client',
    description: 'Checks if an email’s domain matches known spam-associated domains.',
    parameters: [
      { name: 'email', label: 'Email Address', type: 'string', required: true, placeholder: 'user@example.com' },
    ],
  },
  {
    id: 'tool_54',
    name: 'Access Pattern Anomaly Detector',
    category: 'System Security',
    runtime: 'client',
    description: 'Counts IP occurrences in log files and flags IPs exceeding the threshold.',
    parameters: [
      { name: 'threshold', label: 'Anomaly Threshold', type: 'number', defaultValue: 10, validation: { min: 1 } },
      { name: 'log_content', label: 'Or Paste Log Content', type: 'text', required: false },
    ],
    fileUpload: { label: 'Upload Log File (.log, .txt)', accept: '.log,.txt,text/plain' },
  },
  {
    id: 'tool_55',
    name: 'Software Update Checker',
    category: 'System Security',
    runtime: 'server',
    description: 'Checks latest versions of CyberShell’s core npm packages via registry.npmjs.org.',
    parameters: [],
  },
];

export const APP_NAME = 'CyberShell';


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
  options?: ToolParameterChoiceOption[]; // For 'choice' type
  validation?: { // Basic validation examples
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
  description: string;
  parameters: ToolParameter[];
}

export const CYBERSECURITY_TOOLS: Tool[] = [
  {
    id: 'tool_1',
    name: 'Caesar Cipher',
    description: 'Encrypts or decrypts text using a Caesar cipher with the specified shift.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, description: 'The input text to encrypt/decrypt.', placeholder: 'Enter text...' },
      { name: 'shift', label: 'Shift Value', type: 'number', required: true, description: 'The number of positions to shift.', placeholder: 'e.g., 3' },
      { name: 'mode', label: 'Mode', type: 'choice', options: [{value: 'encrypt', label: 'Encrypt'}, {value: 'decrypt', label: 'Decrypt'}], defaultValue: 'encrypt', required: true, description: 'Select operation mode.' }
    ],
  },
  {
    id: 'tool_2',
    name: 'Base64 Encode/Decode',
    description: 'Encodes or decodes text using Base64.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, description: 'The input text to encode/decode.', placeholder: 'Enter text...' },
      { name: 'mode', label: 'Mode', type: 'choice', options: [{value: 'encode', label: 'Encode'}, {value: 'decode', label: 'Decode'}], defaultValue: 'encode', required: true, description: 'Select operation mode.' }
    ],
  },
  {
    id: 'tool_3',
    name: 'SHA-256 Hash Generator',
    description: 'Generates a SHA-256 hash of the input text.',
    parameters: [
      { name: 'text', label: 'Text to Hash', type: 'text', required: true, description: 'The input text to hash.', placeholder: 'Enter text...' }
    ],
  },
  {
    id: 'tool_4',
    name: 'Password Strength Checker',
    description: 'Evaluates the strength of a password.',
    parameters: [
      { name: 'password', label: 'Password', type: 'string', required: true, description: 'The password to check.', placeholder: 'Enter password...' }
    ],
  },
  {
    id: 'tool_5',
    name: 'File Integrity Verifier',
    description: 'Verifies file integrity by comparing its SHA-256 hash with a known hash.',
    parameters: [
      { name: 'file_path', label: 'File Path', type: 'file_path', required: true, description: 'Path to the file.', placeholder: '/path/to/your/file.txt' },
      { name: 'known_hash', label: 'Known SHA-256 Hash', type: 'target_hash', required: true, description: 'Expected SHA-256 hash.', placeholder: 'e.g., a1b2c3...' }
    ],
  },
  {
    id: 'tool_6',
    name: 'XOR Cipher',
    description: 'Encrypts or decrypts text using an XOR cipher with the specified key.',
    parameters: [
      { name: 'text', label: 'Text', type: 'text', required: true, placeholder: 'Enter text...' },
      { name: 'key', label: 'XOR Key (integer)', type: 'number', required: true, placeholder: 'e.g., 42' },
      { name: 'mode', label: 'Mode', type: 'choice', options: [{value: 'encode', label: 'Encode'}, {value: 'decode', label: 'Decode'}], defaultValue: 'encode', required: true }
    ],
  },
  {
    id: 'tool_7',
    name: 'Substitution Cipher',
    description: 'Encrypts text using a substitution cipher with a custom or random mapping.',
    parameters: [
        { name: 'text', label: 'Text', type: 'text', required: true, placeholder: 'Enter text to encrypt' },
        { name: 'custom_map_enabled', label: 'Use Custom Substitution Map?', type: 'boolean', defaultValue: false },
        { name: 'custom_map', label: 'Custom Map (e.g., a:b, c:d)', type: 'string', placeholder: "a:x, b:y, c:z", description: "Leave blank for random map if custom map is not enabled, or provide comma-separated key:value pairs.", required: false} // Conditional requirement can be handled in UI logic
    ],
  },
  {
    id: 'tool_8',
    name: 'Hash Password (hashlib)',
    description: 'Hashes a password using the specified algorithm.',
    parameters: [
        { name: 'password', label: 'Password to Hash', type: 'string', required: true, placeholder: 'Enter password' },
        { name: 'algorithm', label: 'Algorithm', type: 'choice', options: [{value: 'sha256', label: 'SHA-256'}, {value: 'sha512', label: 'SHA-512'}], defaultValue: 'sha256', required: true }
    ],
  },
  {
    id: 'tool_9',
    name: 'Salted Hash with bcrypt',
    description: 'Hashes a password using bcrypt with the specified number of rounds.',
    parameters: [
        { name: 'password', label: 'Password to Hash', type: 'string', required: true, placeholder: 'Enter password' },
        { name: 'rounds', label: 'Number of Rounds', type: 'number', defaultValue: 12, placeholder: 'e.g., 12', description: 'Higher is more secure but slower.'}
    ],
  },
  {
    id: 'tool_10',
    name: 'Random Password Generator',
    description: 'Generates a random password of the specified length.',
    parameters: [
        { name: 'length', label: 'Password Length', type: 'number', defaultValue: 16, placeholder: 'e.g., 16' },
        { name: 'include_special', label: 'Include Special Characters?', type: 'boolean', defaultValue: true }
    ],
  },
  // --- Start of tools with empty parameters (to be filled) ---
  {
    id: 'tool_11',
    name: 'Port Scanner',
    description: 'Scans specified ports on a target host.',
    parameters: [
      { name: 'target', label: 'Target IP or Hostname', type: 'ip_address', required: true, placeholder: 'e.g., example.com or 192.168.1.1' },
      { name: 'ports', label: 'Ports (comma-separated)', type: 'list_number', required: true, placeholder: 'e.g., 80,443,8080' }
    ],
  },
  {
    id: 'tool_12',
    name: 'HTTP Header Extractor',
    description: 'Extracts HTTP headers from a URL.',
    parameters: [
      { name: 'url', label: 'URL', type: 'url', required: true, placeholder: 'https://example.com' }
    ],
  },
  {
    id: 'tool_13',
    name: 'IP Type Checker',
    description: 'Determines the type of an IP address.',
    parameters: [
      { name: 'ip_address', label: 'IP Address', type: 'ip_address', required: true, placeholder: 'e.g., 192.168.1.1' }
    ],
  },
  {
    id: 'tool_14',
    name: 'Ping Tool',
    description: 'Pings a host to check reachability.',
    parameters: [
      { name: 'host', label: 'Host to Ping', type: 'string', required: true, placeholder: 'example.com or 8.8.8.8' },
      { name: 'count', label: 'Number of Pings', type: 'number', defaultValue: 4, placeholder: 'e.g., 4' }
    ],
  },
  {
    id: 'tool_15',
    name: 'Packet Sniffer',
    description: 'Captures network packets (requires scapy and root privileges).',
    parameters: [
      { name: 'count', label: 'Number of Packets', type: 'number', defaultValue: 10, placeholder: 'e.g., 10', description: 'Number of packets to capture.' }
    ],
  },
  {
    id: 'tool_16',
    name: 'URL Extractor',
    description: 'Extracts URLs from a webpage.',
    parameters: [
      { name: 'page_url', label: 'Page URL', type: 'url', required: true, placeholder: 'https://example.com/news' }
    ],
  },
  {
    id: 'tool_17',
    name: 'MAC Spoofing Detector',
    description: 'Detects potential MAC address spoofing via ARP table analysis.',
    parameters: [], // This tool doesn't take parameters in the script
  },
  {
    id: 'tool_18',
    name: 'Connected Devices Lister',
    description: 'Lists devices on the network using ARP (requires scapy and root privileges).',
    parameters: [
      { name: 'subnet', label: 'Subnet to Scan', type: 'subnet', defaultValue: '192.168.1.0/24', placeholder: 'e.g., 192.168.1.0/24' }
    ],
  },
  {
    id: 'tool_19',
    name: 'DNS Resolver',
    description: 'Resolves DNS records for a domain.',
    parameters: [
      { name: 'domain', label: 'Domain to Resolve', type: 'domain', required: true, placeholder: 'example.com' },
      { name: 'record_type', label: 'Record Type', type: 'choice', options: [{value: 'A', label: 'A'}, {value: 'MX', label: 'MX'}, {value: 'NS', label: 'NS'}, {value: 'TXT', label: 'TXT'}], defaultValue: 'A', required: true }
    ],
  },
  {
    id: 'tool_20',
    name: 'SSL Certificate Checker',
    description: 'Checks SSL certificate details for a host.',
    parameters: [
      { name: 'hostname', label: 'Hostname', type: 'domain', required: true, placeholder: 'example.com' },
      { name: 'port', label: 'Port', type: 'number', defaultValue: 443, placeholder: 'e.g., 443' }
    ],
  },
  {
    id: 'tool_21',
    name: 'HTTPS Checker',
    description: 'Checks if a domain enforces HTTPS.',
    parameters: [
      { name: 'domain', label: 'Domain to Check', type: 'domain', required: true, placeholder: 'example.com' }
    ],
  },
  {
    id: 'tool_22',
    name: 'SQL Injection Scanner',
    description: 'Tests a URL parameter for SQL injection vulnerabilities.',
    parameters: [
      { name: 'url', label: 'URL to Test', type: 'url', required: true, placeholder: 'https://example.com/login' },
      { name: 'param', label: 'Parameter to Test', type: 'string', required: true, placeholder: 'e.g., username or id' },
      { name: 'method', label: 'HTTP Method', type: 'choice', options: [{value: 'GET', label: 'GET'}, {value: 'POST', label: 'POST'}], defaultValue: 'GET', required: true }
    ],
  },
  {
    id: 'tool_23',
    name: 'XSS Sanitizer',
    description: 'Sanitizes input to prevent XSS attacks by escaping HTML characters.',
    parameters: [
      { name: 'input_str', label: 'String to Sanitize', type: 'text', required: true, placeholder: '<script>alert("xss")</script>' }
    ],
  },
  {
    id: 'tool_24',
    name: 'Metadata Extractor (Web)',
    description: "Extracts metadata from a webpage's headers.",
    parameters: [
      { name: 'url', label: 'URL to Extract Metadata', type: 'url', required: true, placeholder: 'https://example.com' }
    ],
  },
  {
    id: 'tool_25',
    name: 'Clickjacking Detector',
    description: 'Checks for clickjacking protection headers.',
    parameters: [
      { name: 'url', label: 'URL to Check', type: 'url', required: true, placeholder: 'https://example.com' }
    ],
  },
  {
    id: 'tool_26',
    name: 'Brute-force Cracker',
    description: 'Attempts to crack a SHA-256 hash using a wordlist.',
    parameters: [
      { name: 'target_hash', label: 'Target SHA-256 Hash', type: 'target_hash', required: true, placeholder: 'e.g., a1b2c3...' },
      { name: 'wordlist', label: 'Wordlist File Path', type: 'wordlist_path', required: true, placeholder: '/path/to/wordlist.txt' },
      { name: 'max_attempts', label: 'Maximum Attempts', type: 'number', defaultValue: 10000, placeholder: 'e.g., 10000' }
    ],
  },
  {
    id: 'tool_27',
    name: 'Missing Security Headers Detector',
    description: 'Checks for missing security headers.',
    parameters: [
      { name: 'url', label: 'URL to Check Headers', type: 'url', required: true, placeholder: 'https://example.com' }
    ],
  },
  {
    id: 'tool_28',
    name: 'Exposed Directory Checker',
    description: 'Checks for exposed directories.',
    parameters: [
      { name: 'base_url', label: 'Base URL', type: 'url', required: true, placeholder: 'https://example.com' }
    ],
  },
  {
    id: 'tool_29',
    name: 'Broken Link Crawler',
    description: 'Crawls a website to find broken links.',
    parameters: [
      { name: 'start_url', label: 'Starting URL to Crawl', type: 'url', required: true, placeholder: 'https://example.com' },
      { name: 'max_pages', label: 'Maximum Pages to Crawl', type: 'number', defaultValue: 10, placeholder: 'e.g., 10' },
      { name: 'max_depth', label: 'Maximum Depth', type: 'number', defaultValue: 3, placeholder: 'e.g., 3' }
    ],
  },
  {
    id: 'tool_30',
    name: 'Input Validator',
    description: 'Validates input for potential SQL injection or XSS patterns.',
    parameters: [
      { name: 'input_str', label: 'Input String to Validate', type: 'text', required: true, placeholder: 'Enter string...' }
    ],
  },
  {
    id: 'tool_31',
    name: 'Suspicious File Extensions Detector',
    description: 'Detects files with suspicious extensions.',
    parameters: [
      { name: 'directory', label: 'Directory to Scan', type: 'file_path', required: true, placeholder: '/path/to/scan' }
    ],
  },
  {
    id: 'tool_32',
    name: 'Executable Scanner',
    description: 'Finds executable files in a directory.',
    parameters: [
      { name: 'directory', label: 'Directory to Scan', type: 'file_path', required: true, placeholder: '/path/to/scan' }
    ],
  },
  {
    id: 'tool_33',
    name: 'String Extractor from Files',
    description: 'Extracts printable strings from a file.',
    parameters: [
      { name: 'file_path', label: 'File Path', type: 'file_path', required: true, placeholder: '/path/to/file.bin' },
      { name: 'min_len', label: 'Minimum String Length', type: 'number', defaultValue: 4, placeholder: 'e.g., 4' }
    ],
  },
  {
    id: 'tool_34',
    name: 'Hash Signature Comparator',
    description: "Compares a file's SHA-256 hash with known hashes.",
    parameters: [
      { name: 'file_path', label: 'File Path to Hash', type: 'file_path', required: true, placeholder: '/path/to/file.exe' },
      { name: 'known_hashes', label: 'Known Hashes (comma-separated)', type: 'list_string', required: true, placeholder: 'hash1,hash2,...' }
    ],
  },
  {
    id: 'tool_35',
    name: 'Keylogger Detector',
    description: 'Detects keylogger patterns in a file.',
    parameters: [
      { name: 'file_path', label: 'File Path to Scan', type: 'file_path', required: true, placeholder: '/path/to/suspicious.py' }
    ],
  },
  {
    id: 'tool_36',
    name: 'Obfuscated Code Scanner',
    description: 'Detects obfuscated code patterns in a file.',
    parameters: [
      { name: 'file_path', label: 'File Path to Scan', type: 'file_path', required: true, placeholder: '/path/to/code.js' }
    ],
  },
  {
    id: 'tool_37',
    name: 'Malware Sample Checker',
    description: "Checks if a file's SHA-256 hash matches known malware hashes.",
    parameters: [
      { name: 'file_path', label: 'File Path to Check', type: 'file_path', required: true, placeholder: '/path/to/sample.exe' },
      { name: 'hash_db', label: 'Known Malware Hashes (comma-separated)', type: 'list_string', required: true, placeholder: 'hash1,hash2,...' }
    ],
  },
  {
    id: 'tool_38',
    name: 'Suspicious Process Monitor',
    description: 'Detects suspicious processes (e.g., no executable path).',
    parameters: [], // No parameters in script
  },
  {
    id: 'tool_39',
    name: 'Unusual File Permission Detector',
    description: 'Detects files with unusual permissions (e.g., world-writable).',
    parameters: [
      { name: 'directory', label: 'Directory to Check Permissions', type: 'file_path', required: true, placeholder: '/path/to/scan' }
    ],
  },
  {
    id: 'tool_40',
    name: 'Image Metadata Extractor',
    description: 'Extracts metadata from an image file.',
    parameters: [
      { name: 'image_path', label: 'Image File Path', type: 'file_path', required: true, placeholder: '/path/to/image.jpg' }
    ],
  },
  {
    id: 'tool_41',
    name: 'Hardcoded Credentials Detector',
    description: 'Detects hardcoded credentials in a file.',
    parameters: [
      { name: 'file_path', label: 'File Path to Scan', type: 'file_path', required: true, placeholder: '/path/to/sourcecode.py' }
    ],
  },
  {
    id: 'tool_42',
    name: 'Sensitive Data Remover',
    description: 'Redacts sensitive data (e.g., emails, credit cards, SSNs) from text.',
    parameters: [
      { name: 'text', label: 'Text to Redact', type: 'text', required: true, placeholder: 'Enter text with sensitive data...' }
    ],
  },
  {
    id: 'tool_43',
    name: 'File Permission Advisor',
    description: 'Recommends file permissions based on file type.',
    parameters: [
      { name: 'file_path', label: 'File Path to Check', type: 'file_path', required: true, placeholder: '/path/to/config.sh' }
    ],
  },
  {
    id: 'tool_44',
    name: 'File Tampering Detector',
    description: "Detects changes to a file by comparing its SHA-256 hash.",
    parameters: [
      { name: 'file_path', label: 'File Path to Monitor', type: 'file_path', required: true, placeholder: '/path/to/important_file.dat' },
      { name: 'known_hash', label: 'Known SHA-256 Hash', type: 'target_hash', required: true, placeholder: 'e.g., a1b2c3...' }
    ],
  },
  {
    id: 'tool_45',
    name: 'Secure Text File Encryptor',
    description: 'Encrypts a file using Fernet.',
    parameters: [
      { name: 'input_file_path', label: 'Input File Path', type: 'file_path', required: true, placeholder: '/path/to/plaintext.txt' },
      { name: 'output_file_path', label: 'Output File Path', type: 'file_path', required: true, placeholder: '/path/to/encrypted.enc' },
      { name: 'key', label: 'Fernet Key (Base64 encoded)', type: 'fernet_key', description: 'Leave blank to generate a new key (will be shown in output).', placeholder: 'Enter existing key or leave blank' }
    ],
  },
  {
    id: 'tool_46',
    name: 'Unsecure Password Storage Detector',
    description: 'Detects plaintext password storage in a file.',
    parameters: [
      { name: 'file_path', label: 'File Path to Scan', type: 'file_path', required: true, placeholder: '/path/to/config.ini' }
    ],
  },
  {
    id: 'tool_47',
    name: 'User Authentication System',
    description: 'Authenticates or registers a user with bcrypt hashing.',
    parameters: [
      { name: 'username', label: 'Username', type: 'string', required: true, placeholder: 'Enter username' },
      { name: 'password', label: 'Password', type: 'string', required: true, placeholder: 'Enter password' },
      { name: 'storage_file', label: 'Storage File (optional)', type: 'file_path', defaultValue: 'auth.json', placeholder: 'auth.json' }
    ],
  },
  {
    id: 'tool_48',
    name: 'Password Breach Checker',
    description: 'Checks if a password has been breached using HIBP API (k-anonymity).',
    parameters: [
      { name: 'password', label: 'Password to Check', type: 'string', required: true, placeholder: 'Enter password' }
    ],
  },
  {
    id: 'tool_49',
    name: 'Suspicious Log Analyzer',
    description: 'Analyzes logs for suspicious patterns.',
    parameters: [
      { name: 'log_file', label: 'Log File Path', type: 'file_path', required: true, placeholder: '/var/log/auth.log' }
    ],
  },
  {
    id: 'tool_50',
    name: 'Insecure Coding Pattern Detector',
    description: 'Detects insecure coding patterns in a directory.',
    parameters: [
      { name: 'code_path', label: 'Directory to Scan', type: 'file_path', required: true, placeholder: '/path/to/source_code_project' }
    ],
  },
  {
    id: 'tool_51',
    name: 'Steganography Encoder',
    description: 'Encodes a message into an image using LSB steganography.',
    parameters: [
      { name: 'image_path', label: 'Input Image Path', type: 'file_path', required: true, placeholder: '/path/to/image.png' },
      { name: 'message', label: 'Message to Encode', type: 'text', required: true, placeholder: 'Secret message' },
      { name: 'output_path', label: 'Output Image Path', type: 'file_path', required: true, placeholder: '/path/to/encoded_image.png' }
    ],
  },
  {
    id: 'tool_52',
    name: 'Steganography Decoder',
    description: 'Decodes a message from an image using LSB steganography.',
    parameters: [
      { name: 'image_path', label: 'Image Path to Decode', type: 'file_path', required: true, placeholder: '/path/to/encoded_image.png' }
    ],
  },
  {
    id: 'tool_53',
    name: 'Spam Domain Email Validator',
    description: 'Checks if an email domain is associated with spam.',
    parameters: [
      { name: 'email', label: 'Email Address to Check', type: 'string', required: true, placeholder: 'user@example.com' }
    ],
  },
  {
    id: 'tool_54',
    name: 'Access Pattern Anomaly Detector',
    description: 'Detects anomalous access patterns in a log file.',
    parameters: [
      { name: 'log_file', label: 'Log File Path', type: 'file_path', required: true, placeholder: '/var/log/nginx/access.log' },
      { name: 'threshold', label: 'Threshold for Anomalies', type: 'number', defaultValue: 10, placeholder: 'e.g., 10' }
    ],
  },
  {
    id: 'tool_55',
    name: 'Software Update Checker',
    description: 'Checks for outdated pip packages.',
    parameters: [], // No parameters in script
  },
];

export const APP_NAME = "CyberShell";

    
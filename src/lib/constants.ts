
export interface Tool {
  id: string;
  name: string;
  description: string;
  // Placeholder for future parameters structure
  // params: Array<{ name: string; type: 'string' | 'number' | 'boolean'; description: string }>;
}

export const CYBERSECURITY_TOOLS: Tool[] = [
  {
    id: 'tool_1',
    name: 'Caesar Cipher',
    description: 'Encrypts or decrypts text using a Caesar cipher with the specified shift.',
  },
  {
    id: 'tool_2',
    name: 'Base64 Encode/Decode',
    description: 'Encodes or decodes text using Base64.',
  },
  {
    id: 'tool_3',
    name: 'SHA-256 Hash Generator',
    description: 'Generates a SHA-256 hash of the input text.',
  },
  {
    id: 'tool_4',
    name: 'Password Strength Checker',
    description: 'Evaluates the strength of a password.',
  },
  {
    id: 'tool_5',
    name: 'File Integrity Verifier',
    description: 'Verifies file integrity by comparing its SHA-256 hash with a known hash.',
  },
  {
    id: 'tool_6',
    name: 'XOR Cipher',
    description: 'Encrypts or decrypts text using an XOR cipher with the specified key.',
  },
  {
    id: 'tool_7',
    name: 'Substitution Cipher',
    description: 'Encrypts text using a substitution cipher with a custom or random mapping.',
  },
  {
    id: 'tool_8',
    name: 'Hash Password (hashlib)',
    description: 'Hashes a password using the specified algorithm.',
  },
  {
    id: 'tool_9',
    name: 'Salted Hash with bcrypt',
    description: 'Hashes a password using bcrypt with the specified number of rounds.',
  },
  {
    id: 'tool_10',
    name: 'Random Password Generator',
    description: 'Generates a random password of the specified length.',
  },
  {
    id: 'tool_11',
    name: 'Port Scanner',
    description: 'Scans specified ports on a target host.',
  },
  {
    id: 'tool_12',
    name: 'HTTP Header Extractor',
    description: 'Extracts HTTP headers from a URL.',
  },
  {
    id: 'tool_13',
    name: 'IP Type Checker',
    description: 'Determines the type of an IP address.',
  },
  {
    id: 'tool_14',
    name: 'Ping Tool',
    description: 'Pings a host to check reachability.',
  },
  {
    id: 'tool_15',
    name: 'Packet Sniffer',
    description: 'Captures network packets (requires scapy and root privileges).',
  },
  {
    id: 'tool_16',
    name: 'URL Extractor',
    description: 'Extracts URLs from a webpage.',
  },
  {
    id: 'tool_17',
    name: 'MAC Spoofing Detector',
    description: 'Detects potential MAC address spoofing via ARP table analysis.',
  },
  {
    id: 'tool_18',
    name: 'Connected Devices Lister',
    description: 'Lists devices on the network using ARP (requires scapy and root privileges).',
  },
  {
    id: 'tool_19',
    name: 'DNS Resolver',
    description: 'Resolves DNS records for a domain.',
  },
  {
    id: 'tool_20',
    name: 'SSL Certificate Checker',
    description: 'Checks SSL certificate details for a host.',
  },
  {
    id: 'tool_21',
    name: 'HTTPS Checker',
    description: 'Checks if a domain enforces HTTPS.',
  },
  {
    id: 'tool_22',
    name: 'SQL Injection Scanner',
    description: 'Tests a URL parameter for SQL injection vulnerabilities.',
  },
  {
    id: 'tool_23',
    name: 'XSS Sanitizer',
    description: 'Sanitizes input to prevent XSS attacks by escaping HTML characters.',
  },
  {
    id: 'tool_24',
    name: 'Metadata Extractor (Web)',
    description: "Extracts metadata from a webpage's headers.",
  },
  {
    id: 'tool_25',
    name: 'Clickjacking Detector',
    description: 'Checks for clickjacking protection headers.',
  },
  {
    id: 'tool_26',
    name: 'Brute-force Cracker',
    description: 'Attempts to crack a SHA-256 hash using a wordlist.',
  },
  {
    id: 'tool_27',
    name: 'Missing Security Headers Detector',
    description: 'Checks for missing security headers.',
  },
  {
    id: 'tool_28',
    name: 'Exposed Directory Checker',
    description: 'Checks for exposed directories.',
  },
  {
    id: 'tool_29',
    name: 'Broken Link Crawler',
    description: 'Crawls a website to find broken links.',
  },
  {
    id: 'tool_30',
    name: 'Input Validator',
    description: 'Validates input for potential SQL injection or XSS patterns.',
  },
  {
    id: 'tool_31',
    name: 'Suspicious File Extensions Detector',
    description: 'Detects files with suspicious extensions.',
  },
  {
    id: 'tool_32',
    name: 'Executable Scanner',
    description: 'Finds executable files in a directory.',
  },
  {
    id: 'tool_33',
    name: 'String Extractor from Files',
    description: 'Extracts printable strings from a file.',
  },
  {
    id: 'tool_34',
    name: 'Hash Signature Comparator',
    description: "Compares a file's SHA-256 hash with known hashes.",
  },
  {
    id: 'tool_35',
    name: 'Keylogger Detector',
    description: 'Detects keylogger patterns in a file.',
  },
  {
    id: 'tool_36',
    name: 'Obfuscated Code Scanner',
    description: 'Detects obfuscated code patterns in a file.',
  },
  {
    id: 'tool_37',
    name: 'Malware Sample Checker',
    description: "Checks if a file's SHA-256 hash matches known malware hashes.",
  },
  {
    id: 'tool_38',
    name: 'Suspicious Process Monitor',
    description: 'Detects suspicious processes (e.g., no executable path).',
  },
  {
    id: 'tool_39',
    name: 'Unusual File Permission Detector',
    description: 'Detects files with unusual permissions (e.g., world-writable).',
  },
  {
    id: 'tool_40',
    name: 'Image Metadata Extractor',
    description: 'Extracts metadata from an image file.',
  },
  {
    id: 'tool_41',
    name: 'Hardcoded Credentials Detector',
    description: 'Detects hardcoded credentials in a file.',
  },
  {
    id: 'tool_42',
    name: 'Sensitive Data Remover',
    description: 'Redacts sensitive data (e.g., emails, credit cards, SSNs) from text.',
  },
  {
    id: 'tool_43',
    name: 'File Permission Advisor',
    description: 'Recommends file permissions based on file type.',
  },
  {
    id: 'tool_44',
    name: 'File Tampering Detector',
    description: "Detects changes to a file by comparing its SHA-256 hash.",
  },
  {
    id: 'tool_45',
    name: 'Secure Text File Encryptor',
    description: 'Encrypts a file using Fernet.',
  },
  {
    id: 'tool_46',
    name: 'Unsecure Password Storage Detector',
    description: 'Detects plaintext password storage in a file.',
  },
  {
    id: 'tool_47',
    name: 'User Authentication System',
    description: 'Authenticates or registers a user with bcrypt hashing.',
  },
  {
    id: 'tool_48',
    name: 'Password Breach Checker',
    description: 'Checks if a password has been breached using HIBP API (k-anonymity).',
  },
  {
    id: 'tool_49',
    name: 'Suspicious Log Analyzer',
    description: 'Analyzes logs for suspicious patterns.',
  },
  {
    id: 'tool_50',
    name: 'Insecure Coding Pattern Detector',
    description: 'Detects insecure coding patterns in a directory.',
  },
  {
    id: 'tool_51',
    name: 'Steganography Encoder',
    description: 'Encodes a message into an image using LSB steganography.',
  },
  {
    id: 'tool_52', // Corresponds to 51b in Python script
    name: 'Steganography Decoder',
    description: 'Decodes a message from an image using LSB steganography.',
  },
  {
    id: 'tool_53', // Corresponds to 52 in Python script
    name: 'Spam Domain Email Validator',
    description: 'Checks if an email domain is associated with spam.',
  },
  {
    id: 'tool_54', // Corresponds to 53 in Python script
    name: 'Access Pattern Anomaly Detector',
    description: 'Detects anomalous access patterns in a log file.',
  },
  {
    id: 'tool_55', // Corresponds to 54 in Python script
    name: 'Software Update Checker',
    description: 'Checks for outdated pip packages.',
  },
];

export const APP_NAME = "CyberShell";

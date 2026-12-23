<div align="center">

# CyberShell

**Mobile-First, Web-Based Cybersecurity Toolkit with 55 Categorized Modules and AI Analysis**

[![Next.js](https://img.shields.io/badge/NEXT.JS-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TYPESCRIPT-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TAILWIND_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Python](https://img.shields.io/badge/PYTHON-3.8+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)

[![Google Gemini](https://img.shields.io/badge/GOOGLE_GEMINI-3.8_FLASH-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/DEPLOY-VERCEL-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![License](https://img.shields.io/badge/LICENSE-MIT-6E5494?style=for-the-badge)](#license)

[About](#about) • [Key Features](#key-features) • [Tool Catalog](#tool-catalog) • [Project Structure](#project-structure) • [Quickstart](#quickstart) • [Deployment](#deployment) • [Tech Stack](#tech-stack)
 
</div>

--- 

## About 

**CyberShell** is an open-source cybersecurity toolkit that brings the 55 modules from `the-ultimate-cybersecurity_toolkit.py` into a clean, mobile-first web interface. Designed to deploy cleanly on Vercel with no separate backend to maintain, it pairs client-side browser cryptography and file inspection with Node.js serverless API routes for live network and web security checks.

Of the 55 modules, **50 execute live** in the deployed web application (36 directly in the browser and 14 through the `/api/tool` serverless route). The remaining 5 modules require low-level operating system or local network access and are clearly flagged with instructions to run them using the included Python CLI script.

---

## Key Features

### 1. Hybrid Browser and Serverless Execution
- **Browser Live (36 tools):** Cryptography, hashing, real `bcryptjs` password hashing, Web Crypto AES-256-GCM encryption, EXIF metadata extraction, LSB image steganography via HTML5 Canvas, log analysis, regex-based security scanning, and HaveIBeenPwned k-anonymity breach checks run directly in the client with zero data leaving the device where possible.
- **Server API Live (14 tools):** Network and web diagnostics execute inside a Node.js serverless handler (`src/app/api/tool/route.ts`) to bypass browser CORS restrictions, including TCP port scanning, DNS resolution (`A`, `AAAA`, `MX`, `NS`, `TXT`), live TLS certificate inspection, HTTP header extraction, clickjacking checks, exposed directory probing, and bounded link crawling.
- **Local OS Only (5 tools):** Packet sniffing, LAN ARP scanning, MAC spoofing detection, process monitoring, and local filesystem permission auditing are labeled transparently and point users to the local Python script.

### 2. Mobile-First, Monochrome Interface
- Pure black and white high-contrast theme designed for clarity and zero visual clutter.
- Typography configured with Product Sans (with Plus Jakarta Sans as a web fallback), using bold weight to establish hierarchy.
- Sticky top navigation bar on mobile with a slide-over tool drawer and a horizontally scrollable category bar for quick thumb navigation.
- Searchable categorized home view displaying all 55 tools grouped into 6 logical domains.

### 3. File Upload and Download Workflows
- Direct file upload support for integrity verification, hash comparison, wordlist cracking, executable magic-byte scanning, printable string extraction, log analysis, credential detection, EXIF extraction, and image steganography.
- Downloadable outputs for AES-256-GCM encrypted files and LSB-encoded lossless PNG images, plus one-click copy for all text and JSON results.

### 4. AI Security Advisor (Bring Your Own Key)
- Powered by Google Gemini (`gemini-3.8-flash`, free tier) to analyze any tool output alongside optional system context.
- Users paste their own free Gemini API key directly in the advisor modal (stored locally in browser `localStorage`), or deployers can optionally configure a default `GOOGLE_GENAI_API_KEY` on the server.
- Returns structured analysis, prioritized remediation recommendations, and step-by-step reasoning.

---

## Tool Catalog

All 55 modules are organized into the same 6 categories as `the-ultimate-cybersecurity_toolkit.py`:

| Category | Total | Runtime Breakdown | Included Tools |
| :--- | :---: | :--- | :--- |
| **Cryptography & Encryption** | 7 | 7 Browser | Caesar Cipher, Base64 Encode/Decode, SHA-256 Hash Generator, Password Strength Checker, File Integrity Verifier, XOR Cipher, Substitution Cipher |
| **Password Security** | 3 | 3 Browser | Hash Password (hashlib), Salted Hash with bcrypt, Random Password Generator |
| **Network Security** | 11 | 1 Browser, 7 Server, 3 Local | Port Scanner, HTTP Header Extractor, IP Type Checker, Ping Tool, Packet Sniffer, URL Extractor, MAC Spoofing Detector, Connected Devices Lister, DNS Resolver, SSL Certificate Checker, HTTPS Checker |
| **Web Security** | 9 | 3 Browser, 6 Server | SQL Injection Scanner, XSS Sanitizer, Metadata Extractor (Web), Clickjacking Detector, Brute-force Cracker, Missing Security Headers Detector, Exposed Directory Checker, Broken Link Crawler, Input Validator |
| **File System Security** | 16 | 14 Browser, 2 Local | Suspicious File Extensions Detector, Executable Scanner, String Extractor from Files, Hash Signature Comparator, Keylogger Detector, Obfuscated Code Scanner, Malware Sample Checker, Suspicious Process Monitor, Unusual File Permission Detector, Image Metadata Extractor, Hardcoded Credentials Detector, Sensitive Data Remover, File Permission Advisor, File Tampering Detector, Secure Text File Encryptor, Unsecure Password Storage Detector |
| **System Security** | 9 | 8 Browser, 1 Server | User Authentication System, Password Breach Checker, Suspicious Log Analyzer, Insecure Coding Pattern Detector, Steganography Encoder, Steganography Decoder, Spam Domain Email Validator, Access Pattern Anomaly Detector, Software Update Checker |

---

## Runtime Notes and Limitations

When deployed on Vercel serverless infrastructure, certain tools differ slightly from local Python execution:

- **Ping Tool:** Uses TCP reachability probes on ports 443 and 80 because raw ICMP is disabled in serverless environments.
- **Port Scanner:** Limited to 50 ports per scan with a 1.5s socket timeout per port. Cannot reach private local networks.
- **Broken Link Crawler:** Capped at 20 pages and depth 5 to remain within serverless execution limits.
- **Secure Text File Encryptor:** Uses authenticated AES-256-GCM via Web Crypto rather than Python Fernet.
- **User Authentication System:** Hashes passwords with real bcrypt and stores records in browser `localStorage`.
- **Software Update Checker:** Checks core npm package versions via `registry.npmjs.org` instead of local `pip` packages.
- **Local OS Only (5 tools):** Packet Sniffer, MAC Spoofing Detector, Connected Devices Lister, Suspicious Process Monitor, and Unusual File Permission Detector must be executed locally via Python.

---

## Project Structure

```text
CyberShell/
├── src/
│   ├── ai/
│   │   ├── flows/
│   │   │   └── ai-security-advisor.ts   # Genkit server action for Gemini analysis
│   │   ├── dev.ts                       # Genkit CLI entrypoint
│   │   └── genkit.ts                    # Genkit + Google AI plugin config
│   ├── app/
│   │   ├── api/
│   │   │   └── tool/
│   │   │       └── route.ts             # Node.js serverless API for network/web tools
│   │   ├── dashboard/
│   │   │   ├── layout.tsx               # Sidebar provider wrapper
│   │   │   └── page.tsx                 # Main dashboard state and layout
│   │   ├── globals.css                  # Black and white theme variables
│   │   ├── layout.tsx                   # Root layout and font imports
│   │   └── page.tsx                     # Redirects / to /dashboard
│   ├── components/
│   │   ├── ui/                          # shadcn/ui primitives
│   │   ├── AiAdvisorModal.tsx           # AI analysis modal dialog
│   │   ├── Header.tsx                   # Sticky navbar and mobile category strip
│   │   ├── SidebarNav.tsx               # Searchable categorized sidebar/drawer
│   │   ├── SyntaxHighlighter.tsx        # Clean output display block
│   │   └── ToolInterface.tsx            # Category home view and dynamic tool form
│   └── lib/
│       ├── clientTools.ts               # Browser-side implementations for 36 tools
│       ├── constants.ts                 # Tool definitions, categories, and metadata
│       └── utils.ts                     # Tailwind class merging helper
├── the-ultimate-cybersecurity_toolkit.py # Updated 55-module Python CLI toolkit
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Quickstart

### Prerequisites
- Node.js 18 or higher
- npm 9 or higher
- Optional: Python 3.8+ to run the 5 local-only tools via CLI

### Web App Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Mohammed-Muhaimin/CyberShell.git
   cd CyberShell
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. (Optional) Enable the AI Security Advisor by adding a Gemini API key to `.env.local`:
   ```env
   GOOGLE_GENAI_API_KEY=your_api_key_here
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000` in your browser.

### Local Python CLI (for Local OS Only tools)

```bash
python the-ultimate-cybersecurity_toolkit.py
```

---

## Deployment

CyberShell is ready for zero-config deployment on **Vercel**:

1. Push the repository to GitHub.
2. Import the repository in the Vercel dashboard.
3. Add `GOOGLE_GENAI_API_KEY` under **Project Settings > Environment Variables** if you want the AI Security Advisor enabled.
4. Deploy. All 36 browser tools and 14 `/api/tool` serverless routes work out of the box.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Node.js Serverless Route Handlers)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 3.4, shadcn/ui, Radix UI, Lucide React
- **Forms & Validation:** React Hook Form, Zod
- **Security & Media (Client):** Web Crypto API, `bcryptjs`, `exif-js`, HTML5 Canvas
- **Networking (Server):** Node.js `net`, `tls`, `dns/promises`, `fetch`
- **AI:** Google Gemini 3.8 Flash API (Bring Your Own Key)
- **CLI Companion:** Python 3.8+

---

## Responsible Use

This toolkit is intended strictly for educational purposes, defensive security workflows, and authorized testing on systems you own or have explicit written permission to assess. Unauthorized scanning, probing, or exploitation of third-party systems is illegal.

---

## License

This project is open source and available under the [MIT License](LICENSE).

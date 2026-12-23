import { NextRequest, NextResponse } from 'next/server';
import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';

export const runtime = 'nodejs';
export const maxDuration = 30;

function normalizeUrl(raw: string): string {
  const url = (raw || '').trim();
  if (!url) return '';
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return 'http://' + url;
  }
  return url;
}

function isBlockedHost(host: string): boolean {
  const lower = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (lower === '169.254.169.254' || lower === 'metadata.google.internal') return true;
  if (lower.startsWith('169.254.')) return true;
  return false;
}

function safeParseUrl(raw: string): URL | null {
  try {
    const u = new URL(normalizeUrl(raw));
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (isBlockedHost(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 5000
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'CyberShell-Toolkit/2.0',
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(id);
  }
}

function headersToObject(headers: Headers): Record<string, string> {
  const obj: Record<string, string> = {};
  headers.forEach((value, key) => {
    obj[key] = value;
  });
  return obj;
}

function tcpCheckPort(host: string, port: number, timeoutMs = 1500): Promise<'open' | 'closed'> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const finish = (status: 'open' | 'closed') => {
      if (!settled) {
        settled = true;
        socket.destroy();
        resolve(status);
      }
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish('open'));
    socket.once('timeout', () => finish('closed'));
    socket.once('error', () => finish('closed'));
    try {
      socket.connect(port, host);
    } catch {
      finish('closed');
    }
  });
}

function extractLinks(html: string, baseUrl: string): string[] {
  const links: string[] = [];
  const seen = new Set<string>();
  const regex = /<a\s[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const rawHref = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      continue;
    }
    try {
      const resolved = new URL(rawHref, baseUrl).href;
      if (!seen.has(resolved)) {
        seen.add(resolved);
        links.push(resolved);
      }
    } catch {
      // ignore invalid href
    }
  }
  return links;
}

function formatCertName(entity: tls.DetailedPeerCertificate['subject'] | undefined): Record<string, string> {
  if (!entity) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(entity)) {
    if (v !== undefined) out[k] = Array.isArray(v) ? v.join(', ') : String(v);
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { toolId, params = {} } = body as { toolId: string; params: Record<string, any> };

    if (!toolId) {
      return NextResponse.json({ error: 'Missing toolId' }, { status: 400 });
    }

    switch (toolId) {
      // 11. Port Scanner (real TCP connect scan)
      case 'tool_11': {
        const target = String(params.target || '').trim();
        let ports: number[] = Array.isArray(params.ports)
          ? params.ports.map(Number)
          : String(params.ports || '')
              .split(',')
              .map((p) => parseInt(p.trim(), 10));
        ports = Array.from(new Set(ports.filter((p) => Number.isInteger(p) && p >= 0 && p <= 65535)));

        if (!target || ports.length === 0) {
          return NextResponse.json({ error: 'Invalid target or ports' }, { status: 400 });
        }
        if (isBlockedHost(target)) {
          return NextResponse.json({ error: 'Target host is blocked for security reasons' }, { status: 400 });
        }
        if (ports.length > 50) {
          return NextResponse.json({ error: 'Maximum 50 ports per scan on serverless' }, { status: 400 });
        }

        // Verify host resolves
        try {
          if (net.isIP(target) === 0) {
            await dns.lookup(target);
          }
        } catch {
          return NextResponse.json({ error: `Could not resolve host: ${target}` });
        }

        const results: Record<string, string> = {};
        const checks = await Promise.all(
          ports.map(async (port) => ({ port, status: await tcpCheckPort(target, port, 1500) }))
        );
        for (const c of checks) {
          results[String(c.port)] = c.status;
        }
        return NextResponse.json({ result: { target, results } });
      }

      // 12. HTTP Header Extractor
      case 'tool_12': {
        const parsed = safeParseUrl(params.url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const res = await fetchWithTimeout(parsed.href, { method: 'GET', redirect: 'follow' }, 7000);
        return NextResponse.json({
          result: {
            url: res.url,
            status: res.status,
            statusText: res.statusText,
            headers: headersToObject(res.headers),
          },
        });
      }

      // 14. Ping Tool (HTTP/TCP reachability check for serverless)
      case 'tool_14': {
        const host = String(params.host || '').trim().replace(/^https?:\/\//, '').split('/')[0];
        const count = Math.min(Math.max(parseInt(String(params.count ?? 4), 10) || 4, 1), 6);
        if (!host || isBlockedHost(host)) {
          return NextResponse.json({ error: 'Invalid or blocked host' }, { status: 400 });
        }

        let resolvedIp = host;
        try {
          if (net.isIP(host) === 0) {
            const lookup = await dns.lookup(host);
            resolvedIp = lookup.address;
          }
        } catch {
          return NextResponse.json({
            result: {
              success: false,
              host,
              error: `Could not resolve host '${host}'`,
            },
          });
        }

        // Probe ports 443 and 80 via TCP (since raw ICMP is disabled in serverless environments)
        const timings: Array<{ seq: number; port: number; status: string; time_ms: number }> = [];
        for (let i = 1; i <= count; i++) {
          const start = Date.now();
          let status = await tcpCheckPort(resolvedIp, 443, 1500);
          let port = 443;
          if (status !== 'open') {
            status = await tcpCheckPort(resolvedIp, 80, 1500);
            port = 80;
          }
          timings.push({ seq: i, port, status, time_ms: Date.now() - start });
        }
        const openCount = timings.filter((t) => t.status === 'open').length;
        const avgMs = timings.length
          ? Math.round(timings.reduce((sum, t) => sum + t.time_ms, 0) / timings.length)
          : 0;

        return NextResponse.json({
          result: {
            success: openCount > 0,
            mode: 'TCP reachability probe (ports 443/80 — ICMP is unavailable on serverless)',
            host,
            resolved_ip: resolvedIp,
            sent: count,
            reachable: openCount,
            avg_latency_ms: avgMs,
            probes: timings,
          },
        });
      }

      // 16. URL Extractor
      case 'tool_16': {
        const parsed = safeParseUrl(params.page_url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const res = await fetchWithTimeout(parsed.href, { method: 'GET', redirect: 'follow' }, 7000);
        const html = await res.text();
        const urls = extractLinks(html, res.url);
        return NextResponse.json({ result: { source: res.url, count: urls.length, urls } });
      }

      // 19. DNS Resolver
      case 'tool_19': {
        const domain = String(params.domain || '')
          .trim()
          .replace(/^https?:\/\//, '')
          .split('/')[0];
        const recordType = String(params.record_type || 'A').toUpperCase();
        if (!domain) {
          return NextResponse.json({ error: 'Domain is required' }, { status: 400 });
        }
        switch (recordType) {
          case 'A': {
            const records = await dns.resolve4(domain);
            return NextResponse.json({ result: { domain, record_type: 'A', records } });
          }
          case 'AAAA': {
            const records = await dns.resolve6(domain);
            return NextResponse.json({ result: { domain, record_type: 'AAAA', records } });
          }
          case 'MX': {
            const records = await dns.resolveMx(domain);
            return NextResponse.json({
              result: {
                domain,
                record_type: 'MX',
                records: records
                  .sort((a, b) => a.priority - b.priority)
                  .map((r) => `${r.priority} ${r.exchange}`),
              },
            });
          }
          case 'NS': {
            const records = await dns.resolveNs(domain);
            return NextResponse.json({ result: { domain, record_type: 'NS', records } });
          }
          case 'TXT': {
            const records = await dns.resolveTxt(domain);
            return NextResponse.json({
              result: { domain, record_type: 'TXT', records: records.map((r) => r.join('')) },
            });
          }
          default:
            return NextResponse.json({ error: `Unsupported record type: ${recordType}` }, { status: 400 });
        }
      }

      // 20. SSL Certificate Checker
      case 'tool_20': {
        const hostname = String(params.hostname || '')
          .trim()
          .replace(/^https?:\/\//, '')
          .split('/')[0]
          .split(':')[0];
        const port = parseInt(String(params.port ?? 443), 10) || 443;
        if (!hostname || isBlockedHost(hostname)) {
          return NextResponse.json({ error: 'Invalid or blocked hostname' }, { status: 400 });
        }
        const certInfo = await new Promise<Record<string, any>>((resolve, reject) => {
          const socket = tls.connect(
            { host: hostname, port, servername: hostname, timeout: 6000 },
            () => {
              try {
                const cert = socket.getPeerCertificate();
                if (!cert || Object.keys(cert).length === 0) {
                  socket.end();
                  reject(new Error('No certificate presented by server'));
                  return;
                }
                const validTo = new Date(cert.valid_to);
                const daysLeft = Math.floor((validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                const result = {
                  subject: formatCertName(cert.subject),
                  issuer: formatCertName(cert.issuer),
                  valid_from: cert.valid_from,
                  expires: cert.valid_to,
                  days_left: daysLeft,
                  valid: socket.authorized && daysLeft > 0,
                  protocol: socket.getProtocol(),
                  subjectaltname: cert.subjectaltname || null,
                };
                socket.end();
                resolve(result);
              } catch (e) {
                socket.destroy();
                reject(e);
              }
            }
          );
          socket.once('timeout', () => {
            socket.destroy();
            reject(new Error('TLS connection timed out'));
          });
          socket.once('error', (err) => {
            socket.destroy();
            reject(err);
          });
        });
        return NextResponse.json({ result: certInfo });
      }

      // 21. HTTPS Checker
      case 'tool_21': {
        const domain = String(params.domain || '')
          .trim()
          .replace(/^https?:\/\//, '')
          .replace(/\/.*$/, '');
        if (!domain || isBlockedHost(domain)) {
          return NextResponse.json({ error: 'Invalid or blocked domain' }, { status: 400 });
        }
        let currentUrl = `http://${domain}`;
        let redirects = 0;
        const maxRedirects = 10;
        for (let i = 0; i < maxRedirects; i++) {
          const res = await fetchWithTimeout(currentUrl, { method: 'GET', redirect: 'manual' }, 5000);
          const location = res.headers.get('location');
          if (res.status >= 300 && res.status < 400 && location) {
            redirects++;
            currentUrl = new URL(location, currentUrl).href;
            if (isBlockedHost(new URL(currentUrl).hostname)) break;
          } else {
            break;
          }
        }
        return NextResponse.json({
          result: {
            enforces_https: currentUrl.startsWith('https://'),
            final_url: currentUrl,
            redirects,
          },
        });
      }

      // 22. SQL Injection Scanner
      case 'tool_22': {
        const parsed = safeParseUrl(params.url);
        const param = String(params.param || '').trim();
        const method = String(params.method || 'GET').toUpperCase();
        if (!parsed || !param) {
          return NextResponse.json({ error: 'Valid URL and parameter are required' }, { status: 400 });
        }
        const payloads = [
          "' OR '1'='1",
          "' AND '1'='2",
          "' OR SLEEP(5)--",
          "' UNION SELECT NULL--",
        ];
        const indicators = ['sql', 'syntax', 'database', 'mysql', 'postgresql', 'sqlite', 'ora-'];
        const tests = [];
        for (const payload of payloads) {
          const start = Date.now();
          try {
            let res: Response;
            if (method === 'GET') {
              const targetUrl = new URL(parsed.href);
              targetUrl.searchParams.set(param, payload);
              res = await fetchWithTimeout(targetUrl.href, { method: 'GET' }, 7000);
            } else {
              const formData = new URLSearchParams({ [param]: payload });
              res = await fetchWithTimeout(
                parsed.href,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                  body: formData.toString(),
                },
                7000
              );
            }
            const text = (await res.text()).toLowerCase();
            const responseTime = Number(((Date.now() - start) / 1000).toFixed(3));
            const vulnerable =
              indicators.some((ind) => text.includes(ind)) || responseTime > 5;
            tests.push({
              payload,
              vulnerable,
              status: res.status,
              response_time: responseTime,
            });
          } catch {
            tests.push({
              payload,
              vulnerable: false,
              status: null,
              response_time: Number(((Date.now() - start) / 1000).toFixed(3)),
            });
          }
        }
        return NextResponse.json({
          result: { tests, vulnerable: tests.some((t) => t.vulnerable) },
        });
      }

      // 24. Metadata Extractor (Web)
      case 'tool_24': {
        const parsed = safeParseUrl(params.url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const res = await fetchWithTimeout(parsed.href, { method: 'GET', redirect: 'follow' }, 7000);
        const headers = headersToObject(res.headers);
        return NextResponse.json({
          result: {
            server: res.headers.get('server') || '',
            powered_by: res.headers.get('x-powered-by') || '',
            headers,
          },
        });
      }

      // 25. Clickjacking Detector
      case 'tool_25': {
        const parsed = safeParseUrl(params.url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const res = await fetchWithTimeout(parsed.href, { method: 'GET', redirect: 'follow' }, 7000);
        const xfo = res.headers.get('x-frame-options');
        const csp = (res.headers.get('content-security-policy') || '').toLowerCase();
        const hasFrameAncestors = csp.includes('frame-ancestors');
        return NextResponse.json({
          result: {
            url: res.url,
            'x-frame-options': xfo || 'missing',
            csp_frame_ancestors: hasFrameAncestors,
            vulnerable: !(xfo || hasFrameAncestors),
          },
        });
      }

      // 27. Missing Security Headers Detector
      case 'tool_27': {
        const parsed = safeParseUrl(params.url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const requiredHeaders = [
          'Content-Security-Policy',
          'X-Content-Type-Options',
          'X-Frame-Options',
          'Strict-Transport-Security',
        ];
        const res = await fetchWithTimeout(parsed.href, { method: 'GET', redirect: 'follow' }, 7000);
        const lowerKeys = new Set(Array.from(res.headers.keys()).map((k) => k.toLowerCase()));
        const missing = requiredHeaders.filter((h) => !lowerKeys.has(h.toLowerCase()));
        const present = requiredHeaders.filter((h) => lowerKeys.has(h.toLowerCase()));
        return NextResponse.json({
          result:
            missing.length > 0
              ? { status: 'missing_headers', missing, present }
              : { status: 'all_secure', missing: [], present },
        });
      }

      // 28. Exposed Directory Checker
      case 'tool_28': {
        const parsed = safeParseUrl(params.base_url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const base = parsed.href.replace(/\/+$/, '');
        const commonDirs = [
          'admin',
          'backup',
          'config',
          'logs',
          'phpmyadmin',
          'wp-admin',
          'database',
        ];
        const results = await Promise.all(
          commonDirs.map(async (dir) => {
            const url = `${base}/${dir}/`;
            try {
              const res = await fetchWithTimeout(url, { method: 'GET', redirect: 'manual' }, 3500);
              return { url, status: res.status, exposed: res.status === 200 };
            } catch {
              return { url, status: null, exposed: false };
            }
          })
        );
        return NextResponse.json({ result: results });
      }

      // 29. Broken Link Crawler
      case 'tool_29': {
        const parsed = safeParseUrl(params.start_url);
        if (!parsed) {
          return NextResponse.json({ error: 'Invalid or blocked URL' }, { status: 400 });
        }
        const maxPages = Math.min(Math.max(parseInt(String(params.max_pages ?? 10), 10) || 10, 1), 20);
        const maxDepth = Math.min(Math.max(parseInt(String(params.max_depth ?? 3), 10) || 3, 0), 5);
        const startHost = parsed.host;
        const visited = new Set<string>();
        const brokenLinks: Array<{ url: string; status: number | string }> = [];

        const crawl = async (url: string, depth: number) => {
          if (depth > maxDepth || visited.size >= maxPages || visited.has(url)) return;
          visited.add(url);
          try {
            const res = await fetchWithTimeout(url, { method: 'GET', redirect: 'follow' }, 4000);
            if (res.status >= 400) {
              brokenLinks.push({ url, status: res.status });
            }
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('text/html') && visited.size < maxPages && depth < maxDepth) {
              const html = await res.text();
              const links = extractLinks(html, res.url);
              for (const href of links) {
                if (visited.size >= maxPages) break;
                try {
                  const u = new URL(href);
                  if (
                    (u.protocol === 'http:' || u.protocol === 'https:') &&
                    u.host === startHost &&
                    !visited.has(u.href)
                  ) {
                    await crawl(u.href, depth + 1);
                  }
                } catch {
                  // skip
                }
              }
            }
          } catch (e: any) {
            brokenLinks.push({ url, status: e?.name === 'AbortError' ? 'timeout' : 'fetch_error' });
          }
        };

        await crawl(parsed.href, 0);
        return NextResponse.json({
          result: {
            pages_crawled: visited.size,
            broken_count: brokenLinks.length,
            broken_links: brokenLinks,
          },
        });
      }

      // 48. Password Breach Checker (fallback proxy to HIBP if client CORS fails)
      case 'tool_48': {
        const prefix = String(params.prefix || '').toUpperCase().slice(0, 5);
        if (!/^[0-9A-F]{5}$/.test(prefix)) {
          return NextResponse.json({ error: 'Invalid SHA-1 prefix' }, { status: 400 });
        }
        const res = await fetchWithTimeout(
          `https://api.pwnedpasswords.com/range/${prefix}`,
          { method: 'GET' },
          5000
        );
        if (!res.ok) {
          return NextResponse.json({ error: 'Failed to query HIBP API' }, { status: 502 });
        }
        const text = await res.text();
        return NextResponse.json({ result: text });
      }

      // 55. Software Update Checker (checks npm registry for CyberShell core dependencies)
      case 'tool_55': {
        const packages: Array<{ name: string; current: string }> = [
          { name: 'next', current: '15.5.31' },
          { name: 'react', current: '18.3.1' },
          { name: 'tailwindcss', current: '3.4.1' },
          { name: 'typescript', current: '5.0.0' },
          { name: 'zod', current: '3.24.2' },
          { name: 'lucide-react', current: '0.475.0' },
          { name: 'bcryptjs', current: '2.4.3' },
          { name: 'genkit', current: '1.8.0' },
        ];
        const checks = await Promise.all(
          packages.map(async (pkg) => {
            try {
              const res = await fetchWithTimeout(
                `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/latest`,
                { method: 'GET' },
                4000
              );
              if (!res.ok) return null;
              const data = await res.json();
              const latest = String(data.version || '');
              return {
                package: pkg.name,
                current: pkg.current,
                latest,
                outdated: latest !== '' && latest !== pkg.current,
              };
            } catch {
              return null;
            }
          })
        );
        const valid = checks.filter(Boolean);
        return NextResponse.json({
          result: {
            note: 'Checked CyberShell npm packages via registry.npmjs.org (pip packages are unavailable on Vercel serverless).',
            outdated_count: valid.filter((p) => p!.outdated).length,
            packages: valid,
          },
        });
      }

      default:
        return NextResponse.json(
          { error: `Tool '${toolId}' is not handled by the server API.` },
          { status: 400 }
        );
    }
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

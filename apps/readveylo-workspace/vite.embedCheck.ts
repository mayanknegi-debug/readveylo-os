import dns from 'node:dns/promises';
import net from 'node:net';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

export interface EmbedCheckResponse {
  checked: boolean;
  embeddable: boolean;
  hostname?: string;
  finalUrl?: string;
  reasonCode?: 'x-frame-options' | 'csp-frame-ancestors' | 'unreachable';
  policy?: string;
  message?: string;
}

const REQUEST_TIMEOUT_MS = 4000;
const MAX_REDIRECTS = 3;

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // RFC 1918
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC 1918
  if (a === 192 && b === 168) return true; // RFC 1918
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const cleaned = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const version = net.isIP(cleaned);
  if (version === 4) {
    return isPrivateOrReservedIpv4(cleaned);
  }
  if (version !== 6) {
    return true;
  }
  if (cleaned === '::' || cleaned === '::1') {
    return true;
  }
  if (cleaned.startsWith('::ffff:')) {
    const rest = cleaned.slice('::ffff:'.length);
    if (net.isIP(rest) === 4) {
      return isPrivateOrReservedIpv4(rest);
    }
    const hexParts = rest.split(':');
    if (hexParts.length === 2) {
      const hi = Number.parseInt(hexParts[0], 16);
      const lo = Number.parseInt(hexParts[1], 16);
      if (Number.isFinite(hi) && Number.isFinite(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateOrReservedIpv4(ipv4);
      }
    }
    return true;
  }
  if (cleaned.startsWith('fc') || cleaned.startsWith('fd')) return true; // ULA fc00::/7
  if (/^fe[89ab]/.test(cleaned)) return true; // Link-local fe80::/10
  if (cleaned.startsWith('ff')) return true; // Multicast
  return false;
}

async function assertPublicDestination(targetUrl: URL): Promise<void> {
  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    throw new Error('Only http and https URLs are permitted.');
  }

  const host = targetUrl.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Local or internal hostnames are not permitted.');
  }

  const stripped = host.replace(/^\[|\]$/g, '');
  if (net.isIP(stripped) !== 0) {
    if (isPrivateOrReservedIp(stripped)) {
      throw new Error('Private or loopback IP addresses are not permitted.');
    }
    return;
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length) {
    throw new Error('Host could not be resolved.');
  }
  for (const record of resolved) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Destination resolves to a non-public IP address.');
    }
  }
}

export function evaluateFramingHeaders(
  headers: Headers,
  hostname: string,
  finalUrl: string
): EmbedCheckResponse {
  const xfoRaw = headers.get('x-frame-options');
  if (xfoRaw) {
    const xfo = xfoRaw.trim();
    const upper = xfo.toUpperCase();
    if (upper.includes('DENY') || upper.includes('SAMEORIGIN') || upper.includes('ALLOW-FROM')) {
      return {
        checked: true,
        embeddable: false,
        hostname,
        finalUrl,
        reasonCode: 'x-frame-options',
        policy: `X-Frame-Options: ${xfo}`,
        message: `${hostname} sets X-Frame-Options (${xfo}), so browsers block it from loading inside embedded frames.`,
      };
    }
  }

  const cspRaw = headers.get('content-security-policy');
  if (cspRaw) {
    const directives = cspRaw.split(/;|,/).map((d) => d.trim());
    for (const directive of directives) {
      if (!/^frame-ancestors\b/i.test(directive)) continue;
      const tokens = directive
        .replace(/^frame-ancestors\b/i, '')
        .trim()
        .split(/\s+/)
        .map((t) => t.toLowerCase())
        .filter(Boolean);

      const allowsAnyHttps =
        tokens.includes('*') || tokens.includes('https:') || tokens.includes('http:');
      if (!allowsAnyHttps) {
        const policySummary = directive.length > 90 ? `${directive.slice(0, 87)}...` : directive;
        return {
          checked: true,
          embeddable: false,
          hostname,
          finalUrl,
          reasonCode: 'csp-frame-ancestors',
          policy: policySummary,
          message: `${hostname} restricts framing with Content-Security-Policy (${policySummary}).`,
        };
      }
    }
  }

  return {
    checked: true,
    embeddable: true,
    hostname,
    finalUrl,
  };
}

export async function inspectUrlEmbedSupport(rawUrl: string): Promise<EmbedCheckResponse> {
  let current = new URL(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertPublicDestination(current);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      let response = await fetch(current.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'ReadVeylo-Workspace-EmbedCheck/1.0',
        },
      });

      if (response.status === 405 || response.status === 501) {
        const getController = new AbortController();
        const getTimeout = setTimeout(() => getController.abort(), REQUEST_TIMEOUT_MS);
        try {
          response = await fetch(current.toString(), {
            method: 'GET',
            redirect: 'manual',
            signal: getController.signal,
            headers: {
              'User-Agent': 'ReadVeylo-Workspace-EmbedCheck/1.0',
            },
          });
          // Header inspection only; cancel any response body stream cleanly.
          void response.body?.cancel().catch(() => {});
        } finally {
          clearTimeout(getTimeout);
        }
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return evaluateFramingHeaders(response.headers, current.hostname, current.toString());
        }
        current = new URL(location, current);
        continue;
      }

      return evaluateFramingHeaders(response.headers, current.hostname, current.toString());
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return {
    checked: true,
    embeddable: true,
    hostname: current.hostname,
    finalUrl: current.toString(),
  };
}

function sendJson(res: ServerResponse, statusCode: number, payload: EmbedCheckResponse) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export interface WebSearchResultItem {
  title: string;
  description: string;
  url: string;
}

export interface WebSearchResponse {
  ok: boolean;
  query: string;
  results: WebSearchResultItem[];
  source: string;
}

export async function runOpenWebSearch(rawQuery: string): Promise<WebSearchResponse> {
  const query = rawQuery.trim();
  if (!query) {
    return { ok: false, query: '', results: [], source: 'wikipedia-opensearch' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const endpoint = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      query
    )}&limit=8&namespace=0&format=json`;
    const response = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ReadVeylo-Workspace/0.1 (NEGI SOLTECH)',
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      return { ok: false, query, results: [], source: 'wikipedia-opensearch' };
    }
    const payload = (await response.json()) as [string, string[], string[], string[]];
    const titles = Array.isArray(payload[1]) ? payload[1] : [];
    const descriptions = Array.isArray(payload[2]) ? payload[2] : [];
    const urls = Array.isArray(payload[3]) ? payload[3] : [];

    const results: WebSearchResultItem[] = [];
    for (let i = 0; i < titles.length; i += 1) {
      const title = typeof titles[i] === 'string' ? titles[i] : '';
      const url = typeof urls[i] === 'string' ? urls[i] : '';
      if (!title || !url.startsWith('https://')) continue;
      results.push({
        title,
        description: typeof descriptions[i] === 'string' ? descriptions[i] : '',
        url,
      });
    }

    return { ok: true, query, results, source: 'wikipedia-opensearch' };
  } catch {
    return { ok: false, query, results: [], source: 'wikipedia-opensearch' };
  } finally {
    clearTimeout(timeoutId);
  }
}

function isLocalDevHostHeader(rawHost: string | undefined): boolean {
  const host = (rawHost ?? '').trim().toLowerCase();
  return (
    host === '127.0.0.1' ||
    host.startsWith('127.0.0.1:') ||
    host === 'localhost' ||
    host.startsWith('localhost:') ||
    host === '[::1]' ||
    host.startsWith('[::1]:')
  );
}

export function embedCheckPlugin(): Plugin {
  return {
    name: 'readveylo-embed-check',
    configureServer(server) {
      server.middlewares.use('/api/panel-search', async (req: IncomingMessage, res: ServerResponse, next) => {
        if (req.method !== 'GET') {
          next();
          return;
        }
        if (!isLocalDevHostHeader(req.headers.host)) {
          res.statusCode = 403;
          res.end(JSON.stringify({ ok: false, query: '', results: [] }));
          return;
        }
        const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
        const q = (reqUrl.searchParams.get('q') ?? '').slice(0, 200);
        const searchPayload = await runOpenWebSearch(q);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(searchPayload));
      });

      server.middlewares.use('/api/panel-embed-check', async (req: IncomingMessage, res: ServerResponse, next) => {
        if (req.method !== 'GET') {
          next();
          return;
        }

        if (!isLocalDevHostHeader(req.headers.host)) {
          sendJson(res, 403, { checked: false, embeddable: true });
          return;
        }

        const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
        const target = reqUrl.searchParams.get('url') ?? '';
        if (!target || target.length > 2048) {
          sendJson(res, 400, { checked: false, embeddable: true });
          return;
        }

        let parsedTarget: URL;
        try {
          parsedTarget = new URL(target);
        } catch {
          sendJson(res, 400, { checked: false, embeddable: true });
          return;
        }

        try {
          const result = await inspectUrlEmbedSupport(parsedTarget.toString());
          sendJson(res, 200, result);
        } catch (err) {
          const hostname = parsedTarget.hostname;
          const message = err instanceof Error ? err.message : '';
          if (
            message.includes('Local') ||
            message.includes('Private') ||
            message.includes('non-public') ||
            message.includes('Only http')
          ) {
            sendJson(res, 403, { checked: false, embeddable: true });
            return;
          }
          sendJson(res, 200, {
            checked: true,
            embeddable: false,
            hostname,
            finalUrl: parsedTarget.toString(),
            reasonCode: 'unreachable',
            message: `${hostname} did not respond to the framing check or is currently unreachable.`,
          });
        }
      });
    },
  };
}

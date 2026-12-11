export type UrlValidationResult =
  | { ok: true; url: string; hostname: string }
  | { ok: false; error: string };

export type SearchEngineId = 'duckduckgo' | 'google' | 'bing' | 'wikipedia';

export interface SearchEngineSpec {
  id: SearchEngineId;
  name: string;
  buildSearchUrl: (query: string) => string;
}

export const SEARCH_ENGINES: SearchEngineSpec[] = [
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    buildSearchUrl: (query) => `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
  },
  {
    id: 'google',
    name: 'Google',
    buildSearchUrl: (query) => `https://www.google.com/search?q=${encodeURIComponent(query)}`,
  },
  {
    id: 'bing',
    name: 'Bing',
    buildSearchUrl: (query) => `https://www.bing.com/search?q=${encodeURIComponent(query)}`,
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    buildSearchUrl: (query) =>
      `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`,
  },
];

export type OmniboxParseResult =
  | { ok: true; kind: 'url'; url: string; hostname: string }
  | {
      ok: true;
      kind: 'search';
      query: string;
      engineId: SearchEngineId;
      searchUrl: string;
    }
  | { ok: false; error: string };

export type YouTubeParseResult =
  | {
      ok: true;
      embedUrl: string;
      watchUrl: string;
      videoId: string | null;
      playlistId: string | null;
      normalizedInput: string;
    }
  | { ok: false; error: string };

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '[::1]',
  '::1',
  'tauri.localhost',
  'ipc.localhost',
]);

function isDisallowedIpv4Parts(parts: number[]): boolean {
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isDisallowedHostOrIp(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase();
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return isDisallowedIpv4Parts(host.split('.').map(Number));
  }

  if (host.startsWith('[') && host.endsWith(']')) {
    const inner = host.slice(1, -1).split('%')[0];
    if (!inner || inner === '::' || inner === '::1') return true;
    if (inner.startsWith('fc') || inner.startsWith('fd')) return true;
    if (/^fe[89ab]/.test(inner)) return true;
    if (inner.startsWith('ff')) return true;
    if (inner.startsWith('::ffff:')) {
      const rest = inner.slice('::ffff:'.length);
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(rest)) {
        return isDisallowedIpv4Parts(rest.split('.').map(Number));
      }
      const hexParts = rest.split(':');
      if (hexParts.length === 2) {
        const hi = Number.parseInt(hexParts[0], 16);
        const lo = Number.parseInt(hexParts[1], 16);
        if (Number.isFinite(hi) && Number.isFinite(lo)) {
          return isDisallowedIpv4Parts([
            (hi >> 8) & 0xff,
            hi & 0xff,
            (lo >> 8) & 0xff,
            lo & 0xff,
          ]);
        }
      }
      return true;
    }
  }

  return false;
}

function getAppOrigin(): string | null {
  if (typeof window === 'undefined' || !window.location) return null;
  return window.location.origin;
}

/**
 * Validates external URLs for sandboxed Web Panels.
 * Allows only external public http:/https: origins without embedded credentials
 * so untrusted web content cannot probe local/intranet services or escalate privileges.
 */
export function validateWebUrl(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a website URL (e.g., https://en.wikipedia.org).' };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:') ||
    lower.startsWith('blob:') ||
    lower.startsWith('tauri:') ||
    lower.startsWith('ipc:') ||
    lower.startsWith('about:') ||
    lower.startsWith('view-source:')
  ) {
    return {
      ok: false,
      error: 'Only external http:// and https:// websites are allowed for security.',
    };
  }

  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Enter a valid website address.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only https:// and http:// URLs are supported.' };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: 'URLs containing embedded username or password credentials are not allowed.',
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isDisallowedHostOrIp(hostname)) {
    return {
      ok: false,
      error: 'Local, private, or internal addresses cannot be loaded inside a Web Panel.',
    };
  }

  const appOrigin = getAppOrigin();
  if (appOrigin && parsed.origin === appOrigin) {
    return {
      ok: false,
      error: 'The application host origin cannot be embedded inside a Web Panel.',
    };
  }

  return { ok: true, url: parsed.toString(), hostname };
}

export function getSearchEngineSpec(engineId: SearchEngineId): SearchEngineSpec {
  return SEARCH_ENGINES.find((item) => item.id === engineId) ?? SEARCH_ENGINES[0];
}

/**
 * Parses Web Panel omnibox input into either a validated external URL or a web search query.
 * Dangerous schemes and internal/localhost targets are always rejected before navigating or searching.
 */
export function parseOmniboxInput(
  rawInput: string,
  engineId: SearchEngineId = 'duckduckgo'
): OmniboxParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a website URL or search query.' };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:') ||
    lower.startsWith('blob:') ||
    lower.startsWith('tauri:') ||
    lower.startsWith('ipc:') ||
    lower.startsWith('electron:') ||
    lower.startsWith('chrome:') ||
    lower.startsWith('about:') ||
    lower.startsWith('view-source:')
  ) {
    return {
      ok: false,
      error: 'Only external http:// and https:// websites or web searches are allowed.',
    };
  }

  const hasWhitespace = /\s/.test(trimmed);
  const hasExplicitHttp = /^https?:\/\//i.test(trimmed);
  const hasUnknownScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) && !hasExplicitHttp;
  const hostNoScheme = trimmed.split('/')[0]?.split('?')[0]?.toLowerCase() ?? '';
  const hostWithoutPort = hostNoScheme.replace(/:\d+$/, '');
  const looksInternalHost = !hasWhitespace && isDisallowedHostOrIp(hostWithoutPort);
  const looksLikeDomain =
    !hasWhitespace &&
    (/^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d{1,5})?([/?#].*)?$/.test(trimmed) ||
      /^\d{1,3}(\.\d{1,3}){3}(:\d{1,5})?([/?#].*)?$/.test(trimmed));

  if (hasExplicitHttp || hasUnknownScheme || looksInternalHost || looksLikeDomain) {
    const check = validateWebUrl(trimmed);
    if (!check.ok) return check;
    return { ok: true, kind: 'url', url: check.url, hostname: check.hostname };
  }

  const spec = getSearchEngineSpec(engineId);
  return {
    ok: true,
    kind: 'search',
    query: trimmed,
    engineId: spec.id,
    searchUrl: spec.buildSearchUrl(trimmed),
  };
}

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_PLAYLIST_PATTERN = /^[A-Za-z0-9_-]{10,64}$/;

/**
 * Parses YouTube watch, share, shorts, live, embed, or playlist URLs into
 * YouTube's supported privacy-enhanced embed URL (youtube-nocookie.com).
 */
export function parseYouTubeUrl(rawInput: string): YouTubeParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste a YouTube video link or 11-character video ID.' };
  }

  if (YOUTUBE_ID_PATTERN.test(trimmed)) {
    return {
      ok: true,
      videoId: trimmed,
      playlistId: null,
      embedUrl: `https://www.youtube-nocookie.com/embed/${trimmed}`,
      watchUrl: `https://www.youtube.com/watch?v=${trimmed}`,
      normalizedInput: `https://www.youtube.com/watch?v=${trimmed}`,
    };
  }

  const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Enter a valid YouTube URL or video ID.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only https:// YouTube URLs are supported.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  let videoId: string | null = null;
  const listParam = parsed.searchParams.get('list');
  const playlistId = listParam && YOUTUBE_PLAYLIST_PATTERN.test(listParam) ? listParam : null;

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    if (YOUTUBE_ID_PATTERN.test(seg)) {
      videoId = seg;
    }
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = parsed.searchParams.get('v');
    if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) {
      videoId = vParam;
    } else {
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') &&
        YOUTUBE_ID_PATTERN.test(segments[1])
      ) {
        videoId = segments[1];
      }
    }
  } else {
    return {
      ok: false,
      error: 'Use an official youtube.com or youtu.be link (for non-YouTube sites, use a Web Panel).',
    };
  }

  if (!videoId && !playlistId) {
    return {
      ok: false,
      error: 'Could not find a supported YouTube video or playlist ID in that link.',
    };
  }

  if (videoId) {
    const query = playlistId ? `?list=${encodeURIComponent(playlistId)}` : '';
    return {
      ok: true,
      videoId,
      playlistId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}${query}`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}${playlistId ? `&list=${encodeURIComponent(playlistId)}` : ''}`,
      normalizedInput: trimmed,
    };
  }

  return {
    ok: true,
    videoId: null,
    playlistId,
    embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(playlistId!)}`,
    watchUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId!)}`,
    normalizedInput: trimmed,
  };
}

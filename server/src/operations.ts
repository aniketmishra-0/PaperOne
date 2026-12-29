import { isIP } from 'node:net';
import type { Context, MiddlewareHandler } from 'hono';
import { brotliCompress, constants } from 'node:zlib';
import { promisify } from 'node:util';

const durations: number[] = [];
const attempts = new Map<string, number>();
let resetAt = Date.now() + 60000;

export function latency() {
  const sorted = [...durations].sort((a,b) => a-b);
  return { samples: sorted.length, p95Ms: sorted[Math.ceil(sorted.length * .95) - 1] ?? null };
}

export const trace: MiddlewareHandler = async (c, next) => {
  const start = performance.now();
  const requestId = crypto.randomUUID();
  c.header('X-Request-ID', requestId);
  await next();
  const durationMs = Math.round((performance.now() - start) * 100) / 100;
  if (c.req.path.startsWith('/api/')) {
    if (durations.length === 1000) durations.shift();
    durations.push(durationMs);
  }
  console.log(JSON.stringify({requestId, method:c.req.method, route:c.req.routePath, status:c.res.status, durationMs}));
};

export function exceedsLimit(c: Context, group: string, limit: number) {
  const now = Date.now();
  if (now >= resetAt) {
    attempts.clear();
    resetAt = now + 60000;
  }
  // Trust only the hop appended by a managed ingress. Direct clients use their socket.
  const forwarded = process.env.FLY_APP_NAME
    ? c.req.header('fly-client-ip')
    : process.env.SPACE_ID || process.env.RAILWAY_ENVIRONMENT_ID
      ? c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim()
      : undefined;
  const address = forwarded && isIP(forwarded)
    ? forwarded
    : c.env?.requestIP?.(c.req.raw)?.address ?? 'local';
  const key = group + ':' + address;
  const count = (attempts.get(key) ?? 0) + 1;
  if (attempts.size < 10000 || attempts.has(key)) attempts.set(key, count);
  else return true;
  if (count <= limit) return false;
  c.header('Retry-After', String(Math.ceil((resetAt - now) / 1000)));
  return true;
}

const compress = promisify(brotliCompress);
const pages = new Map<string, {modified:number, content:Promise<Buffer>}>();

export async function htmlResponse(c: Context, path: string) {
  const file = Bun.file(path);
  if (!await file.exists()) return c.notFound();
  const headers = new Headers({'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-cache', Vary:'Accept-Encoding'});
  const accepts = c.req.header('accept-encoding')?.split(',') ?? [];
  if (!accepts.some(item => /^br$/i.test(item.trim()))) return new Response(file, {headers});
  let page = pages.get(path);
  if (page?.modified !== file.lastModified) {
    const content = file.arrayBuffer().then(data => compress(Buffer.from(data), {
      params:{[constants.BROTLI_PARAM_QUALITY]: 5}
    }));
    page = {modified:file.lastModified, content};
    pages.set(path, page);
  }
  try {
    const compressed = await page.content;
    headers.set('Content-Encoding','br');
    return new Response(new Uint8Array(compressed), {headers});
  } catch {
    pages.delete(path);
    return new Response(file, {headers});
  }
}

const breakers = new Map<string, {failures: number; retryAt: number}>();

// Count upstream outages only. Validation and other client errors don't trip the breaker.
export async function requestAI(model: string, options: RequestInit) {
  const breaker = breakers.get(model) ?? {failures: 0, retryAt: 0};
  breakers.set(model, breaker);
  if (Date.now() < breaker.retryAt) return new Response(null, {status:503});
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', options);
    if (response.status >= 500) breaker.failures++;
    else breaker.failures = 0;
    return response;
  } catch (error) {
    breaker.failures++;
    throw error;
  } finally {
    if (breaker.failures >= 5) {
      breaker.retryAt = Date.now() + 30000;
      breaker.failures = 0;
    }
  }
}

import page from './admin.html';
import { INKS } from '../../src/museum/wire';
import { Problem } from './content';
import { Repo } from './github';

const DAYS = 30;
const COOKIE = 'ashleymc';
const text = new TextEncoder();
const json = (body: unknown, status = 200, headers = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const key = (password: string) => crypto.subtle.importKey('raw', text.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

// One home or phone owns a whole IPv6 /64, so count tries for all of it together.
function network(address: string) {
  if (!address.includes(':')) return address;
  const [left, right] = address.split('::').map((half) => half.split(':').filter(Boolean));
  return [...left, ...Array(Math.max(0, 8 - left.length - (right?.length ?? 0))).fill('0'), ...(right ?? [])].slice(0, 4).join(':');
}

async function same(a: string, b: string) {
  const [x, y] = await Promise.all([a, b].map((v) => crypto.subtle.digest('SHA-256', text.encode(v))));
  return crypto.subtle.timingSafeEqual(x, y);
}

async function known(request: Request, password: string) {
  const [until, sign] = (request.headers.get('Cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=(\\d+\\.[0-9a-f]{64})(?:;|$)`))?.[1] ?? '').split('.');
  if (!sign || Number(until) < Date.now()) return false;
  const bytes = Uint8Array.from(sign.match(/../g)!, (pair) => parseInt(pair, 16));
  return crypto.subtle.verify('HMAC', await key(password), bytes, text.encode(until));
}

const cookie = (value: string, seconds: number) => ({ 'Set-Cookie': `${COOKIE}=${value}; Path=/admin; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` });

function show() {
  const nonce = crypto.randomUUID();
  return new Response(page.replaceAll('%NONCE%', nonce), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': `default-src 'none'; img-src 'self' blob: data:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
    },
  });
}

export async function admin(request: Request, env: Env): Promise<Response> {
  const { pathname, origin, searchParams } = new URL(request.url);
  const { ADMIN_PASSWORD: password, GITHUB_TOKEN: token } = env as Env & { ADMIN_PASSWORD?: string; GITHUB_TOKEN?: string };
  const what = `${request.method} ${pathname.slice('/admin'.length)}`;
  if (what === 'GET ' || what === 'GET /') return show();
  if (!password || !token) return json({ error: 'Not set up yet' }, 503);
  if (request.method !== 'GET' && request.headers.get('Origin') !== origin) return json({ error: 'Not allowed' }, 403);

  const wall = env.WALL.getByName('wall');
  try {
    if (what === 'POST /login') {
      const address = network(request.headers.get('CF-Connecting-IP') ?? 'local');
      if (!(await wall.attempt(address))) throw new Problem('Too many tries. Wait 15 minutes', 429);
      const { password: given } = await request.json<{ password: unknown }>();
      if (typeof given !== 'string' || !(await same(given, password))) throw new Problem('Wrong password', 401);
      await wall.passed(address);
      const until = String(Date.now() + DAYS * 86_400_000);
      return json({}, 200, cookie(`${until}.${hex(await crypto.subtle.sign('HMAC', await key(password), text.encode(until)))}`, DAYS * 86_400));
    }
    if (!(await known(request, password))) return json({ error: 'Sign in' }, 401);

    const repo = new Repo(env, token);
    const id = searchParams.get('id') ?? '';
    switch (what) {
      case 'POST /logout': return json({}, 200, cookie('', 0));
      case 'GET /site': { const { base, works, site } = await repo.read(); return json({ base, works, site }); }
      case 'GET /image': return /^[0-9a-f]{40}$/.test(id) ? await repo.image(id) : json({ error: 'Not found' }, 404);
      case 'POST /image': return json({ image: await repo.upload(request.body) });
      case 'POST /publish': return json(await repo.publish(await request.json()));
      case 'GET /progress': return json({ state: /^[0-9a-f]{40}$/.test(id) ? await repo.progress(id) : 'building' });
      case 'GET /drawings': return json({ ...(await wall.everything()), inks: INKS });
      case 'POST /drawings/hang': await wall.allow(id); return json(await wall.everything());
      case 'POST /drawings/delete': await wall.remove(id); return json(await wall.everything());
      case 'POST /drawings/check': await wall.setCheck(searchParams.get('on') === 'true'); return json(await wall.everything());
    }
    return json({ error: 'Not found' }, 404);
  } catch (error) {
    if (error instanceof Problem) return json({ error: error.message }, error.status);
    console.error(error);
    return json({ error: 'Something went wrong. Try again' }, 500);
  }
}

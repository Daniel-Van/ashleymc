import { admin } from './admin';

export { House } from './house';
export { Wall } from './wall';

const HOUSES = 8;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return admin(request, env);
    if (pathname !== '/house') return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!env.ORIGINS.split(' ').includes(request.headers.get('Origin') ?? '')) return new Response('Not allowed', { status: 403 });
    let answer = new Response('Full', { status: 503 });
    for (let i = 1; i <= HOUSES && answer.status === 503; i++) answer = await env.HOUSE.getByName(`ashley-${i}`).fetch(request);
    return answer;
  },
} satisfies ExportedHandler<Env>;

export const houses = (env: Env) => Array.from({ length: HOUSES }, (_, i) => env.HOUSE.getByName(`ashley-${i + 1}`));

import { admin } from './admin';
import { Lobby } from './lobby';

export { House } from './house';
export { Wall } from './wall';

let lobby: Lobby | null = null;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return admin(request, env);
    if (pathname !== '/house') return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!env.ORIGINS.split(' ').includes(request.headers.get('Origin') ?? '')) return new Response('Not allowed', { status: 403 });
    let answer = new Response('Full', { status: 503 });
    lobby ??= new Lobby(Number(env.FLOORS) - 1);
    await lobby.seat(async (house) => {
      answer = await env.HOUSE.getByName(`ashley-${house}`).fetch(request);
      return answer.status !== 503;
    });
    return answer;
  },
} satisfies ExportedHandler<Env>;

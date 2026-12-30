import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'undici';

const PEOPLE = Number(process.env.PEOPLE ?? 400);
const PORT = 8795;
const ORIGIN = 'http://localhost:4321';
const store = await mkdtemp(join(tmpdir(), 'house-'));
const server = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--persist-to', store, '--var', `ORIGINS:${ORIGIN}`], { cwd: new URL('../../server', import.meta.url), stdio: 'ignore', detached: true });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const check = (what, fine) => { console.log(`${fine ? 'ok  ' : 'FAIL'} ${what}`); if (!fine) process.exitCode = 1; };

const enter = () => new Promise((done) => {
  const from = performance.now();
  const guest = { others: new Set(), moves: 0, took: 0 };
  const socket = new WebSocket(`ws://localhost:${PORT}/house`, { headers: { origin: ORIGIN } });
  guest.socket = socket;
  socket.onmessage = ({ data }) => {
    const said = JSON.parse(data);
    if (said.t === 'hello') { guest.id = said.id; said.visitors.forEach(({ id }) => guest.others.add(id)); guest.took = performance.now() - from; done(guest); }
    if (said.t === 'join') guest.others.add(said.visitor.id);
    if (said.t === 'leave') guest.others.delete(said.id);
    if (said.t === 'move') guest.moves += said.all.length;
  };
  socket.onerror = () => done(null);
});

try {
  for (let i = 0; i < 120; i++) { if (await fetch(`http://localhost:${PORT}/`).catch(() => null)) break; await wait(500); }
  const five = await Promise.all(Array.from({ length: 5 }, enter));
  await wait(300);
  check('five friends share one house', five.every((guest) => guest?.others.size === 4));

  const guests = [...five];
  while (guests.length < PEOPLE) guests.push(...await Promise.all(Array.from({ length: Math.min(50, PEOPLE - guests.length) }, enter)));
  const seated = guests.filter(Boolean);
  await wait(500);
  check(`${seated.length} of ${PEOPLE} got in`, seated.length === PEOPLE);
  check(`fullest house holds ${Math.max(...seated.map((guest) => guest.others.size)) + 1}`, seated.every((guest) => guest.others.size < 40));

  for (let i = 0; i < 20; i++) { for (const [n, guest] of seated.entries()) guest.socket.send(JSON.stringify({ t: 'move', at: { place: 'garden', x: 100 + i, y: 200 + (n % 40), z: 0, dir: 'left', walking: true } })); await wait(100); }
  await wait(500);
  check('everyone sees the others walk', seated.every((guest) => guest.moves > 0 || !guest.others.size));
  const took = seated.map((guest) => guest.took).sort((a, b) => a - b);
  console.log(`door to garden: half within ${took[took.length >> 1].toFixed(0)} ms, 95% within ${took[Math.floor(took.length * 0.95)].toFixed(0)} ms`);

  for (const guest of seated) guest.socket.close();
  await wait(1500);
  const next = await enter();
  check('leavers leave', next?.others.size === 0);
  next?.socket.close();
} finally {
  process.kill(-server.pid);
  await wait(500);
  await rm(store, { recursive: true, force: true });
}
process.exit();

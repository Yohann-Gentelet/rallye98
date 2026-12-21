#!/usr/bin/env node
'use strict';
// Multiplayer host for Rallye 98: serves the game's files and relays messages
// between the players of a room over a WebSocket at /mp. No packages needed.
//
//   node server.js [port] [address]
//
// The port defaults to 9898 and the address to every interface, so players on
// the same network can open http://<this machine>:9898. Pass 127.0.0.1 as the
// address to keep it to this machine. On a hosting service the port comes from
// the PORT variable the service sets, and its own front end adds https and wss.
//
// The server knows nothing about the game. It keeps who is in which room, who
// hosts it, the host's last stage setup and each player's last description
// (for late joiners), stamps the start of a race with its own clock, and
// passes everything else on to the rest of the room.
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto'),
  os = require('node:os');

const roomSize = 4,
  maxRooms = 200,
  maxMessage = 4096,
  // A race starts this long after the host asks, so the message reaches everybody first.
  startDelay = 5000,
  // A player who has said nothing for this long is gone.
  silence = 20000,
  // The game sends about 31 messages a second. Far more than that is not the game.
  maxRate = 150,
  maxClients = 800;
const root = __dirname,
  types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const now = () => performance.now();

function serveFile(req, res) {
  let name;
  try {
    name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    name = null;
  }
  if (name === '/') name = '/index.html';
  const installer = name === '/rallye98-ffb.zip' || name === '/rallye98-ffb-windows-x64.zip';
  // Only the game's own pages, scripts and pictures, from this folder alone.
  const file = name && path.join(root, path.normalize(name)),
    ok =
      file &&
      (req.method === 'GET' || req.method === 'HEAD') &&
      path.dirname(file) === root &&
      !path.basename(file).startsWith('.') &&
      path.basename(file) !== 'server.js' &&
      (installer || types[path.extname(file)]);
  if (!ok) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    if (installer) res.setHeader('Content-Disposition', 'attachment; filename="' + path.basename(file) + '"');
    res.writeHead(200, {
      'Content-Type': installer ? 'application/zip' : types[path.extname(file)],
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

// One WebSocket text frame, unmasked as a server sends it.
function frame(text, opcode = 1) {
  const body = Buffer.from(text),
    n = body.length;
  const head = n < 126 ? Buffer.from([0x80 | opcode, n]) : Buffer.from([0x80 | opcode, 126, n >> 8, n & 255]);
  return Buffer.concat([head, body]);
}

const rooms = new Map();
let nextId = 1,
  clients = 0;
// Addresses other machines on the network can reach this one at.
function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
}
function roomCode() {
  for (let tries = 0; tries < 50; tries++) {
    const code = String(crypto.randomInt(10000)).padStart(4, '0');
    if (!rooms.has(code)) return code;
  }
  return null;
}
function send(client, message) {
  if (!client.socket.destroyed) client.socket.write(frame(JSON.stringify(message)));
}
function others(client, message) {
  if (!client.room) return;
  const data = frame(JSON.stringify(message));
  for (const peer of client.room.members.values()) if (peer !== client && !peer.socket.destroyed) peer.socket.write(data);
}
function enter(client, room) {
  client.room = room;
  room.members.set(client.id, client);
  send(client, {
    t: 'room',
    code: room.code,
    you: client.id,
    host: room.host,
    setup: room.setup,
    peers: [...room.members.values()].filter((p) => p !== client).map((p) => ({ id: p.id, info: p.info })),
    lan: bound.lan,
    port: bound.port,
  });
  others(client, { t: 'joined', id: client.id, info: client.info });
}
function leave(client) {
  const room = client.room;
  if (!room) return;
  client.room = null;
  room.members.delete(client.id);
  if (!room.members.size) {
    rooms.delete(room.code);
    return;
  }
  // The longest-standing player takes over an abandoned room.
  if (room.host === client.id) room.host = room.members.keys().next().value;
  const data = frame(JSON.stringify({ t: 'left', id: client.id, host: room.host }));
  for (const peer of room.members.values()) peer.socket.write(data);
}
function handle(client, text) {
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return;
  }
  if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
  const room = client.room;
  if (m.t === 'ping') send(client, { t: 'pong', c: m.c, s: now() });
  else if (m.t === 'host' || m.t === 'join') {
    leave(client);
    client.info = m.info ?? null;
    if (m.t === 'host') {
      const code = rooms.size < maxRooms && roomCode();
      if (!code) return send(client, { t: 'error', why: 'SERVER IS FULL' });
      const made = { code, members: new Map(), host: client.id, setup: m.setup ?? null };
      rooms.set(code, made);
      enter(client, made);
    } else {
      const found = rooms.get(String(m.code));
      if (!found) send(client, { t: 'error', why: 'NO RACE WITH THAT CODE' });
      else if (found.members.size >= roomSize) send(client, { t: 'error', why: 'THAT RACE IS FULL' });
      else enter(client, found);
    }
  } else if (!room) return;
  else if (m.t === 'leave') leave(client);
  else if (m.t === 'me') {
    client.info = m.info ?? null;
    others(client, { t: 'me', from: client.id, info: client.info });
  } else if (m.t === 'setup') {
    if (room.host !== client.id) return;
    room.setup = m.setup ?? null;
    others(client, { t: 'setup', setup: room.setup });
  } else if (m.t === 'start') {
    if (room.host !== client.id) return;
    const data = frame(JSON.stringify({ t: 'start', at: now() + startDelay, order: m.order, setup: room.setup }));
    for (const peer of room.members.values()) peer.socket.write(data);
  } else {
    m.from = client.id;
    others(client, m);
  }
}

function accept(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (
    new URL(req.url, 'http://x').pathname !== '/mp' ||
    !key ||
    req.headers.upgrade?.toLowerCase() !== 'websocket' ||
    clients >= maxClients
  ) {
    socket.destroy();
    return;
  }
  clients++;
  const answer = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + answer + '\r\n\r\n',
  );
  socket.setNoDelay(true);
  const client = { id: nextId++, socket, room: null, info: null, heard: now() };
  let pending = Buffer.alloc(0),
    // Pieces of a message sent in several frames.
    parts = [],
    // Messages in the current second.
    second = 0,
    count = 0,
    open = true;
  const close = () => {
    if (open) clients--;
    open = false;
    clearInterval(watch);
    leave(client);
    socket.destroy();
  };
  const watch = setInterval(() => now() - client.heard > silence && close(), 5000);
  socket.on('data', (chunk) => {
    client.heard = now();
    pending = Buffer.concat([pending, chunk]);
    while (pending.length >= 2) {
      const fin = pending[0] & 0x80,
        opcode = pending[0] & 15,
        masked = pending[1] & 0x80;
      let n = pending[1] & 127,
        at = 2;
      if (n === 126) {
        if (pending.length < 4) return;
        n = pending.readUInt16BE(2);
        at = 4;
      } else if (n === 127) return close();
      // A browser always masks what it sends.
      if (!masked || n > maxMessage) return close();
      if (pending.length < at + 4 + n) return;
      const mask = pending.subarray(at, at + 4),
        body = Buffer.from(pending.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) body[i] ^= mask[i & 3];
      pending = pending.subarray(at + 4 + n);
      if (opcode === 8) return close();
      if (opcode === 9) socket.write(frame(body, 10));
      else if (opcode === 0 || opcode === 1) {
        parts.push(body);
        if (parts.reduce((sum, p) => sum + p.length, 0) > maxMessage) return close();
        if (fin) {
          const text = Buffer.concat(parts).toString('utf8');
          parts = [];
          const s = Math.floor(now() / 1000);
          if (s !== second) (second = s), (count = 0);
          if (++count > maxRate) return close();
          try {
            handle(client, text);
          } catch (error) {
            console.error(error);
          }
        }
      }
    }
  });
  socket.on('close', close);
  socket.on('error', close);
}

const bound = { port: Number(process.argv[2]) || Number(process.env.PORT) || 9898, lan: [] };
const address = process.argv[3] || '0.0.0.0';
const server = http.createServer(serveFile);
server.on('upgrade', accept);
server.listen(bound.port, address, () => {
  bound.port = server.address().port;
  bound.lan = address === '0.0.0.0' ? lanAddresses() : /^127\.|^localhost$/.test(address) ? [] : [address];
  console.log('Rallye 98 multiplayer');
  console.log('  This machine:   http://localhost:' + bound.port);
  for (const a of bound.lan) console.log('  On the network: http://' + a + ':' + bound.port);
  if (!bound.lan.length) console.log('  Only this machine can connect (bound to ' + address + ').');
});

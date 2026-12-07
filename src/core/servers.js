// Minecraft server status (the same "server list ping" the game's multiplayer screen uses),
// plus the partner server list.
const net = require('net');
const dns = require('dns').promises;
const fs = require('fs');
const path = require('path');
const { USER_AGENT } = require('./util');

// The partner list is read from GitHub, so it can change without a new CloudClient release.
// The copy bundled with the app is used when GitHub can't be reached.
const PARTNERS_URL = 'https://raw.githubusercontent.com/LovelyBeeHive/CloudClient/main/partners.json';
const BUNDLED_PARTNERS = path.join(__dirname, '..', '..', 'partners.json');

/** "play.example.com" or "play.example.com:25566" -> { host, port } */
function parseAddress(address) {
  const m = String(address || '').trim().match(/^\[?([^\]\s]+?)\]?(?::(\d{1,5}))?$/);
  if (!m) throw new Error('That isn’t a valid server address.');
  return { host: m[1].toLowerCase(), port: m[2] ? Number(m[2]) : 25565 };
}

/** Where to actually connect: SRV records let "play.example.com" point at another host or port. */
async function resolveAddress({ host, port }, explicitPort) {
  if (!explicitPort && !net.isIP(host)) {
    try {
      const [srv] = await dns.resolveSrv(`_minecraft._tcp.${host}`);
      if (srv) return { host: srv.name, port: srv.port };
    } catch {
      /* no SRV record */
    }
  }
  return { host, port };
}

function varInt(n) {
  const out = [];
  n >>>= 0;
  do {
    let b = n & 0x7f;
    n >>>= 7;
    if (n) b |= 0x80;
    out.push(b);
  } while (n);
  return Buffer.from(out);
}

function readVarInt(buf, offset) {
  let value = 0;
  let shift = 0;
  for (let i = offset; i < buf.length; i++) {
    value |= (buf[i] & 0x7f) << shift;
    if (!(buf[i] & 0x80)) return { value, next: i + 1 };
    shift += 7;
    if (shift > 35) throw new Error('Bad VarInt');
  }
  return null; // need more bytes
}

const packet = (...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([varInt(body.length), body]);
};
const mcString = (s) => {
  const b = Buffer.from(s, 'utf8');
  return Buffer.concat([varInt(b.length), b]);
};

/** Flatten a chat component (or legacy §-coded string) to plain text. */
function plainText(c) {
  if (c == null) return '';
  if (typeof c === 'string') return c.replace(/§./g, '');
  if (Array.isArray(c)) return c.map(plainText).join('');
  return plainText(c.text || '') + (c.extra || []).map(plainText).join('');
}

/** Ask a server for its status. Resolves to { online, players, version, motd, favicon, ping }. */
async function ping(address, { timeout = 5000 } = {}) {
  const parsed = parseAddress(address);
  const target = await resolveAddress(parsed, /:\d+$/.test(String(address).trim()));
  return new Promise((resolve) => {
    const started = Date.now();
    const socket = net.connect(target.port, target.host);
    let data = Buffer.alloc(0);
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeout, () => done({ online: false }));
    socket.on('error', () => done({ online: false }));
    socket.on('connect', () => {
      const port = Buffer.alloc(2);
      port.writeUInt16BE(parsed.port);
      // Handshake (next state 1 = status), then a status request.
      socket.write(packet(varInt(0), varInt(-1), mcString(parsed.host), port, varInt(1)));
      socket.write(packet(varInt(0)));
    });
    socket.on('data', (chunk) => {
      data = Buffer.concat([data, chunk]);
      try {
        const len = readVarInt(data, 0);
        if (!len || data.length < len.next + len.value) return;
        const id = readVarInt(data, len.next);
        const strLen = readVarInt(data, id.next);
        const json = JSON.parse(data.toString('utf8', strLen.next, strLen.next + strLen.value));
        done({
          online: true,
          ping: Date.now() - started,
          players: { online: json.players?.online ?? 0, max: json.players?.max ?? 0 },
          version: plainText(json.version?.name || ''),
          motd: plainText(json.description).replace(/\s+/g, ' ').trim(),
          favicon: typeof json.favicon === 'string' && json.favicon.startsWith('data:image/png;base64,') ? json.favicon : null,
        });
      } catch {
        done({ online: false });
      }
    });
  });
}

async function loadPartners() {
  try {
    const res = await fetch(PARTNERS_URL, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list)) return list;
    }
  } catch {
    /* offline or not published yet */
  }
  try {
    return JSON.parse(fs.readFileSync(BUNDLED_PARTNERS, 'utf8'));
  } catch {
    return [];
  }
}

module.exports = { parseAddress, ping, loadPartners, plainText };

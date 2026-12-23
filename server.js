const express = require('express');
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT) || 3000;
const COUNTERS = [1, 2, 3, 4];

const SERVICES = [
  { code: 'A', name: 'Tunai', desc: 'Setoran, penarikan, dan transfer' },
  { code: 'B', name: 'Non Tunai', desc: 'Pembukaan rekening dan layanan kartu' },
  { code: 'C', name: 'Customer Service', desc: 'Informasi dan pengaduan' },
];
const SERVICE_CODES = SERVICES.map((s) => s.code);

const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function freshState() {
  const lastNumber = {};
  for (const code of SERVICE_CODES) lastNumber[code] = 0;
  return { date: todayStr(), seq: 0, lastNumber, tickets: [] };
}

function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.date === todayStr() && Array.isArray(parsed.tickets) && parsed.lastNumber) {
      return parsed;
    }
  } catch (err) {
    // Belum ada file state, gunakan state baru
  }
  return freshState();
}

let state = loadState();

function saveState() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
  } catch (err) {
    console.error('Gagal menyimpan state:', err.message);
  }
}

function counterName(counter) {
  return `Teller ${counter}`;
}

function currentAt(counter) {
  return state.tickets.find((t) => t.status === 'called' && t.counter === counter) || null;
}

function publicState() {
  const waiting = {};
  for (const code of SERVICE_CODES) {
    waiting[code] = state.tickets
      .filter((t) => t.service === code && t.status === 'waiting')
      .sort((a, b) => a.createdAt - b.createdAt);
  }
  const calls = state.tickets
    .filter((t) => (t.status === 'called' || t.status === 'done') && t.calledAt)
    .sort((a, b) => b.calledAt - a.calledAt)
    .slice(0, 12);
  const counters = {};
  for (const c of COUNTERS) counters[c] = { current: currentAt(c) };
  return { date: state.date, services: SERVICES, waiting, calls, counters };
}

function broadcast() {
  io.emit('state', publicState());
}

function ensureDate() {
  if (state.date !== todayStr()) {
    state = freshState();
    saveState();
    broadcast();
    return true;
  }
  return false;
}

function takeTicket(serviceCode) {
  const svc = SERVICES.find((s) => s.code === serviceCode);
  if (!svc) return { ok: false, error: 'Layanan tidak dikenal.' };
  ensureDate();
  state.seq += 1;
  state.lastNumber[serviceCode] += 1;
  const number = `${serviceCode}-${String(state.lastNumber[serviceCode]).padStart(3, '0')}`;
  const ticket = {
    id: state.seq,
    number,
    service: serviceCode,
    serviceName: svc.name,
    status: 'waiting',
    counter: null,
    createdAt: Date.now(),
    calledAt: null,
    doneAt: null,
  };
  state.tickets.push(ticket);
  const position = state.tickets.filter(
    (t) => t.status === 'waiting' && t.service === serviceCode && t.id !== ticket.id
  ).length;
  saveState();
  broadcast();
  return { ok: true, ticket, position };
}

function callNext(counterInput, serviceFilter) {
  const counter = Number(counterInput);
  if (!COUNTERS.includes(counter)) return { ok: false, error: 'Counter tidak valid.' };
  if (serviceFilter && !SERVICE_CODES.includes(serviceFilter)) {
    return { ok: false, error: 'Layanan tidak valid.' };
  }
  ensureDate();
  const candidates = state.tickets
    .filter((t) => t.status === 'waiting' && (!serviceFilter || t.service === serviceFilter))
    .sort((a, b) => a.createdAt - b.createdAt);
  if (!candidates.length) return { ok: false, error: 'Tidak ada antrian yang menunggu.' };

  const ticket = candidates[0];
  const current = currentAt(counter);
  if (current) {
    current.status = 'done';
    current.doneAt = Date.now();
  }
  ticket.status = 'called';
  ticket.counter = counter;
  ticket.calledAt = Date.now();
  saveState();
  broadcast();

  io.emit('announce', {
    ticket,
    counterName: counterName(counter),
    kind: 'call',
    at: Date.now(),
  });
  return { ok: true, ticket };
}

function recall(counterInput) {
  const counter = Number(counterInput);
  if (!COUNTERS.includes(counter)) return { ok: false, error: 'Counter tidak valid.' };
  ensureDate();
  const current = currentAt(counter);
  if (!current) return { ok: false, error: 'Tidak ada nomor yang sedang dipanggil di counter ini.' };
  io.emit('announce', {
    ticket: current,
    counterName: counterName(counter),
    kind: 'recall',
    at: Date.now(),
  });
  return { ok: true, ticket: current };
}

function finishTicket(counterInput) {
  const counter = Number(counterInput);
  if (!COUNTERS.includes(counter)) return { ok: false, error: 'Counter tidak valid.' };
  ensureDate();
  const current = currentAt(counter);
  if (!current) return { ok: false, error: 'Tidak ada nomor yang sedang dilayani.' };
  current.status = 'done';
  current.doneAt = Date.now();
  saveState();
  broadcast();
  return { ok: true, ticket: current };
}

function skipTicket(counterInput) {
  const counter = Number(counterInput);
  if (!COUNTERS.includes(counter)) return { ok: false, error: 'Counter tidak valid.' };
  ensureDate();
  const current = currentAt(counter);
  if (!current) return { ok: false, error: 'Tidak ada nomor yang sedang dilayani.' };
  current.status = 'skipped';
  current.skippedAt = Date.now();
  saveState();
  broadcast();
  return { ok: true, ticket: current };
}

function resetAll() {
  state = freshState();
  saveState();
  broadcast();
}

function lanAddresses() {
  const result = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) result.push(net.address);
    }
  }
  return result;
}

app.get('/api/info', (req, res) => {
  res.json({ port: PORT, addresses: lanAddresses() });
});

io.on('connection', (socket) => {
  const reply = (ack, data) => {
    if (typeof ack === 'function') ack(data);
  };

  socket.emit('state', publicState());

  socket.on('kiosk:take', (payload, ack) => {
    reply(ack, takeTicket(payload && payload.service));
  });
  socket.on('teller:call', (payload, ack) => {
    reply(ack, callNext(payload && payload.counter, (payload && payload.service) || null));
  });
  socket.on('teller:recall', (payload, ack) => {
    reply(ack, recall(payload && payload.counter));
  });
  socket.on('teller:done', (payload, ack) => {
    reply(ack, finishTicket(payload && payload.counter));
  });
  socket.on('teller:skip', (payload, ack) => {
    reply(ack, skipTicket(payload && payload.counter));
  });
  socket.on('admin:reset', (payload, ack) => {
    const cb = typeof payload === 'function' ? payload : ack;
    resetAll();
    if (typeof cb === 'function') cb({ ok: true });
  });
});

setInterval(ensureDate, 30000);

server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('Sistem Antrian Bank berjalan');
  console.log(`  Lokal   : http://localhost:${PORT}`);
  for (const ip of lanAddresses()) {
    console.log(`  Jaringan: http://${ip}:${PORT}`);
  }
  console.log('');
  console.log(`  Kiosk   : http://localhost:${PORT}/kiosk.html`);
  console.log(`  Display : http://localhost:${PORT}/display.html`);
  console.log(`  Teller  : http://localhost:${PORT}/teller.html`);
  console.log('');
});

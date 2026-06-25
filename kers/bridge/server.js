const { spawn }    = require('child_process');
const WebSocket    = require('ws');
const path         = require('path');

const PORT         = 8080;
const CPP_BINARY   = path.join(
    __dirname,
    '../cpp/build',
    process.platform === 'win32' ? 'kers_sim.exe' : 'kers_sim'
);

// ── WebSocket server ──────────────────────────────────────────────
const wss = new WebSocket.Server({ port: PORT });
console.log(`[bridge] WebSocket server listening on ws://localhost:${PORT}`);

let simProcess  = null;
let clients     = new Set();
let latestFrame = null;
let simRunning  = false;

// ── Broadcast to all connected clients ───────────────────────────
function broadcast(data) {
    const msg = typeof data === 'string' ? data : JSON.stringify(data);
    for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(msg);
        }
    }
}

// ── Spawn C++ simulation process ─────────────────────────────────
function startSim() {
    if (simProcess) return;

    console.log('[bridge] Starting C++ simulation...');
    simProcess = spawn(CPP_BINARY, [], { stdio: ['pipe', 'pipe', 'pipe'] });

    // Stream JSON frames from C++ stdout → WebSocket clients
    let buffer = '';
    simProcess.stdout.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete line

        for (const line of lines) {
            if (!line.trim()) continue;
            try {
                const frame = JSON.parse(line);
                latestFrame = frame;
                broadcast({ type: 'frame', data: frame });
            } catch (e) {
                console.error('[bridge] JSON parse error:', e.message, '|', line.slice(0, 80));
            }
        }
    });

    simProcess.stderr.on('data', (d) => {
        console.error('[sim]', d.toString().trim());
    });

    simProcess.on('close', (code) => {
        console.log(`[bridge] Simulation exited with code ${code}`);
        simProcess = null;
        simRunning = false;
        broadcast({ type: 'status', running: false });
    });

    simRunning = true;
    broadcast({ type: 'status', running: true });
}

// ── Stop simulation ───────────────────────────────────────────────
function stopSim() {
    if (!simProcess) return;
    simProcess.kill('SIGTERM');
    simProcess = null;
    simRunning = false;
    broadcast({ type: 'status', running: false });
    console.log('[bridge] Simulation stopped.');
}

// ── Send command to C++ sim via stdin ────────────────────────────
function sendCommand(cmd) {
    if (simProcess && simProcess.stdin.writable) {
        simProcess.stdin.write(cmd + '\n');
    }
}

// ── Handle incoming WebSocket connections ─────────────────────────
wss.on('connection', (ws) => {
    clients.add(ws);
    console.log(`[bridge] Client connected (total: ${clients.size})`);

    // Send current state to new client
    ws.send(JSON.stringify({ type: 'status', running: simRunning }));
    if (latestFrame) {
        ws.send(JSON.stringify({ type: 'frame', data: latestFrame }));
    }

    ws.on('message', (msg) => {
        try {
            const { action } = JSON.parse(msg);
            console.log(`[bridge] Action: ${action}`);
            switch (action) {
                case 'start':  startSim();  break;
                case 'stop':   stopSim();   break;
                case 'reset':
                    stopSim();
                    setTimeout(startSim, 300);
                    break;
                default:
                    sendCommand(action);
            }
        } catch (e) {
            console.error('[bridge] Invalid message:', e.message);
        }
    });

    ws.on('close', () => {
        clients.delete(ws);
        console.log(`[bridge] Client disconnected (total: ${clients.size})`);
    });
});

// Auto-start sim when bridge launches
startSim();

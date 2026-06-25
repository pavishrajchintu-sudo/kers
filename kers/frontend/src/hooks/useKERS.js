import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = 'ws://localhost:8080';

export function useKERS() {
    const [frame, setFrame]       = useState(null);
    const [running, setRunning]   = useState(false);
    const [connected, setConnected] = useState(false);
    const [history, setHistory]   = useState([]);  // last 120 frames for charts
    const ws = useRef(null);

    const send = useCallback((action) => {
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ action }));
        }
    }, []);

    useEffect(() => {
        function connect() {
            const socket = new WebSocket(WS_URL);
            ws.current = socket;

            socket.onopen = () => {
                setConnected(true);
                console.log('[KERS] Connected to bridge');
            };

            socket.onmessage = (evt) => {
                const msg = JSON.parse(evt.data);
                if (msg.type === 'frame') {
                    setFrame(msg.data);
                    setHistory(prev => {
                        const next = [...prev, {
                            t: msg.data.economics.simTimeS,
                            rpm: msg.data.flywheel.rpm,
                            soc: msg.data.battery.soc,
                            temp: msg.data.battery.temperature,
                            sulph: msg.data.battery.sulphationIndex,
                            motorPower: msg.data.vehicle.motorPower,
                            regenPower: msg.data.vehicle.regenPower,
                            speed: msg.data.vehicle.velocityKmh,
                            flywheelKE: msg.data.flywheel.kineticEnergy,
                        }];
                        return next.length > 120 ? next.slice(-120) : next;
                    });
                } else if (msg.type === 'status') {
                    setRunning(msg.running);
                }
            };

            socket.onclose = () => {
                setConnected(false);
                console.log('[KERS] Disconnected, retrying in 2s...');
                setTimeout(connect, 2000);
            };

            socket.onerror = (err) => {
                console.error('[KERS] WS error:', err);
                socket.close();
            };
        }

        connect();
        return () => {
            if (ws.current) ws.current.close();
        };
    }, []);

    return {
        frame,
        running,
        connected,
        history,
        start:  () => send('start'),
        stop:   () => send('stop'),
        reset:  () => send('reset'),
    };
}

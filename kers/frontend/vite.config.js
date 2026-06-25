import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5178,
        // Proxy WebSocket to bridge
        proxy: {
            '/ws': {
                target: 'ws://localhost:8080',
                ws: true,
            }
        }
    }
});

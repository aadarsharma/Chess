import { WebSocketServer } from 'ws';
import { GameManager } from './GameManager';

const wss = new WebSocketServer({ port: Number(process.env.PORT) || 8080, maxPayload: 4096 });

const gameManager = new GameManager();

wss.on('connection', function connection(ws) {
    gameManager.addUser(ws);
    ws.on('close', () => gameManager.removeUser(ws));
    // Without a listener, a malformed frame would crash the process
    ws.on('error', console.error);
});

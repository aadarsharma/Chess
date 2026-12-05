"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ws_1 = require("ws");
const GameManager_1 = require("./GameManager");
const wss = new ws_1.WebSocketServer({ port: Number(process.env.PORT) || 8080, maxPayload: 4096 });
const gameManager = new GameManager_1.GameManager();
wss.on('connection', function connection(ws) {
    gameManager.addUser(ws);
    ws.on('close', () => gameManager.removeUser(ws));
    // Without a listener, a malformed frame would crash the process
    ws.on('error', console.error);
});

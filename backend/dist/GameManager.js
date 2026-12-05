"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameManager = void 0;
const crypto_1 = require("crypto");
const messages_1 = require("./messages");
const Game_1 = require("./Game");
class GameManager {
    constructor() {
        this.games = [];
        // One public queue per time control
        this.queues = new Map();
        // Private games waiting for a friend, by invite code
        this.rooms = new Map();
    }
    addUser(socket) {
        this.addHandler(socket);
    }
    removeUser(socket) {
        var _a;
        this.stopWaiting(socket);
        (_a = this.findGame(socket)) === null || _a === void 0 ? void 0 : _a.abandon(socket);
    }
    findGame(socket) {
        return this.games.find(game => game.has(socket));
    }
    stopWaiting(socket) {
        for (const map of [this.queues, this.rooms]) {
            map.forEach((waiting, key) => {
                if (waiting.socket === socket) {
                    map.delete(key);
                }
            });
        }
    }
    startGame(first, second, time) {
        const [white, black] = Math.random() < 0.5 ? [first, second] : [second, first];
        const game = new Game_1.Game(white, black, Game_1.TIME_CONTROLS[time], ended => {
            this.games = this.games.filter(g => g !== ended);
        });
        this.games.push(game);
    }
    join(socket, payload) {
        if (this.findGame(socket)) {
            return;
        }
        this.stopWaiting(socket);
        const name = clean(payload === null || payload === void 0 ? void 0 : payload.name, 20) || "Anonymous";
        const time = Object.prototype.hasOwnProperty.call(Game_1.TIME_CONTROLS, payload === null || payload === void 0 ? void 0 : payload.time) ? payload.time : "none";
        const player = { socket, name };
        const room = payload === null || payload === void 0 ? void 0 : payload.room;
        if ((room === null || room === void 0 ? void 0 : room.action) === "create") {
            const code = (0, crypto_1.randomBytes)(4).toString("hex");
            this.rooms.set(code, Object.assign(Object.assign({}, player), { time }));
            send(socket, messages_1.ROOM_CREATED, { code });
        }
        else if ((room === null || room === void 0 ? void 0 : room.code) !== undefined) {
            const host = this.rooms.get(String(room.code));
            if (!host) {
                send(socket, messages_1.ROOM_ERROR, { message: "That invite is no longer available." });
                return;
            }
            this.rooms.delete(String(room.code));
            this.startGame(host, player, host.time);
        }
        else {
            const waiting = this.queues.get(time);
            if (waiting) {
                this.queues.delete(time);
                this.startGame(waiting, player, time);
            }
            else {
                this.queues.set(time, Object.assign(Object.assign({}, player), { time }));
            }
        }
    }
    addHandler(socket) {
        socket.on('message', (data) => {
            let message;
            try {
                message = JSON.parse(data.toString());
            }
            catch (e) {
                return;
            }
            const payload = message === null || message === void 0 ? void 0 : message.payload;
            const game = this.findGame(socket);
            switch (message === null || message === void 0 ? void 0 : message.type) {
                case messages_1.INIT_GAME:
                    this.join(socket, payload);
                    break;
                case messages_1.CANCEL:
                    this.stopWaiting(socket);
                    break;
                case messages_1.MOVE: {
                    const move = payload === null || payload === void 0 ? void 0 : payload.move;
                    if (typeof (move === null || move === void 0 ? void 0 : move.from) === "string" && typeof (move === null || move === void 0 ? void 0 : move.to) === "string") {
                        game === null || game === void 0 ? void 0 : game.makeMove(socket, move);
                    }
                    break;
                }
                case messages_1.RESIGN:
                    game === null || game === void 0 ? void 0 : game.resign(socket);
                    break;
                case messages_1.DRAW_OFFER:
                    game === null || game === void 0 ? void 0 : game.offerDraw(socket);
                    break;
                case messages_1.DRAW_ACCEPT:
                case messages_1.DRAW_DECLINE:
                    game === null || game === void 0 ? void 0 : game.answerDraw(socket, message.type === messages_1.DRAW_ACCEPT);
                    break;
                case messages_1.CHAT: {
                    const text = clean(payload === null || payload === void 0 ? void 0 : payload.text, 200);
                    if (text) {
                        game === null || game === void 0 ? void 0 : game.chat(socket, text);
                    }
                    break;
                }
            }
        });
    }
}
exports.GameManager = GameManager;
function clean(value, max) {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function send(socket, type, payload) {
    socket.send(JSON.stringify({ type, payload }));
}

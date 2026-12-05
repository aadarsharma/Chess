"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameManager = void 0;
const messages_1 = require("./messages");
const Game_1 = require("./Game");
class GameManager {
    constructor() {
        this.games = [];
        this.pendingUser = null;
        this.users = [];
    }
    addUser(socket) {
        this.users.push(socket);
        this.addHandler(socket);
    }
    removeUser(socket) {
        this.users = this.users.filter(user => user !== socket);
        if (this.pendingUser === socket) {
            this.pendingUser = null;
        }
        const game = this.findGame(socket);
        if (game) {
            game.abandon(socket);
            this.removeGame(game);
        }
    }
    findGame(socket) {
        return this.games.find(game => game.player1 === socket || game.player2 === socket);
    }
    removeGame(game) {
        this.games = this.games.filter(g => g !== game);
    }
    addHandler(socket) {
        socket.on('message', (data) => {
            var _a;
            let message;
            try {
                message = JSON.parse(data.toString());
            }
            catch (e) {
                return;
            }
            if ((message === null || message === void 0 ? void 0 : message.type) === messages_1.INIT_GAME) {
                // Ignore repeat requests from someone already waiting or playing
                if (this.pendingUser === socket || this.findGame(socket)) {
                    return;
                }
                if (this.pendingUser) {
                    const game = new Game_1.Game(this.pendingUser, socket);
                    this.games.push(game);
                    this.pendingUser = null;
                }
                else {
                    this.pendingUser = socket;
                }
            }
            if ((message === null || message === void 0 ? void 0 : message.type) === messages_1.MOVE) {
                const move = (_a = message.payload) === null || _a === void 0 ? void 0 : _a.move;
                if (typeof (move === null || move === void 0 ? void 0 : move.from) !== "string" || typeof (move === null || move === void 0 ? void 0 : move.to) !== "string") {
                    return;
                }
                const game = this.findGame(socket);
                if (game) {
                    game.makeMove(socket, move);
                    if (game.board.isGameOver()) {
                        this.removeGame(game);
                    }
                }
            }
        });
    }
}
exports.GameManager = GameManager;

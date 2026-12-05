"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Game = void 0;
const ws_1 = require("ws");
const chess_js_1 = require("chess.js");
const messages_1 = require("./messages");
class Game {
    constructor(player1, player2) {
        this.player1 = player1;
        this.player2 = player2;
        this.board = new chess_js_1.Chess();
        this.startTime = new Date();
        this.send(this.player1, messages_1.INIT_GAME, { color: "white" });
        this.send(this.player2, messages_1.INIT_GAME, { color: "black" });
    }
    makeMove(socket, move) {
        const current = this.board.turn() === "w" ? this.player1 : this.player2;
        if (socket !== current) {
            return;
        }
        try {
            this.board.move(move);
        }
        catch (e) {
            return;
        }
        const opponent = socket === this.player1 ? this.player2 : this.player1;
        this.send(opponent, messages_1.MOVE, move);
        if (this.board.isGameOver()) {
            // After checkmate, the side to move is the loser
            const winner = !this.board.isCheckmate() ? null
                : this.board.turn() === "w" ? "black" : "white";
            const reason = this.board.isCheckmate() ? "checkmate" : "draw";
            this.send(this.player1, messages_1.GAME_OVER, { winner, reason });
            this.send(this.player2, messages_1.GAME_OVER, { winner, reason });
        }
    }
    abandon(leaver) {
        const winner = leaver === this.player1 ? "black" : "white";
        const opponent = leaver === this.player1 ? this.player2 : this.player1;
        this.send(opponent, messages_1.GAME_OVER, { winner, reason: "opponent_left" });
    }
    send(socket, type, payload) {
        if (socket.readyState === ws_1.WebSocket.OPEN) {
            socket.send(JSON.stringify({ type, payload }));
        }
    }
}
exports.Game = Game;

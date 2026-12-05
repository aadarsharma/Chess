"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Game = exports.TIME_CONTROLS = void 0;
const ws_1 = require("ws");
const chess_js_1 = require("chess.js");
const messages_1 = require("./messages");
exports.TIME_CONTROLS = {
    "none": null,
    "1-0": { initial: 60000, increment: 0 },
    "3-2": { initial: 180000, increment: 2000 },
    "5-0": { initial: 300000, increment: 0 },
    "10-0": { initial: 600000, increment: 0 },
};
const other = (color) => color === "w" ? "b" : "w";
const colorName = (color) => color === "w" ? "white" : "black";
class Game {
    constructor(white, black, time, onEnd) {
        var _a;
        this.onEnd = onEnd;
        this.board = new chess_js_1.Chess();
        this.turnStarted = Date.now();
        this.timer = null;
        this.drawOffer = null;
        this.over = false;
        this.players = { w: white, b: black };
        this.clock = time ? { w: time.initial, b: time.initial } : null;
        this.increment = (_a = time === null || time === void 0 ? void 0 : time.increment) !== null && _a !== void 0 ? _a : 0;
        for (const color of ["w", "b"]) {
            this.send(color, messages_1.INIT_GAME, {
                color: colorName(color),
                opponent: this.players[other(color)].name,
                clock: this.clock
            });
        }
        this.startTimer();
    }
    has(socket) {
        return this.players.w.socket === socket || this.players.b.socket === socket;
    }
    makeMove(socket, move) {
        const color = this.board.turn();
        if (this.over || this.colorOf(socket) !== color) {
            return;
        }
        const elapsed = Date.now() - this.turnStarted;
        if (this.clock && elapsed >= this.clock[color]) {
            this.timeout(color);
            return;
        }
        try {
            this.board.move(move);
        }
        catch (e) {
            return;
        }
        if (this.clock) {
            this.clock[color] += this.increment - elapsed;
        }
        this.turnStarted = Date.now();
        // Moving declines any draw offer from the opponent
        if (this.drawOffer !== color) {
            this.drawOffer = null;
        }
        this.send(other(color), messages_1.MOVE, { from: move.from, to: move.to, promotion: move.promotion, clock: this.clock });
        this.send(color, "clock", { clock: this.clock });
        if (this.board.isCheckmate()) {
            this.end(color, "checkmate");
        }
        else if (this.board.isStalemate()) {
            this.end(null, "stalemate");
        }
        else if (this.board.isInsufficientMaterial()) {
            this.end(null, "insufficient material");
        }
        else if (this.board.isThreefoldRepetition()) {
            this.end(null, "repetition");
        }
        else if (this.board.isDraw()) {
            this.end(null, "fifty-move rule");
        }
        else {
            this.startTimer();
        }
    }
    resign(socket) {
        const color = this.colorOf(socket);
        if (color) {
            this.end(other(color), "resignation");
        }
    }
    offerDraw(socket) {
        const color = this.colorOf(socket);
        if (!color || this.drawOffer) {
            return;
        }
        this.drawOffer = color;
        this.send(other(color), messages_1.DRAW_OFFER, {});
    }
    answerDraw(socket, accept) {
        const color = this.colorOf(socket);
        if (!color || this.drawOffer !== other(color)) {
            return;
        }
        this.drawOffer = null;
        if (accept) {
            this.end(null, "agreement");
        }
        else {
            this.send(other(color), messages_1.DRAW_DECLINE, {});
        }
    }
    chat(socket, text) {
        const color = this.colorOf(socket);
        if (!color) {
            return;
        }
        for (const to of ["w", "b"]) {
            this.send(to, messages_1.CHAT, { mine: to === color, from: this.players[color].name, text });
        }
    }
    abandon(leaver) {
        const color = this.colorOf(leaver);
        if (color) {
            this.end(other(color), "opponent left");
        }
    }
    colorOf(socket) {
        return this.players.w.socket === socket ? "w" : this.players.b.socket === socket ? "b" : null;
    }
    startTimer() {
        if (this.timer) {
            clearTimeout(this.timer);
        }
        this.turnStarted = Date.now();
        if (this.clock) {
            const color = this.board.turn();
            this.timer = setTimeout(() => this.timeout(color), this.clock[color]);
        }
    }
    timeout(color) {
        if (this.clock) {
            this.clock[color] = 0;
        }
        // A lone king can't win on time
        const pieces = this.board.board().flat().filter(piece => (piece === null || piece === void 0 ? void 0 : piece.color) === other(color));
        this.end(pieces.length > 1 ? other(color) : null, "time");
    }
    end(winner, reason) {
        if (this.over) {
            return;
        }
        this.over = true;
        // Charge the side to move for the time used before the game ended
        if (this.clock) {
            const color = this.board.turn();
            this.clock[color] = Math.max(0, this.clock[color] - (Date.now() - this.turnStarted));
        }
        if (this.timer) {
            clearTimeout(this.timer);
        }
        for (const color of ["w", "b"]) {
            this.send(color, messages_1.GAME_OVER, { winner: winner && colorName(winner), reason, clock: this.clock });
        }
        this.onEnd(this);
    }
    send(color, type, payload) {
        const { socket } = this.players[color];
        if (socket.readyState === ws_1.WebSocket.OPEN) {
            socket.send(JSON.stringify({ type, payload }));
        }
    }
}
exports.Game = Game;

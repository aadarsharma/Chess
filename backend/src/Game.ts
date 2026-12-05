import { WebSocket } from "ws";
import { Chess } from "chess.js";
import { CHAT, DRAW_DECLINE, DRAW_OFFER, GAME_OVER, INIT_GAME, MOVE } from "./messages";

export type Move = {
    from: string,
    to: string,
    promotion?: string
};

export type TimeControl = { initial: number, increment: number } | null;

export const TIME_CONTROLS: Record<string, TimeControl> = {
    "none": null,
    "1-0": { initial: 60_000, increment: 0 },
    "3-2": { initial: 180_000, increment: 2_000 },
    "5-0": { initial: 300_000, increment: 0 },
    "10-0": { initial: 600_000, increment: 0 },
};

export type Player = { socket: WebSocket, name: string };

type Color = "w" | "b";
const other = (color: Color): Color => color === "w" ? "b" : "w";
const colorName = (color: Color) => color === "w" ? "white" : "black";

export class Game {
    private board = new Chess();
    private players: Record<Color, Player>;
    private clock: Record<Color, number> | null;
    private increment: number;
    private turnStarted = Date.now();
    private timer: NodeJS.Timeout | null = null;
    private drawOffer: Color | null = null;
    private over = false;

    constructor(white: Player, black: Player, time: TimeControl, private onEnd: (game: Game) => void) {
        this.players = { w: white, b: black };
        this.clock = time ? { w: time.initial, b: time.initial } : null;
        this.increment = time?.increment ?? 0;
        for(const color of ["w", "b"] as const) {
            this.send(color, INIT_GAME, {
                color: colorName(color),
                opponent: this.players[other(color)].name,
                clock: this.clock
            });
        }
        this.startTimer();
    }

    has(socket: WebSocket) {
        return this.players.w.socket === socket || this.players.b.socket === socket;
    }

    makeMove(socket: WebSocket, move: Move) {
        const color = this.board.turn() as Color;
        if(this.over || this.colorOf(socket) !== color) {
            return;
        }
        const elapsed = Date.now() - this.turnStarted;
        if(this.clock && elapsed >= this.clock[color]) {
            this.timeout(color);
            return;
        }
        try {
            this.board.move(move);
        } catch(e) {
            return;
        }
        if(this.clock) {
            this.clock[color] += this.increment - elapsed;
        }
        this.turnStarted = Date.now();
        // Moving declines any draw offer from the opponent
        if(this.drawOffer !== color) {
            this.drawOffer = null;
        }

        this.send(other(color), MOVE, { from: move.from, to: move.to, promotion: move.promotion, clock: this.clock });
        this.send(color, "clock", { clock: this.clock });

        if(this.board.isCheckmate()) {
            this.end(color, "checkmate");
        } else if(this.board.isStalemate()) {
            this.end(null, "stalemate");
        } else if(this.board.isInsufficientMaterial()) {
            this.end(null, "insufficient material");
        } else if(this.board.isThreefoldRepetition()) {
            this.end(null, "repetition");
        } else if(this.board.isDraw()) {
            this.end(null, "fifty-move rule");
        } else {
            this.startTimer();
        }
    }

    resign(socket: WebSocket) {
        const color = this.colorOf(socket);
        if(color) {
            this.end(other(color), "resignation");
        }
    }

    offerDraw(socket: WebSocket) {
        const color = this.colorOf(socket);
        if(!color || this.drawOffer) {
            return;
        }
        this.drawOffer = color;
        this.send(other(color), DRAW_OFFER, {});
    }

    answerDraw(socket: WebSocket, accept: boolean) {
        const color = this.colorOf(socket);
        if(!color || this.drawOffer !== other(color)) {
            return;
        }
        this.drawOffer = null;
        if(accept) {
            this.end(null, "agreement");
        } else {
            this.send(other(color), DRAW_DECLINE, {});
        }
    }

    chat(socket: WebSocket, text: string) {
        const color = this.colorOf(socket);
        if(!color) {
            return;
        }
        for(const to of ["w", "b"] as const) {
            this.send(to, CHAT, { mine: to === color, from: this.players[color].name, text });
        }
    }

    abandon(leaver: WebSocket) {
        const color = this.colorOf(leaver);
        if(color) {
            this.end(other(color), "opponent left");
        }
    }

    private colorOf(socket: WebSocket): Color | null {
        return this.players.w.socket === socket ? "w" : this.players.b.socket === socket ? "b" : null;
    }

    private startTimer() {
        if(this.timer) {
            clearTimeout(this.timer);
        }
        this.turnStarted = Date.now();
        if(this.clock) {
            const color = this.board.turn() as Color;
            this.timer = setTimeout(() => this.timeout(color), this.clock[color]);
        }
    }

    private timeout(color: Color) {
        if(this.clock) {
            this.clock[color] = 0;
        }
        // A lone king can't win on time
        const pieces = this.board.board().flat().filter(piece => piece?.color === other(color));
        this.end(pieces.length > 1 ? other(color) : null, "time");
    }

    private end(winner: Color | null, reason: string) {
        if(this.over) {
            return;
        }
        this.over = true;
        // Charge the side to move for the time used before the game ended
        if(this.clock) {
            const color = this.board.turn() as Color;
            this.clock[color] = Math.max(0, this.clock[color] - (Date.now() - this.turnStarted));
        }
        if(this.timer) {
            clearTimeout(this.timer);
        }
        for(const color of ["w", "b"] as const) {
            this.send(color, GAME_OVER, { winner: winner && colorName(winner), reason, clock: this.clock });
        }
        this.onEnd(this);
    }

    private send(color: Color, type: string, payload: object) {
        const { socket } = this.players[color];
        if(socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type, payload }));
        }
    }
}

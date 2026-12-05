import { WebSocket } from "ws";
import { Chess } from "chess.js";
import { GAME_OVER, INIT_GAME, MOVE } from "./messages";

export type Move = {
    from: string,
    to: string,
    promotion?: string
};

export class Game {
    public player1: WebSocket;
    public player2: WebSocket;
    public board: Chess;
    public startTime: Date;

    constructor(player1: WebSocket, player2: WebSocket) {
        this.player1 = player1;
        this.player2 = player2;
        this.board = new Chess();
        this.startTime = new Date();
        this.send(this.player1, INIT_GAME, { color: "white" });
        this.send(this.player2, INIT_GAME, { color: "black" });
    }

    makeMove(socket: WebSocket, move: Move) {
        const current = this.board.turn() === "w" ? this.player1 : this.player2;
        if(socket !== current) {
            return;
        }
        try {
            this.board.move(move);
        } catch(e) {
            return;
        }

        const opponent = socket === this.player1 ? this.player2 : this.player1;
        this.send(opponent, MOVE, move);

        if(this.board.isGameOver()) {
            // After checkmate, the side to move is the loser
            const winner = !this.board.isCheckmate() ? null
                : this.board.turn() === "w" ? "black" : "white";
            const reason = this.board.isCheckmate() ? "checkmate" : "draw";
            this.send(this.player1, GAME_OVER, { winner, reason });
            this.send(this.player2, GAME_OVER, { winner, reason });
        }
    }

    abandon(leaver: WebSocket) {
        const winner = leaver === this.player1 ? "black" : "white";
        const opponent = leaver === this.player1 ? this.player2 : this.player1;
        this.send(opponent, GAME_OVER, { winner, reason: "opponent_left" });
    }

    private send(socket: WebSocket, type: string, payload: object) {
        if(socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type, payload }));
        }
    }
}

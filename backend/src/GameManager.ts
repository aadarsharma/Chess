import { WebSocket } from "ws";
import { INIT_GAME, MOVE } from "./messages";
import { Game } from "./Game";


export class GameManager {
    private games: Game[];
    private pendingUser: WebSocket | null;
    private users: WebSocket[];

    constructor() {
        this.games = [];
        this.pendingUser = null;
        this.users = [];
    }
    addUser(socket: WebSocket) {
        this.users.push(socket);
        this.addHandler(socket);
    }
    removeUser(socket: WebSocket) {
        this.users = this.users.filter(user => user !== socket);
        if(this.pendingUser === socket) {
            this.pendingUser = null;
        }
        const game = this.findGame(socket);
        if(game) {
            game.abandon(socket);
            this.removeGame(game);
        }
    }

    private findGame(socket: WebSocket) {
        return this.games.find(game => game.player1 === socket || game.player2 === socket);
    }

    private removeGame(game: Game) {
        this.games = this.games.filter(g => g !== game);
    }

    private addHandler(socket: WebSocket) {
        socket.on('message', (data) => {
            let message;
            try {
                message = JSON.parse(data.toString());
            } catch(e) {
                return;
            }

            if(message?.type === INIT_GAME) {
                // Ignore repeat requests from someone already waiting or playing
                if(this.pendingUser === socket || this.findGame(socket)) {
                    return;
                }
                if(this.pendingUser) {
                    const game = new Game(this.pendingUser, socket);
                    this.games.push(game);
                    this.pendingUser = null;
                }
                else {
                    this.pendingUser = socket;
                }
            }

            if(message?.type === MOVE) {
                const move = message.payload?.move;
                if(typeof move?.from !== "string" || typeof move?.to !== "string") {
                    return;
                }
                const game = this.findGame(socket);
                if(game) {
                    game.makeMove(socket, move);
                    if(game.board.isGameOver()) {
                        this.removeGame(game);
                    }
                }
            }
        });
    }
}

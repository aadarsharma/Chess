import { randomBytes } from "crypto";
import { WebSocket } from "ws";
import { CANCEL, CHAT, DRAW_ACCEPT, DRAW_DECLINE, DRAW_OFFER, INIT_GAME, MOVE, RESIGN, ROOM_CREATED, ROOM_ERROR } from "./messages";
import { Game, Player, TIME_CONTROLS } from "./Game";

type Waiting = Player & { time: string };

export class GameManager {
    private games: Game[] = [];
    // One public queue per time control
    private queues = new Map<string, Waiting>();
    // Private games waiting for a friend, by invite code
    private rooms = new Map<string, Waiting>();

    addUser(socket: WebSocket) {
        this.addHandler(socket);
    }

    removeUser(socket: WebSocket) {
        this.stopWaiting(socket);
        this.findGame(socket)?.abandon(socket);
    }

    private findGame(socket: WebSocket) {
        return this.games.find(game => game.has(socket));
    }

    private stopWaiting(socket: WebSocket) {
        for(const map of [this.queues, this.rooms]) {
            map.forEach((waiting, key) => {
                if(waiting.socket === socket) {
                    map.delete(key);
                }
            });
        }
    }

    private startGame(first: Player, second: Player, time: string) {
        const [white, black] = Math.random() < 0.5 ? [first, second] : [second, first];
        const game = new Game(white, black, TIME_CONTROLS[time], ended => {
            this.games = this.games.filter(g => g !== ended);
        });
        this.games.push(game);
    }

    private join(socket: WebSocket, payload: any) {
        if(this.findGame(socket)) {
            return;
        }
        this.stopWaiting(socket);
        const name = clean(payload?.name, 20) || "Anonymous";
        const time = Object.prototype.hasOwnProperty.call(TIME_CONTROLS, payload?.time) ? payload.time as string : "none";
        const player = { socket, name };
        const room = payload?.room;

        if(room?.action === "create") {
            const code = randomBytes(4).toString("hex");
            this.rooms.set(code, { ...player, time });
            send(socket, ROOM_CREATED, { code });
        } else if(room?.code !== undefined) {
            const host = this.rooms.get(String(room.code));
            if(!host) {
                send(socket, ROOM_ERROR, { message: "That invite is no longer available." });
                return;
            }
            this.rooms.delete(String(room.code));
            this.startGame(host, player, host.time);
        } else {
            const waiting = this.queues.get(time);
            if(waiting) {
                this.queues.delete(time);
                this.startGame(waiting, player, time);
            } else {
                this.queues.set(time, { ...player, time });
            }
        }
    }

    private addHandler(socket: WebSocket) {
        socket.on('message', (data) => {
            let message;
            try {
                message = JSON.parse(data.toString());
            } catch(e) {
                return;
            }
            const payload = message?.payload;
            const game = this.findGame(socket);

            switch(message?.type) {
                case INIT_GAME:
                    this.join(socket, payload);
                    break;
                case CANCEL:
                    this.stopWaiting(socket);
                    break;
                case MOVE: {
                    const move = payload?.move;
                    if(typeof move?.from === "string" && typeof move?.to === "string") {
                        game?.makeMove(socket, move);
                    }
                    break;
                }
                case RESIGN:
                    game?.resign(socket);
                    break;
                case DRAW_OFFER:
                    game?.offerDraw(socket);
                    break;
                case DRAW_ACCEPT:
                case DRAW_DECLINE:
                    game?.answerDraw(socket, message.type === DRAW_ACCEPT);
                    break;
                case CHAT: {
                    const text = clean(payload?.text, 200);
                    if(text) {
                        game?.chat(socket, text);
                    }
                    break;
                }
            }
        });
    }
}

function clean(value: unknown, max: number) {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function send(socket: WebSocket, type: string, payload: object) {
    socket.send(JSON.stringify({ type, payload }));
}

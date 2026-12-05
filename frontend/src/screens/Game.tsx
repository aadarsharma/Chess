import { useEffect, useState } from "react";
import { Button } from "../components/Button"
import { ChessBoard } from "../components/ChessBoard"
import { useSocket } from "../hooks/useSockets"
import { Chess, Color } from "chess.js"

export const INIT_GAME = "init_game";
export const MOVE = "move";
export const GAME_OVER = "game_over";

export const Game = () => {
    const socket = useSocket();
    const [chess] = useState(() => new Chess());
    const [board, setBoard] = useState(() => chess.board());
    const [color, setColor] = useState<Color | null>(null);
    const [waiting, setWaiting] = useState(false);
    const [result, setResult] = useState<string | null>(null);

    useEffect(() => {
        if(!socket) {
            return;
        }
        socket.onmessage = (event) => {
            const message = JSON.parse(event.data);
            switch(message.type) {
                case INIT_GAME:
                    chess.reset();
                    setBoard(chess.board());
                    setColor(message.payload.color === "white" ? "w" : "b");
                    setWaiting(false);
                    setResult(null);
                    break;
                case MOVE:
                    chess.move(message.payload);
                    setBoard(chess.board());
                    break;
                case GAME_OVER: {
                    const { winner, reason } = message.payload;
                    if(reason === "opponent_left") {
                        setResult("Your opponent left. You win!");
                    } else if(winner) {
                        setResult(`Checkmate. ${winner === "white" ? "White" : "Black"} wins!`);
                    } else {
                        setResult("Draw");
                    }
                    break;
                }
                default:
                    console.log("Unknown message type");
            }
        }
    }, [socket, chess]);

    if(!socket) return <div className="text-white">Connecting...</div>

    const playing = color !== null && result === null;
    return <div className="justify-center flex">
        <div className="pt-8 max-w-screen-lg w-full">
            <div className="grid grid-cols-6 gap-4 w-full">
                <div className="col-span-4 w-full flex justify-center">
                    <ChessBoard chess={chess} setBoard={setBoard} socket={socket} board={board} color={color} active={playing} />
                </div>
                <div className="col-span-2 bg-slate-900 w-full flex justify-center">
                    <div className="pt-8 text-white text-center">
                        {result && <p className="mb-4 text-xl font-bold">{result}</p>}
                        {playing && <p className="text-xl">
                            You are {color === "w" ? "White" : "Black"}.<br />
                            {chess.turn() === color ? "Your turn" : "Opponent's turn"}
                        </p>}
                        {!playing && (waiting ? <p>Waiting for an opponent...</p> : <Button onClick={()=> {
                            socket.send(JSON.stringify({
                                type: INIT_GAME,
                                payload: {}
                            }))
                            setWaiting(true);
                        }}>
                            {result ? "Play again" : "Play"}
                        </Button>)}
                    </div>
                </div>
            </div>
        </div>
    </div>
}

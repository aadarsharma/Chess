import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
            setWaiting(false);
            // A game can't be resumed on a new connection
            setResult(current => current ?? "Connection lost");
            return;
        }
        chess.reset();
        setBoard(chess.board());
        setColor(null);
        setResult(null);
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

    const playing = color !== null && result === null;
    const history = chess.history();

    const status = !socket ? "Connecting to the game server..."
        : result ? result
        : playing ? (chess.turn() === color ? "Your turn" : "Opponent's turn")
        : waiting ? "Waiting for an opponent..."
        : "Ready to play";

    return <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6">
        <header className="mb-6 flex items-center justify-between">
            <Link to="/" className="text-2xl font-bold">Chess</Link>
            <span className="flex items-center gap-2 text-sm text-slate-400">
                <span className={`h-2 w-2 rounded-full ${socket ? "bg-emerald-400" : "animate-pulse bg-amber-400"}`} />
                {socket ? "Connected" : "Connecting"}
            </span>
        </header>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="flex justify-center">
                <ChessBoard chess={chess} setBoard={setBoard} socket={socket} board={board} color={color} active={playing && socket !== null} />
            </div>
            <aside className="rounded-2xl bg-slate-900 p-6 ring-1 ring-white/10">
                {color && <p className="text-sm text-slate-400">You are playing {color === "w" ? "White" : "Black"}</p>}
                <p role="status" className="mt-1 text-2xl font-bold">{status}</p>
                {playing && chess.inCheck() && <p className="mt-1 font-semibold text-red-400">Check!</p>}
                {!playing && <div className="mt-6">
                    <Button disabled={!socket || waiting} onClick={() => {
                        socket?.send(JSON.stringify({
                            type: INIT_GAME,
                            payload: {}
                        }))
                        setWaiting(true);
                    }}>
                        {result ? "Play again" : "Play"}
                    </Button>
                </div>}
                <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-400">Moves</h2>
                {history.length === 0
                    ? <p className="mt-2 text-slate-500">No moves yet</p>
                    : <ol className="mt-2 max-h-72 overflow-y-auto font-mono text-sm">
                        {history.filter((_, i) => i % 2 === 0).map((move, i) => <li key={i} className="grid grid-cols-[3rem_1fr_1fr] rounded px-2 py-1 odd:bg-slate-800/60">
                            <span className="text-slate-500">{i + 1}.</span>
                            <span>{move}</span>
                            <span>{history[i * 2 + 1]}</span>
                        </li>)}
                    </ol>}
            </aside>
        </div>
    </main>
}

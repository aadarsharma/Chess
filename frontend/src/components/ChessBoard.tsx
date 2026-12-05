import { Chess, Color, PieceSymbol, Square } from "chess.js";
import { useState } from "react";
import { MOVE } from "../screens/Game";

type Board = ReturnType<Chess["board"]>;

const PROMOTION_PIECES: PieceSymbol[] = ["q", "r", "b", "n"];

const pieceImage = (color: Color, type: PieceSymbol) =>
    `/${color === "b" ? type : `${type.toUpperCase()} copy`}.png`;

export const ChessBoard = ({ chess, board, socket, setBoard, color, active }: {
    chess: Chess;
    board: Board;
    socket: WebSocket | null;
    setBoard: (board: Board) => void;
    color: Color | null;
    active: boolean;
}) => {
    const [from, setFrom] = useState<Square | null>(null);
    const [promotion, setPromotion] = useState<{ from: Square, to: Square } | null>(null);
    const myTurn = active && chess.turn() === color;

    const makeMove = (move: { from: Square, to: Square, promotion?: PieceSymbol }) => {
        chess.move(move);
        setBoard(chess.board());
        socket?.send(JSON.stringify({
            type: MOVE,
            payload: { move }
        }));
    };

    const onSquareClick = (square: Square) => {
        if(!myTurn) {
            return;
        }
        setPromotion(null);
        if(chess.get(square)?.color === color) {
            setFrom(square === from ? null : square);
            return;
        }
        if(!from) {
            return;
        }
        const move = chess.moves({ square: from, verbose: true }).find(m => m.to === square);
        setFrom(null);
        if(!move) {
            return;
        }
        if(move.promotion) {
            setPromotion({ from, to: square });
        } else {
            makeMove({ from, to: square });
        }
    };

    const targets: string[] = myTurn && from ? chess.moves({ square: from, verbose: true }).map(m => m.to) : [];
    const moves = chess.history({ verbose: true });
    const last = moves[moves.length - 1];

    // Black sees the board from their own side
    const indexes = [0, 1, 2, 3, 4, 5, 6, 7];
    const order = color === "b" ? [...indexes].reverse() : indexes;

    return <div className="w-full max-w-[min(36rem,80vh)]">
        <div className="grid aspect-square grid-cols-8 grid-rows-8 overflow-hidden rounded-lg shadow-2xl ring-4 ring-slate-800">
            {order.map(i => order.map(j => {
                const piece = board[i][j];
                const name = String.fromCharCode(97 + j) + (8 - i) as Square;
                const light = (i + j) % 2 === 0;
                const background = myTurn && from === name ? "bg-yellow-300"
                    : last && (last.from === name || last.to === name) ? (light ? "bg-yellow-100" : "bg-yellow-500")
                    : light ? "bg-emerald-50" : "bg-emerald-600";
                return <button type="button" key={name} aria-label={name} onClick={() => onSquareClick(name)} className={`relative flex min-h-0 min-w-0 items-center justify-center ${background} ${myTurn ? "cursor-pointer" : "cursor-default"}`}>
                    {piece && <img className="h-4/5 w-4/5 object-contain" alt={`${piece.color}${piece.type}`} src={pieceImage(piece.color, piece.type)} />}
                    {targets.includes(name) && <span className={`pointer-events-none absolute rounded-full ${piece ? "inset-1 border-4 border-slate-900/30" : "h-1/4 w-1/4 bg-slate-900/30"}`} />}
                </button>
            }))}
        </div>
        {promotion && myTurn && color && <div className="mt-4 flex justify-center gap-2">
            {PROMOTION_PIECES.map(type => {
                return <button type="button" key={type} className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-200 hover:bg-white" onClick={() => {
                    makeMove({ ...promotion, promotion: type });
                    setPromotion(null);
                }}>
                    <img className="w-12" alt={type} src={pieceImage(color, type)} />
                </button>
            })}
        </div>}
    </div>
}

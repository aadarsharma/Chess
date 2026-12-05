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
    socket: WebSocket;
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
        socket.send(JSON.stringify({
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

    // Black sees the board from their own side
    const indexes = [0, 1, 2, 3, 4, 5, 6, 7];
    const order = color === "b" ? [...indexes].reverse() : indexes;

    return <div>
        {order.map(i => {
            return <div key={i} className="flex">
                {order.map(j => {
                    const piece = board[i][j];
                    const name = String.fromCharCode(97 + j) + (8 - i) as Square;
                    const background = myTurn && from === name ? "bg-yellow-300"
                        : (i + j) % 2 === 0 ? "bg-white" : "bg-green-500";
                    return <div key={name} onClick={() => onSquareClick(name)} className={`w-16 h-16 flex items-center justify-center ${background}`}>
                        {piece && <img className="w-12" alt={`${piece.color}${piece.type}`} src={pieceImage(piece.color, piece.type)} />}
                    </div>
                })}
            </div>
        })}
        {promotion && myTurn && color && <div className="mt-4 flex justify-center gap-2">
            {PROMOTION_PIECES.map(type => {
                return <button key={type} className="w-16 h-16 bg-slate-300 rounded flex items-center justify-center" onClick={() => {
                    makeMove({ ...promotion, promotion: type });
                    setPromotion(null);
                }}>
                    <img className="w-12" alt={type} src={pieceImage(color, type)} />
                </button>
            })}
        </div>}
    </div>
}

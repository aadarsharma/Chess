import { Chess, Color, Move, PieceSymbol, Square } from "chess.js";
import { useEffect, useState } from "react";
import { historyOf, MoveInput } from "../lib/game";
import { Theme, THEMES } from "../lib/settings";

const PROMOTION_PIECES: PieceSymbol[] = ["q", "r", "b", "n"];

export const pieceImage = (color: Color, type: PieceSymbol) =>
    `/${color === "b" ? type : `${type.toUpperCase()} copy`}.png`;

export const ChessBoard = ({ chess, orientation, movable, theme, onMove }: {
    chess: Chess;
    orientation: Color;
    /** The colour the viewer may move right now, if any */
    movable: Color | null;
    theme: Theme;
    onMove: (move: MoveInput) => void;
}) => {
    const [from, setFrom] = useState<Square | null>(null);
    const [promotion, setPromotion] = useState<{ from: Square, to: Square } | null>(null);
    const myTurn = movable !== null && chess.turn() === movable;
    const fen = chess.fen();

    useEffect(() => {
        setFrom(null);
        setPromotion(null);
    }, [fen, movable]);

    const movesFrom = (square: Square) => chess.moves({ square, verbose: true }) as Move[];

    const tryMove = (start: Square, end: Square) => {
        const move = movesFrom(start).find(m => m.to === end);
        setFrom(null);
        if(!move) return;
        if(move.promotion) {
            setPromotion({ from: start, to: end });
        } else {
            onMove({ from: start, to: end });
        }
    };

    const onSquareClick = (square: Square) => {
        if(!myTurn) return;
        setPromotion(null);
        if(chess.get(square)?.color === movable) {
            setFrom(square === from ? null : square);
        } else if(from) {
            tryMove(from, square);
        }
    };

    const targets: string[] = myTurn && from ? movesFrom(from).map(m => m.to) : [];
    const moves = historyOf(chess);
    const last = moves[moves.length - 1];
    const board = chess.board();
    const indexes = [0, 1, 2, 3, 4, 5, 6, 7];
    const order = orientation === "b" ? [...indexes].reverse() : indexes;
    const colors = THEMES[theme];

    return <div className="relative w-full">
        <div className="grid aspect-square grid-cols-8 grid-rows-8 overflow-hidden rounded-lg shadow-2xl ring-4 ring-slate-800">
            {order.map((i, row) => order.map((j, column) => {
                const piece = board[i][j];
                const file = String.fromCharCode(97 + j);
                const name = file + (8 - i) as Square;
                const light = (i + j) % 2 === 0;
                const checked = chess.inCheck() && piece?.type === "k" && piece.color === chess.turn();
                const marked = from === name ? "after:bg-yellow-300/70"
                    : checked ? "after:bg-red-500/60"
                    : last && (last.from === name || last.to === name) ? "after:bg-yellow-300/40"
                    : "";
                const draggable = myTurn && piece?.color === movable;
                return <button type="button" key={name} aria-label={name}
                    onClick={() => onSquareClick(name)}
                    onDragOver={event => event.preventDefault()}
                    onDrop={event => {
                        event.preventDefault();
                        const start = event.dataTransfer.getData("text/plain") as Square;
                        if(myTurn && start && start !== name) tryMove(start, name);
                    }}
                    className={`relative flex min-h-0 min-w-0 items-center justify-center after:pointer-events-none after:absolute after:inset-0 ${marked} ${light ? colors.light : colors.dark} ${myTurn ? "cursor-pointer" : "cursor-default"}`}>
                    {column === 0 && <span className="absolute left-0.5 top-0 text-[10px] font-bold text-slate-900/60">{8 - i}</span>}
                    {row === 7 && <span className="absolute bottom-0 right-0.5 text-[10px] font-bold text-slate-900/60">{file}</span>}
                    {piece && <img
                        className="relative z-10 h-4/5 w-4/5 object-contain"
                        alt={`${piece.color}${piece.type}`}
                        src={pieceImage(piece.color, piece.type)}
                        draggable={draggable}
                        onDragStart={event => {
                            event.dataTransfer.setData("text/plain", name);
                            setFrom(name);
                        }} />}
                    {targets.includes(name) && <span className={`pointer-events-none absolute z-20 rounded-full ${piece ? "inset-1 border-4 border-slate-900/30" : "h-1/4 w-1/4 bg-slate-900/30"}`} />}
                </button>
            }))}
        </div>
        {promotion && myTurn && <div className="absolute inset-0 z-30 flex items-center justify-center gap-2 rounded-lg bg-slate-950/70">
            {PROMOTION_PIECES.map(type => <button type="button" key={type} aria-label={`Promote to ${type}`} className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-200 hover:bg-white" onClick={() => {
                onMove({ ...promotion, promotion: type });
                setPromotion(null);
            }}>
                <img className="w-12" alt="" src={pieceImage(movable, type)} />
            </button>)}
        </div>}
    </div>
}

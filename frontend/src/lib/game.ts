import { Chess, Color, Move, PieceSymbol, Square } from "chess.js";
import { Sound } from "./sound";

export type MoveInput = { from: Square, to: Square, promotion?: PieceSymbol };

export const colorName = (color: Color) => color === "w" ? "White" : "Black";
export const opposite = (color: Color): Color => color === "w" ? "b" : "w";

export const historyOf = (chess: Chess) => chess.history({ verbose: true }) as Move[];

/** The position after the first `count` moves */
export const positionAt = (chess: Chess, count: number) => {
    const position = new Chess();
    historyOf(chess).slice(0, count).forEach(move => position.move(move.san));
    return position;
};

export const soundFor = (chess: Chess): Sound => {
    const moves = historyOf(chess);
    if(chess.isGameOver()) return "end";
    if(chess.inCheck()) return "check";
    return moves[moves.length - 1]?.captured ? "capture" : "move";
};

/** Why a locally played game has ended, or null if it hasn't */
export const outcome = (chess: Chess) => {
    if(chess.isCheckmate()) return `Checkmate. ${colorName(opposite(chess.turn()))} wins!`;
    if(chess.isStalemate()) return "Draw by stalemate";
    if(chess.isInsufficientMaterial()) return "Draw by insufficient material";
    if(chess.isThreefoldRepetition()) return "Draw by repetition";
    if(chess.isDraw()) return "Draw by the fifty-move rule";
    return null;
};

const VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Pieces each side has captured, and White's material lead */
export const material = (chess: Chess, count: number) => {
    const captured: Record<Color, PieceSymbol[]> = { w: [], b: [] };
    historyOf(chess).slice(0, count).forEach(move => {
        if(move.captured) captured[move.color].push(move.captured);
    });
    const lead = positionAt(chess, count).board().flat()
        .reduce((sum, piece) => piece ? sum + VALUES[piece.type] * (piece.color === "w" ? 1 : -1) : sum, 0);
    for(const color of ["w", "b"] as const) captured[color].sort((a, b) => VALUES[a] - VALUES[b]);
    return { captured, lead };
};

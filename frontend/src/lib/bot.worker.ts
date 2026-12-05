import { Chess, Move } from "chess.js";

const VALUES: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100_000;

// Score from the point of view of the side to move
const evaluate = (chess: Chess) => {
    let score = 0;
    chess.board().forEach((row, i) => row.forEach((piece, j) => {
        if(!piece) return;
        const centre = 7 - (Math.abs(3.5 - i) + Math.abs(3.5 - j));
        const bonus = piece.type === "k" ? -centre * 4 : centre * (piece.type === "r" ? 1 : 5);
        score += (VALUES[piece.type] + bonus) * (piece.color === chess.turn() ? 1 : -1);
    }));
    return score;
};

const ordered = (chess: Chess) => (chess.moves({ verbose: true }) as Move[])
    .map(move => ({ move, weight: (move.captured ? 10 * VALUES[move.captured] - VALUES[move.piece] : 0) + (move.promotion ? 800 : 0) + Math.random() }))
    .sort((a, b) => b.weight - a.weight)
    .map(entry => entry.move);

const search = (chess: Chess, depth: number, alpha: number, beta: number): number => {
    if(depth === 0) return evaluate(chess);
    const moves = ordered(chess);
    if(moves.length === 0) return chess.inCheck() ? -MATE - depth : 0;
    for(const move of moves) {
        chess.move(move.san);
        const score = -search(chess, depth - 1, -beta, -alpha);
        chess.undo();
        if(score >= beta) return beta;
        alpha = Math.max(alpha, score);
    }
    return alpha;
};

self.onmessage = (event: MessageEvent<{ pgn: string, level: number }>) => {
    const { pgn, level } = event.data;
    const chess = new Chess();
    if(pgn) chess.loadPgn(pgn);
    const moves = ordered(chess);
    let best = moves[0];
    // The easiest level often just plays a random move
    if(level === 1 && Math.random() < 0.5) {
        best = moves[Math.floor(Math.random() * moves.length)];
    } else {
        let alpha = -Infinity;
        for(const move of moves) {
            chess.move(move.san);
            const score = chess.isDraw() ? 0 : -search(chess, level - 1, -Infinity, -alpha);
            chess.undo();
            if(score > alpha) {
                alpha = score;
                best = move;
            }
        }
    }
    self.postMessage(best && { from: best.from, to: best.to, promotion: best.promotion });
};

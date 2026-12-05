import { Chess } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { useSettings, THEMES } from "../lib/settings";
import { pieceImage } from "./ChessBoard";

// Morphy's "Opera Game", 1858
const MOVES = "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#".split(" ");
const STILL = 22;

/** A tilted board that replays a classic game */
export const HeroBoard = () => {
    const [settings] = useSettings();
    const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [step, setStep] = useState(still ? STILL : 0);

    useEffect(() => {
        if(still) return;
        // Linger on the final position before starting again
        const timer = window.setTimeout(() => setStep(s => s === MOVES.length ? 0 : s + 1), step === MOVES.length ? 4000 : 1100);
        return () => window.clearTimeout(timer);
    }, [step, still]);

    const { board, last } = useMemo(() => {
        const chess = new Chess();
        let last: { from: string, to: string } | null = null;
        MOVES.slice(0, step).forEach(san => { last = chess.move(san); });
        return { board: chess.board(), last: last as { from: string, to: string } | null };
    }, [step]);

    const colors = THEMES[settings.theme];

    return <figure className="mx-auto w-full max-w-md px-2">
        <div className="relative [perspective:1100px]" role="img" aria-label="A chessboard replaying a classic game">
            <div className="absolute inset-6 rounded-full bg-emerald-500/25 blur-3xl" />
            <div className="relative grid aspect-square grid-cols-8 grid-rows-8 rounded-xl border-8 border-slate-800 shadow-[0_40px_60px_-15px_rgba(0,0,0,0.8)] [transform-style:preserve-3d] [transform:rotateX(32deg)]">
                {board.map((row, i) => row.map((piece, j) => {
                    const name = String.fromCharCode(97 + j) + (8 - i);
                    const moved = last?.from === name || last?.to === name;
                    return <div key={name} className={`relative [transform-style:preserve-3d] ${(i + j) % 2 === 0 ? colors.light : colors.dark}`}>
                        {moved && <span className="absolute inset-0 bg-yellow-300/60" />}
                        {piece && <img alt="" src={pieceImage(piece.color, piece.type)}
                            className="pointer-events-none absolute bottom-[8%] left-0 w-full origin-bottom drop-shadow-lg [transform:rotateX(-32deg)_scale(1.08)]" />}
                    </div>
                }))}
            </div>
        </div>
        <figcaption className="mt-2 text-center text-sm text-slate-400">Replaying Morphy's Opera Game, 1858</figcaption>
    </figure>
}

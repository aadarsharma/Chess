import { Chess, Color } from "chess.js";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../components/Button";
import { GameView } from "../components/GameView";
import { colorName, historyOf, MoveInput, opposite, outcome } from "../lib/game";
import { useSettings } from "../lib/settings";

/** Games that run entirely in the browser: against the computer, or two players on one screen */
export const Offline = ({ computer }: { computer?: boolean }) => {
    const [params] = useSearchParams();
    const [settings] = useSettings();
    const side: Color = params.get("side") === "b" ? "b" : "w";
    const level = Math.min(3, Math.max(1, Number(params.get("level")) || 2));
    const [chess] = useState(() => new Chess());
    const [version, setVersion] = useState(0);
    const refresh = () => setVersion(v => v + 1);
    const result = outcome(chess);
    const turn = chess.turn();
    const thinking = computer && !result && turn !== side;

    useEffect(() => {
        if(!thinking) return;
        const worker = new Worker(new URL("../lib/bot.worker.ts", import.meta.url), { type: "module" });
        const timer = window.setTimeout(() => worker.postMessage({ pgn: chess.pgn(), level }), 350);
        worker.onmessage = event => {
            chess.move(event.data);
            refresh();
        };
        return () => {
            window.clearTimeout(timer);
            worker.terminate();
        };
    }, [thinking, version, chess, level]);

    const names: Record<Color, string> = computer
        ? { w: "Computer", b: "Computer", [side]: settings.name || "You" } as Record<Color, string>
        : { w: "White", b: "Black" };

    // Against the computer, undo goes back to the player's previous turn
    const canUndo = historyOf(chess).some(move => !computer || move.color === side);
    const undo = () => {
        chess.undo();
        while(computer && chess.turn() !== side) chess.undo();
        refresh();
    };

    return <GameView
        chess={chess}
        orientation={computer ? side : "w"}
        movable={result ? null : computer ? side : turn}
        names={names}
        onMove={(move: MoveInput) => {
            chess.move(move);
            refresh();
        }}
        status={<>
            <p className="text-sm text-slate-400">{computer ? `Against the computer, ${["easy", "medium", "hard"][level - 1]}` : "Pass and play"}</p>
            <p role="status" className="mt-1 text-2xl font-bold">
                {result ?? (thinking ? "Computer is thinking..." : computer ? "Your turn" : `${colorName(turn)} to move`)}
            </p>
            {!result && chess.inCheck() && <p className="mt-1 font-semibold text-red-400">Check!</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
                <Button small variant="secondary" disabled={!canUndo} onClick={undo}>Undo</Button>
                <Button small onClick={() => { chess.reset(); refresh(); }}>New game</Button>
            </div>
            {computer && <p className="mt-3 text-xs text-slate-500">You are {colorName(side)}; the computer is {colorName(opposite(side))}.</p>}
        </>}
    />
}

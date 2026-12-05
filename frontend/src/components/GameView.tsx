import { Chess, Color } from "chess.js";
import { useEffect, useState } from "react";
import { historyOf, material, MoveInput, opposite, positionAt, soundFor } from "../lib/game";
import { useSettings } from "../lib/settings";
import { play } from "../lib/sound";
import { ChessBoard, pieceImage } from "./ChessBoard";
import { Button } from "./Button";
import { Layout } from "./Layout";

export type Clock = Record<Color, number>;

const formatTime = (ms: number) => {
    const total = Math.max(0, ms) / 1000;
    if(total < 20) return total.toFixed(1);
    const seconds = Math.ceil(total);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export const GameView = ({ chess, orientation, movable, names, clock, running, onMove, children, status, connection }: {
    chess: Chess;
    orientation: Color;
    movable: Color | null;
    names: Record<Color, string>;
    clock?: { time: Clock, at: number } | null;
    /** Whether the clock of the side to move is counting down */
    running?: boolean;
    onMove: (move: MoveInput) => void;
    status: React.ReactNode;
    children?: React.ReactNode;
    connection?: boolean;
}) => {
    const [settings, update] = useSettings();
    const [flipped, setFlipped] = useState(false);
    const [viewing, setViewing] = useState<number | null>(null);
    const [copied, setCopied] = useState(false);
    const [, setTick] = useState(0);
    const history = historyOf(chess);
    const length = history.length;
    const shown = viewing === null ? length : Math.min(viewing, length);
    const live = shown === length;

    useEffect(() => {
        setViewing(null);
        setCopied(false);
        if(length > 0 && settings.sound) play(soundFor(chess));
        // Only a new move should make a sound
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [length]);

    useEffect(() => {
        if(!running) return;
        const timer = window.setInterval(() => setTick(t => t + 1), 100);
        return () => window.clearInterval(timer);
    }, [running]);

    const goTo = (count: number) => setViewing(count >= length ? null : Math.max(0, count));

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if(event.target instanceof HTMLInputElement) return;
            if(event.key === "ArrowLeft") goTo(shown - 1);
            if(event.key === "ArrowRight") goTo(shown + 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const bottom = flipped ? opposite(orientation) : orientation;
    const { captured, lead } = material(chess, shown);

    const playerBar = (color: Color) => {
        const active = running && chess.turn() === color;
        const remaining = clock ? clock.time[color] - (active ? Date.now() - clock.at : 0) : null;
        const advantage = color === "w" ? lead : -lead;
        return <div className={`my-2 flex min-h-[3.5rem] items-center justify-between gap-3 rounded-xl px-3 py-1.5 ring-1 transition ${active ? "bg-emerald-500/10 ring-emerald-400/40" : "bg-slate-900/50 ring-white/5"}`}>
            <div className="min-w-0">
                <p className="flex items-center gap-2 font-semibold">
                    <span className={`h-3 w-3 shrink-0 rounded-full ring-1 ring-slate-500 ${color === "w" ? "bg-white" : "bg-black"}`} />
                    <span className="truncate">{names[color]}</span>
                </p>
                <div className="flex h-5 items-center">
                    {captured[color].map((type, i) => <img key={i} alt="" className="-mr-1 h-5 w-5" src={pieceImage(opposite(color), type)} />)}
                    {advantage > 0 && <span className="ml-2 text-xs text-slate-400">+{advantage}</span>}
                </div>
            </div>
            {remaining !== null && <span aria-label={`${color === "w" ? "White" : "Black"} clock`} className={`rounded-lg px-4 py-1 font-mono text-2xl tabular-nums ${active ? (remaining < 20_000 ? "bg-red-500 text-white" : "bg-slate-100 text-slate-900") : "bg-slate-800 text-slate-400"}`}>
                {formatTime(remaining)}
            </span>}
        </div>
    };

    return <Layout connection={connection}>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
            <div className="mx-auto w-full max-w-[min(38rem,calc(100vh-15rem))] min-w-0">
                {playerBar(opposite(bottom))}
                <ChessBoard chess={live ? chess : positionAt(chess, shown)} orientation={bottom} movable={live ? movable : null} theme={settings.theme} onMove={onMove} />
                {playerBar(bottom)}
            </div>
            <aside className="space-y-4">
                <section className="rounded-2xl bg-slate-900/70 p-5 shadow-xl ring-1 ring-white/10 backdrop-blur">
                    {status}
                </section>
                <section className="rounded-2xl bg-slate-900/70 p-5 shadow-xl ring-1 ring-white/10 backdrop-blur">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Moves</h2>
                    {length === 0
                        ? <p className="mt-2 text-slate-500">No moves yet</p>
                        : <ol className="mt-2 flex max-h-48 flex-col-reverse overflow-y-auto font-mono text-sm">
                            <div>
                                {history.filter((_, i) => i % 2 === 0).map((_, i) => <li key={i} className="grid grid-cols-[3rem_1fr_1fr] rounded px-2 py-0.5 odd:bg-slate-800/60">
                                    <span className="py-0.5 text-slate-500">{i + 1}.</span>
                                    {[i * 2, i * 2 + 1].map(index => history[index] && <button type="button" key={index} onClick={() => goTo(index + 1)} className={`rounded px-1 py-0.5 text-left hover:bg-slate-700 ${shown === index + 1 ? "bg-emerald-500/25" : ""}`}>
                                        {history[index].san}
                                    </button>)}
                                </li>)}
                            </div>
                        </ol>}
                    <div className="mt-3 grid grid-cols-4 gap-2">
                        <Button small variant="secondary" disabled={shown === 0} onClick={() => goTo(0)}>⏮</Button>
                        <Button small variant="secondary" disabled={shown === 0} onClick={() => goTo(shown - 1)}>◀</Button>
                        <Button small variant="secondary" disabled={live} onClick={() => goTo(shown + 1)}>▶</Button>
                        <Button small variant="secondary" disabled={live} onClick={() => goTo(length)}>⏭</Button>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                        <Button small variant="secondary" onClick={() => setFlipped(f => !f)}>Flip</Button>
                        <Button small variant="secondary" onClick={() => update({ sound: !settings.sound })}>{settings.sound ? "Mute" : "Unmute"}</Button>
                        <Button small variant="secondary" disabled={length === 0} onClick={() => {
                            navigator.clipboard.writeText(chess.pgn()).then(() => setCopied(true), () => setCopied(false));
                        }}>{copied ? "Copied" : "Copy PGN"}</Button>
                    </div>
                </section>
                {children}
            </aside>
        </div>
    </Layout>
}

import { Chess, Color } from "chess.js";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../components/Button";
import { Chat, ChatMessage } from "../components/Chat";
import { Clock, GameView } from "../components/GameView";
import { useSocket } from "../hooks/useSockets";
import { colorName, MoveInput } from "../lib/game";
import { TIMES, useSettings } from "../lib/settings";
import { play } from "../lib/sound";

type Phase =
    | { name: "idle", message?: string }
    | { name: "searching" }
    | { name: "hosting", code: string | null }
    | { name: "playing" }
    | { name: "over", message: string };

type Draw = "none" | "sent" | "received" | "declined";

const describe = (winner: string | null, reason: string, color: Color) => {
    if(!winner) return `Draw by ${reason}`;
    const won = winner === colorName(color).toLowerCase();
    if(reason === "opponent left") return "Your opponent left. You win!";
    return `${won ? "You win" : "You lose"} by ${reason}`;
};

export const Game = () => {
    const socket = useSocket();
    const [params, setParams] = useSearchParams();
    const [settings] = useSettings();
    const time = TIMES.find(t => t.id === params.get("time")) ?? TIMES[2];
    const invitedTo = params.get("room");

    const [chess] = useState(() => new Chess());
    const [, setVersion] = useState(0);
    const refresh = () => setVersion(v => v + 1);
    const [phase, setPhase] = useState<Phase>({ name: "idle" });
    const [color, setColor] = useState<Color>("w");
    // The message handler outlives renders, so it reads the colour from here
    const colorRef = useRef(color);
    colorRef.current = color;
    const [opponent, setOpponent] = useState<string | null>(null);
    const [clock, setClock] = useState<{ time: Clock, at: number } | null>(null);
    const [draw, setDraw] = useState<Draw>("none");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [confirmResign, setConfirmResign] = useState(false);
    const [copied, setCopied] = useState(false);
    // Start looking for a game as soon as the first connection opens
    const autoJoin = useRef(true);
    const soundOn = useRef(settings.sound);
    soundOn.current = settings.sound;

    const send = (type: string, payload: object = {}) => socket?.send(JSON.stringify({ type, payload }));

    const join = (room?: { action: "create" } | { code: string }) => {
        if(!socket) return;
        send("init_game", { name: settings.name, time: time.id, room });
        chess.reset();
        setClock(null);
        setOpponent(null);
        setMessages([]);
        setCopied(false);
        setPhase(room && "action" in room ? { name: "hosting", code: null } : { name: "searching" });
    };

    useEffect(() => {
        if(!socket) {
            // Games and invites can't be resumed on a new connection
            setPhase(current => current.name === "playing" ? { name: "over", message: "Connection lost" }
                : current.name === "over" ? current : { name: "idle" });
            return;
        }
        const syncClock = (next: Clock | null) => setClock(next && { time: next, at: Date.now() });
        socket.onmessage = (event) => {
            const { type, payload } = JSON.parse(event.data);
            switch(type) {
                case "init_game":
                    chess.reset();
                    colorRef.current = payload.color === "white" ? "w" : "b";
                    setColor(colorRef.current);
                    setOpponent(payload.opponent);
                    syncClock(payload.clock);
                    setDraw("none");
                    setConfirmResign(false);
                    setMessages([]);
                    setPhase({ name: "playing" });
                    // The invite code is used up once the game starts
                    setParams(current => { current.delete("room"); current.delete("invite"); return current; }, { replace: true });
                    if(soundOn.current) play("check");
                    break;
                case "room_created":
                    setPhase({ name: "hosting", code: payload.code });
                    break;
                case "room_error":
                    setPhase({ name: "idle", message: payload.message });
                    setParams(current => { current.delete("room"); return current; }, { replace: true });
                    break;
                case "move":
                    chess.move({ from: payload.from, to: payload.to, promotion: payload.promotion });
                    syncClock(payload.clock);
                    // The opponent moving turns down our offer, but keeps their own open
                    setDraw(current => current === "received" ? current : "none");
                    refresh();
                    break;
                case "clock":
                    syncClock(payload.clock);
                    break;
                case "draw_offer":
                    setDraw("received");
                    break;
                case "draw_decline":
                    setDraw("declined");
                    break;
                case "chat":
                    setMessages(current => [...current.slice(-99), payload]);
                    break;
                case "game_over":
                    setPhase({ name: "over", message: describe(payload.winner, payload.reason, colorRef.current) });
                    syncClock(payload.clock);
                    setDraw("none");
                    if(soundOn.current) play("end");
                    break;
            }
        }
        if(autoJoin.current) {
            autoJoin.current = false;
            join(invitedTo ? { code: invitedTo } : params.get("invite") ? { action: "create" } : undefined);
        }
        // The handler only needs replacing when the connection changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [socket]);

    const playing = phase.name === "playing";
    const waiting = phase.name === "searching" || phase.name === "hosting";
    const inviteLink = phase.name === "hosting" && phase.code ? `${window.location.origin}/game?room=${phase.code}` : "";
    const me = settings.name || "You";
    const them = opponent ?? "Opponent";

    const title = !socket ? "Connecting to the game server..."
        : phase.name === "playing" ? (chess.turn() === color ? "Your turn" : "Opponent's turn")
        : phase.name === "over" ? phase.message
        : phase.name === "searching" ? "Looking for an opponent..."
        : phase.name === "hosting" ? "Waiting for your friend..."
        : phase.message ?? "Ready to play";

    const status = <>
        <p className="text-sm text-slate-400">
            {playing || phase.name === "over" ? `You are playing ${colorName(color)}` : invitedTo ? "Joining a friend's game" : `${time.kind} · ${time.label}`}
        </p>
        <p role="status" className="mt-1 text-2xl font-bold">{title}</p>
        {playing && chess.inCheck() && <p className="mt-1 font-semibold text-red-400">Check!</p>}

        {inviteLink && <div className="mt-4 space-y-2">
            <input readOnly aria-label="Invite link" value={inviteLink} onFocus={event => event.target.select()} className="w-full rounded-lg bg-slate-800 px-3 py-2 font-mono text-xs ring-1 ring-white/10" />
            <Button small onClick={() => navigator.clipboard.writeText(inviteLink).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Link copied" : "Copy invite link"}</Button>
        </div>}

        {waiting && <div className="mt-4">
            <Button small variant="secondary" onClick={() => { send("cancel"); setPhase({ name: "idle" }); }}>Cancel</Button>
        </div>}

        {playing && <div className="mt-4 space-y-2">
            {draw === "received" ? <>
                <p className="text-sm">Your opponent offers a draw.</p>
                <div className="grid grid-cols-2 gap-2">
                    <Button small onClick={() => send("draw_accept")}>Accept</Button>
                    <Button small variant="secondary" onClick={() => { send("draw_decline"); setDraw("none"); }}>Decline</Button>
                </div>
            </> : <div className="grid grid-cols-2 gap-2">
                <Button small variant="secondary" disabled={draw === "sent"} onClick={() => { send("draw_offer"); setDraw("sent"); }}>
                    {draw === "sent" ? "Draw offered" : "Offer draw"}
                </Button>
                <Button small variant="danger" onClick={() => {
                    if(confirmResign) send("resign");
                    setConfirmResign(!confirmResign);
                }}>{confirmResign ? "Confirm resign" : "Resign"}</Button>
            </div>}
            {draw === "declined" && <p className="text-sm text-slate-400">Draw offer declined.</p>}
        </div>}

        {(phase.name === "idle" || phase.name === "over") && <div className="mt-4 space-y-2">
            <Button disabled={!socket} onClick={() => join()}>{phase.name === "over" ? "New opponent" : "Find opponent"}</Button>
            <Button small variant="secondary" disabled={!socket} onClick={() => join({ action: "create" })}>Invite a friend</Button>
        </div>}
    </>;

    return <GameView
        chess={chess}
        orientation={color}
        movable={playing && socket ? color : null}
        names={color === "w" ? { w: me, b: them } : { w: them, b: me }}
        clock={clock}
        running={playing}
        connection={socket !== null}
        status={status}
        onMove={(move: MoveInput) => {
            chess.move(move);
            send("move", { move });
            setDraw(current => current === "received" ? "none" : current);
            setConfirmResign(false);
            refresh();
        }}>
        {(playing || phase.name === "over") && <Chat messages={messages} disabled={!playing || !socket} onSend={text => send("chat", { text })} />}
    </GameView>
}

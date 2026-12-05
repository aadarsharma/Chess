import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";
import { Layout } from "../components/Layout";
import { TIMES, useSettings } from "../lib/settings";

const LEVELS = [{ id: 1, label: "Easy" }, { id: 2, label: "Medium" }, { id: 3, label: "Hard" }];

const Choice = ({ selected, onClick, children }: { selected: boolean, onClick: () => void, children: React.ReactNode }) =>
    <button type="button" aria-pressed={selected} onClick={onClick} className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${selected ? "bg-emerald-500/20 ring-2 ring-emerald-400" : "bg-slate-800 ring-1 ring-white/10 hover:bg-slate-700"}`}>
        {children}
    </button>;

const Card = ({ title, text, children }: { title: string, text: string, children: React.ReactNode }) =>
    <section className="flex flex-col rounded-2xl bg-slate-900 p-6 ring-1 ring-white/10">
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mb-4 mt-1 text-sm text-slate-400">{text}</p>
        <div className="mt-auto space-y-3">{children}</div>
    </section>;

export const Landing = () => {
    const navigate = useNavigate();
    const [settings, update] = useSettings();
    const [time, setTime] = useState("5-0");
    const [level, setLevel] = useState(2);
    const [side, setSide] = useState("w");

    return <Layout>
        <div className="grid items-center gap-8 py-6 md:grid-cols-[1fr_16rem]">
            <div>
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Play chess online, in real time</h1>
                <p className="mt-3 text-lg text-slate-400">Take on a stranger, invite a friend, or practise against the computer. No account needed.</p>
                <label className="mt-5 block max-w-xs text-sm text-slate-400">
                    Your name
                    <input value={settings.name} maxLength={20} placeholder="Anonymous" onChange={event => update({ name: event.target.value })}
                        className="mt-1 w-full rounded-xl bg-slate-900 px-4 py-2 text-base text-white ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                </label>
            </div>
            <img src="/chessboard.jpeg" alt="" className="hidden w-full rounded-2xl shadow-2xl ring-1 ring-white/10 md:block" />
        </div>
        <div className="grid gap-4 pb-8 lg:grid-cols-3">
            <Card title="Play online" text="Pick a time control, then play a random opponent or invite a friend.">
                <div className="grid grid-cols-3 gap-2">
                    {TIMES.map(option => <Choice key={option.id} selected={time === option.id} onClick={() => setTime(option.id)}>
                        {option.label}<span className="block text-xs font-normal text-slate-400">{option.kind}</span>
                    </Choice>)}
                </div>
                <Button onClick={() => navigate(`/game?time=${time}`)}>Play online</Button>
                <Button variant="secondary" onClick={() => navigate(`/game?time=${time}&invite=1`)}>Invite a friend</Button>
            </Card>
            <Card title="Play the computer" text="Practise on your own, with undo.">
                <div className="grid grid-cols-3 gap-2">
                    {LEVELS.map(option => <Choice key={option.id} selected={level === option.id} onClick={() => setLevel(option.id)}>{option.label}</Choice>)}
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Choice selected={side === "w"} onClick={() => setSide("w")}>Play White</Choice>
                    <Choice selected={side === "b"} onClick={() => setSide("b")}>Play Black</Choice>
                </div>
                <Button onClick={() => navigate(`/computer?level=${level}&side=${side}`)}>Start practice</Button>
            </Card>
            <Card title="Pass and play" text="Two players sharing one screen.">
                <Button onClick={() => navigate("/local")}>Start local game</Button>
            </Card>
        </div>
    </Layout>
}

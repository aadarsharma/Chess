import { useState } from "react";
import { Button } from "./Button";

export type ChatMessage = { mine: boolean, from: string, text: string };

export const Chat = ({ messages, disabled, onSend }: { messages: ChatMessage[], disabled: boolean, onSend: (text: string) => void }) => {
    const [text, setText] = useState("");
    return <section className="rounded-2xl bg-slate-900/70 p-5 shadow-xl ring-1 ring-white/10 backdrop-blur">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Chat</h2>
        <div aria-live="polite" className="mt-2 flex max-h-40 flex-col-reverse overflow-y-auto text-sm">
            <div>
                {messages.length === 0 && <p className="text-slate-500">Say hello</p>}
                {messages.map((message, i) => <p key={i} className="break-words">
                    <span className={`font-semibold ${message.mine ? "text-emerald-400" : "text-sky-400"}`}>{message.mine ? "You" : message.from}: </span>
                    {message.text}
                </p>)}
            </div>
        </div>
        <form className="mt-3 flex gap-2" onSubmit={event => {
            event.preventDefault();
            if(text.trim() && !disabled) {
                onSend(text);
                setText("");
            }
        }}>
            <input value={text} maxLength={200} disabled={disabled} aria-label="Message" placeholder={disabled ? "Chat closed" : "Type a message"} onChange={event => setText(event.target.value)}
                className="min-w-0 flex-1 rounded-lg bg-slate-800 px-3 py-2 text-sm ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:opacity-40" />
            <div className="w-20"><Button small variant="secondary" disabled={disabled || !text.trim()} onClick={() => {
                onSend(text);
                setText("");
            }}>Send</Button></div>
        </form>
    </section>
}

import { Link } from "react-router-dom";
import { Theme, THEMES, useSettings } from "../lib/settings";

export const Layout = ({ children, connection }: { children: React.ReactNode, connection?: boolean }) => {
    const [settings, update] = useSettings();
    return <div className="mx-auto min-h-screen max-w-6xl px-4 py-4">
        <header className="mb-4 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
                <img src="/favicon.svg" alt="" className="h-9 w-9" />
                Chess
            </Link>
            <div className="flex items-center gap-4">
                {connection !== undefined && <span className="flex items-center gap-2 text-sm text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${connection ? "bg-emerald-400" : "animate-pulse bg-amber-400"}`} />
                    {connection ? "Connected" : "Connecting"}
                </span>}
                <div className="flex gap-1.5" role="group" aria-label="Board theme">
                    {(Object.keys(THEMES) as Theme[]).map(theme => <button type="button" key={theme} title={THEMES[theme].label} aria-label={`${THEMES[theme].label} board`} aria-pressed={settings.theme === theme}
                        onClick={() => update({ theme })}
                        className={`h-6 w-6 rounded-full ${THEMES[theme].dark} ${settings.theme === theme ? "ring-2 ring-white" : "ring-1 ring-white/20"}`} />)}
                </div>
            </div>
        </header>
        {children}
    </div>
}


export const Button = ({onClick, children, disabled} : {onClick: () => void, children: React.ReactNode, disabled?: boolean}) => {
    return <button onClick={onClick} disabled={disabled} className="w-full rounded-xl bg-emerald-500 px-8 py-4 text-xl font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none">
        {children}
    </button>
}

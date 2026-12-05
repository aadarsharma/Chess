const STYLES = {
    primary: "bg-emerald-500 text-slate-950 hover:bg-emerald-400",
    secondary: "bg-slate-800 text-slate-100 ring-1 ring-white/10 hover:bg-slate-700",
    danger: "bg-red-500/15 text-red-300 ring-1 ring-red-500/30 hover:bg-red-500/25",
};

export const Button = ({ onClick, children, disabled, variant = "primary", small }: {
    onClick: () => void,
    children: React.ReactNode,
    disabled?: boolean,
    variant?: keyof typeof STYLES,
    small?: boolean
}) => {
    return <button type="button" onClick={onClick} disabled={disabled} className={`w-full rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${small ? "px-3 py-2 text-sm" : "px-6 py-3 text-lg"} ${STYLES[variant]}`}>
        {children}
    </button>
}

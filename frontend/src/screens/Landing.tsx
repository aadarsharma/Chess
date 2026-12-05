import {useNavigate} from "react-router-dom";
import { Button } from "../components/Button";

export const Landing = () => {
    const navigate = useNavigate();
    return <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6 py-12">
        <div className="grid items-center gap-12 md:grid-cols-2">
            <img src="/chessboard.jpeg" alt="A chessboard" className="mx-auto w-full max-w-md rounded-2xl shadow-2xl ring-1 ring-white/10"/>
            <div className="text-center md:text-left">
                <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">Play chess online, in real time</h1>
                <p className="mt-4 text-lg text-slate-400">Get matched with another player and start a game in your browser. No account needed.</p>
                <div className="mx-auto mt-8 max-w-xs md:mx-0">
                    <Button onClick={() => navigate('/game')}>Play online</Button>
                </div>
            </div>
        </div>
    </main>
}

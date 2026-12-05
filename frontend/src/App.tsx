import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Game } from './screens/Game';
import { Landing } from './screens/Landing';
import { Offline } from './screens/Offline';

function Screens() {
  // A fresh key per visit gives every new game fresh state
  const { pathname } = useLocation();
  return <Routes key={pathname}>
    <Route path="/" element={<Landing />} />
    <Route path="/game" element={<Game />} />
    <Route path="/computer" element={<Offline computer />} />
    <Route path="/local" element={<Offline />} />
  </Routes>
}

function App() {
  return (
    <div className='min-h-screen bg-slate-950 bg-[radial-gradient(60rem_40rem_at_80%_-10%,rgba(16,185,129,0.18),transparent),radial-gradient(50rem_40rem_at_-10%_30%,rgba(56,189,248,0.10),transparent)] text-slate-100'>
      <BrowserRouter>
        <Screens />
      </BrowserRouter>
    </div>
  )
}

export default App

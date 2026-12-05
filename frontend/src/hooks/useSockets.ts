import { useEffect, useState } from "react";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8080";
const RETRY_MS = 3000;

export const useSocket = () => {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    useEffect(() => {
        let ws: WebSocket;
        let retry: number | undefined;
        let stopped = false;
        const connect = () => {
            ws = new WebSocket(WS_URL);
            ws.onopen = () => setSocket(ws);
            ws.onclose = () => {
                if(stopped) {
                    return;
                }
                setSocket(null);
                retry = window.setTimeout(connect, RETRY_MS);
            }
        }
        connect();
        return () => {
            stopped = true;
            window.clearTimeout(retry);
            ws.close();
        }
    }, []);
    return socket;
}

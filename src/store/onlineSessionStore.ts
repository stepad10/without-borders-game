import { createStore } from "solid-js/store";

export interface OnlineSessionState {
    isOnline: boolean;
    roomId: string | null;
    playerId: string | null; // My ID in the cloud
    playerName: string;
    isHost: boolean;
    error: string | null;
    connectedPlayers: Record<string, { name: string; isHost: boolean }>;
}

const INITIAL_STATE: OnlineSessionState = {
    isOnline: false,
    roomId: null,
    playerId: null,
    playerName: "",
    isHost: false,
    error: null,
    connectedPlayers: {},
};

export const [onlineSession, setOnlineSession] = createStore<OnlineSessionState>(INITIAL_STATE);

export const joinSession = (roomId: string, playerId: string, isHost: boolean) => {
    setOnlineSession({
        isOnline: true,
        roomId,
        playerId,
        isHost,
        error: null,
        connectedPlayers: {},
    });
    // Persist for recovery
    localStorage.setItem("bh_online_room", roomId);
    localStorage.setItem("bh_online_player", playerId);
    localStorage.setItem("bh_online_host", String(isHost));
};

export const leaveSession = () => {
    setOnlineSession(INITIAL_STATE);
    localStorage.removeItem("bh_online_room");
    localStorage.removeItem("bh_online_player");
    localStorage.removeItem("bh_online_host");
};

export const restoreSession = (): boolean => {
    const r = localStorage.getItem("bh_online_room");
    const p = localStorage.getItem("bh_online_player");
    const h = localStorage.getItem("bh_online_host");

    if (r && p) {
        setOnlineSession({
            isOnline: true,
            roomId: r,
            playerId: p,
            isHost: h === "true",
            error: null,
            connectedPlayers: {},
        });
        return true;
    }
    return false;
};

export const updateConnectedPlayers = (players: Record<string, { name: string; isHost: boolean }>) => {
    setOnlineSession("connectedPlayers", players);
};

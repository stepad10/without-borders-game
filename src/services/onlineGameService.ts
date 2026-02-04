import { syncState } from "../store/gameStore";
import { onlineSession, joinSession } from "../store/onlineSessionStore";
import { GameAction } from "../types/game";
import { GameStore } from "../store/state";

// Mock implementation to start UI development without Firebase credentials
// We will replace these with real Firebase calls later

export const OnlineGameService = {
    async createRoom(hostName: string): Promise<string> {
        // Mock Room Creation
        const roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
        console.log(`[MOCK] Creating room ${roomCode} for ${hostName}`);

        // Auto-join as host
        const playerId = "host-" + Date.now();
        joinSession(roomCode, playerId, true);

        return roomCode;
    },

    async joinRoom(roomCode: string, playerName: string): Promise<boolean> {
        console.log(`[MOCK] Joining room ${roomCode} as ${playerName}`);
        if (roomCode.length !== 4) return false;

        // Auto-join as client
        const playerId = "client-" + Date.now();
        joinSession(roomCode, playerId, false);
        return true;
    },

    // To be called by the Host when they perform an action
    sendAction(action: GameAction) {
        if (!onlineSession.isOnline) return;

        console.log(`[MOCK] Sending action to room ${onlineSession.roomId}:`, action);
        // For MVP Mock: Just dispatch locally
        // dispatch(action);
    },

    // To be called when we receive a state update from Firebase
    onStateUpdate(newState: Partial<GameStore>) {
        console.log(`[MOCK] Received state update`);
        syncState(newState);
    },
};

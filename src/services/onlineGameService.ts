import { FirebaseService, RoomData } from "./firebase";
import { syncState, dispatch, gameStore } from "../store/gameStore";
import { onlineSession, joinSession } from "../store/onlineSessionStore";
import { GameAction } from "../types/game";
import { GameStore, INITIAL_STATE } from "../store/state";

export const OnlineGameService = {
    async createRoom(hostName: string): Promise<string> {
        const roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
        const roomId = roomCode; // Simple mapping for now

        const playerId = "host-" + Date.now();

        // Initial Game State
        const initialState: GameStore = {
            ...INITIAL_STATE,
            dispatch: () => {},
            // Override initial state with host specific config if needed
        };

        const roomData: RoomData = {
            hostId: playerId,
            created: Date.now(),
            state: initialState,
            players: {
                [playerId]: { name: hostName, isHost: true },
            },
        };

        await FirebaseService.createRoom(roomId, roomData);

        // Join locally
        this.subscribeToRoom(roomId);
        joinSession(roomId, playerId, true);

        return roomId;
    },

    async joinRoom(roomId: string, playerName: string): Promise<boolean> {
        const exists = await FirebaseService.checkRoomExists(roomId);
        if (!exists) return false;

        const playerId = "client-" + Date.now();

        await FirebaseService.addPlayer(roomId, playerId, {
            name: playerName,
            isHost: false,
        });

        this.subscribeToRoom(roomId);
        joinSession(roomId, playerId, false);
        return true;
    },

    unsubscribe: null as (() => void) | null,

    subscribeToRoom(roomId: string) {
        if (this.unsubscribe) this.unsubscribe();

        this.unsubscribe = FirebaseService.subscribeToState(roomId, (data) => {
            console.log("[Firebase] State Synced");
            // Validate and sync
            syncState(data as Partial<GameStore>);
        });

        if (onlineSession.isHost) {
            this.listenForActions(roomId);
        }
    },

    // To be called by the Host when they perform an action
    async sendAction(action: GameAction) {
        if (!onlineSession.roomId) return;

        // Host Action: Apply directly & Update DB
        if (onlineSession.isHost) {
            dispatch(action);
            await this.syncHostState();
        } else {
            // Client Action: Push to 'actions' queue
            await FirebaseService.pushAction(onlineSession.roomId, {
                ...action,
                playerId: onlineSession.playerId,
                timestamp: Date.now(),
            });
        }
    },

    // Host only: Sync current store state to Firebase
    async syncHostState() {
        if (!onlineSession.roomId || !onlineSession.isHost) return;
        await FirebaseService.updateState(onlineSession.roomId, gameStore);
    },

    // Host only: Listen for client actions
    listenForActions(roomId: string) {
        if (!onlineSession.isHost) return;

        FirebaseService.listenForActions(roomId, (actionsData) => {
            // Process actions
            Object.entries(actionsData).forEach(([key, actionWrapper]) => {
                // Execute action locally (which updates gameStore)
                // We trust the structure from Firebase matches GameAction
                dispatch(actionWrapper as GameAction);

                // Remove from queue
                FirebaseService.removeAction(roomId, key);

                // Sync new state
                this.syncHostState();
            });
        });
    },
};

import { FirebaseService, RoomData } from "./firebase";
import { syncState, applyAction, gameStore } from "../store/gameStore";
import { onlineSession, joinSession, updateConnectedPlayers } from "../store/onlineSessionStore";
import { GameAction } from "../types/game";
import { GameStore, INITIAL_STATE } from "../store/state";

export const OnlineGameService = {
    async createRoom(hostName: string): Promise<string> {
        try {
            console.log("[Service] Starting Room Creation...");
            const roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
            const roomId = roomCode; // Simple mapping for now

            const playerId = "host-" + Date.now();

            // Initial Game State
            // IMPORTANT: Exclude 'dispatch' or any functions, as Firebase only accepts JSON.
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { dispatch, ...serializableState } = {
                ...INITIAL_STATE,
                // Override initial state with host specific config if needed
            } as GameStore;

            const roomData: RoomData = {
                hostId: playerId,
                created: Date.now(),
                state: serializableState,
                players: {
                    [playerId]: { name: hostName, isHost: true },
                },
            };

            await FirebaseService.createRoom(roomId, roomData);
            console.log("[Service] Room Created:", roomId);

            // Set up cleanup on disconnect
            FirebaseService.setupDisconnectCleanup(roomId);

            // Join locally first so session state is correct before subscribing
            joinSession(roomId, playerId, true);
            this.subscribeToRoom(roomId);

            return roomId;
        } catch (error) {
            console.error("Failed to create room:", error);
            throw error;
        }
    },

    async joinRoom(roomId: string, playerName: string): Promise<boolean> {
        const exists = await FirebaseService.checkRoomExists(roomId);
        if (!exists) return false;

        const playerId = "client-" + Date.now();

        await FirebaseService.addPlayer(roomId, playerId, {
            name: playerName,
            isHost: false,
        });

        joinSession(roomId, playerId, false);
        this.subscribeToRoom(roomId);
        return true;
    },

    unsubscribe: null as (() => void) | null,
    unsubscribePlayers: null as (() => void) | null,

    subscribeToRoom(roomId: string) {
        if (this.unsubscribe) this.unsubscribe();
        if (this.unsubscribePlayers) this.unsubscribePlayers();

        this.unsubscribe = FirebaseService.subscribeToState(roomId, (data) => {
            console.log("[Firebase] State Synced");
            // Validate and sync
            syncState(data as Partial<GameStore>);
        });

        this.unsubscribePlayers = FirebaseService.subscribeToPlayers(roomId, (players) => {
            // Update connected players in session store
            updateConnectedPlayers(players);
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
            // Apply locally without triggering recursion or network check
            applyAction(action);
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

        // Exclude dispatch function
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { dispatch: _, ...serializableState } = gameStore;

        await FirebaseService.updateState(onlineSession.roomId, serializableState);
    },

    // Host only: Listen for client actions
    listenForActions(roomId: string) {
        if (!onlineSession.isHost) return;

        FirebaseService.listenForActions(roomId, (actionsData) => {
            // Process actions
            Object.entries(actionsData).forEach(([key, actionWrapper]) => {
                // Execute action locally (which updates gameStore)
                // Use applyAction to prevent recursion
                const storedAction = actionWrapper as { type: string; payload?: unknown; timestamp: number };
                const action = storedAction as unknown as GameAction;

                // If it's a PLACE_TOKEN sent by a guest, explicitly pass down the network timestamp
                // so the reducer doesn't generate a new one, breaking sync parity.
                if (action.type === "PLACE_TOKEN" && storedAction.timestamp) {
                    action.payload.timestamp = storedAction.timestamp;
                }

                applyAction(action);

                // Remove from queue
                FirebaseService.removeAction(roomId, key);

                // Sync new state
                this.syncHostState();
            });
        });
    },
};

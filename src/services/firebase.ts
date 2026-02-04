import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, get, push, onValue, off, update, remove, onDisconnect } from "firebase/database";

// Configuration from environment variables
// You will need to create a .env.local file with these values
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Data Types for DB operations
export interface RoomData {
    hostId: string;
    created: number;
    state: unknown; // GameStore
    players: Record<string, { name: string; isHost: boolean }>;
}

// Database Schema Constants
export const DB_SCHEMA = {
    ROOMS: "rooms",
    PLAYERS: "players",
    STATE: "state",
    ACTIONS: "actions",
} as const;

export const FirebaseService = {
    // Room Management
    async createRoom(roomId: string, data: RoomData): Promise<void> {
        await set(ref(db, `${DB_SCHEMA.ROOMS}/${roomId}`), data);
    },

    async checkRoomExists(roomId: string): Promise<boolean> {
        const snapshot = await get(ref(db, `${DB_SCHEMA.ROOMS}/${roomId}`));
        return snapshot.exists();
    },

    async addPlayer(roomId: string, playerId: string, playerData: { name: string; isHost: boolean }): Promise<void> {
        await update(ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.PLAYERS}/${playerId}`), playerData);
    },

    subscribeToPlayers(roomId: string, callback: (players: Record<string, { name: string; isHost: boolean }>) => void): () => void {
        const playersRef = ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.PLAYERS}`);
        const handler = onValue(playersRef, (snapshot) => {
            const data = snapshot.val();
            if (data) callback(data);
        });
        return () => off(playersRef, "value", handler);
    },

    // Cleanup
    setupDisconnectCleanup(roomId: string): void {
        const roomRef = ref(db, `${DB_SCHEMA.ROOMS}/${roomId}`);
        onDisconnect(roomRef).remove();
    },

    // State Synchronization
    subscribeToState(roomId: string, callback: (data: unknown) => void): () => void {
        const stateRef = ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.STATE}`);
        const handler = onValue(stateRef, (snapshot) => {
            const data = snapshot.val();
            if (data) callback(data);
        });
        return () => off(stateRef, "value", handler);
    },

    async updateState(roomId: string, newState: unknown): Promise<void> {
        await set(ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.STATE}`), newState);
    },

    // Action Handling
    async pushAction(roomId: string, action: unknown): Promise<void> {
        await push(ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.ACTIONS}`), action);
    },

    listenForActions(roomId: string, callback: (actions: Record<string, unknown>) => void): () => void {
        const actionsRef = ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.ACTIONS}`);
        const handler = onValue(actionsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) callback(data);
        });
        return () => off(actionsRef, "value", handler);
    },

    async removeAction(roomId: string, actionKey: string): Promise<void> {
        await remove(ref(db, `${DB_SCHEMA.ROOMS}/${roomId}/${DB_SCHEMA.ACTIONS}/${actionKey}`));
    },
};

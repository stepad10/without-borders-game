import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { gameStore, setGameStore, dispatch, INITIAL_STATE, applyAction } from "./gameStore";
import { onlineSession, setOnlineSession } from "./onlineSessionStore";
import { GameAction } from "../types/game";
import { reconcile } from "solid-js/store";
import { OnlineGameService } from "../services/onlineGameService";

describe("Online Play Interaction Verification", () => {
    beforeEach(() => {
        // Reset Game Store
        setGameStore(
            reconcile({
                ...INITIAL_STATE,
                dispatch: (action: GameAction) => dispatch(action),
            }),
        );

        // Setup a common game state
        setGameStore({
            round: 1,
            phase: "TRAVEL_PLANNING",
            players: {
                host123: { id: "host123", name: "Host Player", money: 100, color: "red", tokens: { remaining: 1, placed: false } },
                guest456: { id: "guest456", name: "Guest Player", money: 100, color: "blue", tokens: { remaining: 1, placed: false } },
            },
            offer: ["FR", "DE", "ES"],
            currentSelections: {},
        });

        // Reset Online Session Store
        setOnlineSession({
            isOnline: false,
            roomId: null,
            playerId: null,
            playerName: "",
            isHost: false,
            error: null,
            connectedPlayers: {},
        });

        vi.spyOn(OnlineGameService, "sendAction").mockImplementation(async (action) => {
            // Mock implementation to just apply locally for the test so we don't hit Firebase
            applyAction(action);
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("Guest should be able to select options based on their local session ID", () => {
        // 1. Simulate the Guest client state
        setOnlineSession({
            isOnline: true,
            roomId: "ROOM1",
            playerId: "guest456", // Local identity is the guest
            playerName: "Guest Player",
            isHost: false,
            error: null,
            connectedPlayers: {},
        });

        // 2. Simulate the UI logic in CardOffer.tsx or MapRegion.tsx
        // The UI checks if there is a local playerId to allow interaction
        const myId = onlineSession.playerId;
        const isClickable = () => !!myId && gameStore.phase === "TRAVEL_PLANNING";

        // Assert the UI would allow the guest to click
        expect(isClickable()).toBe(true);
        expect(myId).toBe("guest456");

        // 3. Simulate the user clicking a card (e.g., "FR")
        if (isClickable() && myId) {
            dispatch({ type: "PLACE_TOKEN", payload: { playerId: myId, countryId: "FR" } });
        }

        // 4. Verify the store was updated for the GUEST, independent of any "active" player state
        expect(gameStore.currentSelections["guest456"]).toContain("FR");
        // Ensure host has no selections
        expect(gameStore.currentSelections["host123"]).toBeUndefined();
    });

    it("Host should be able to select options based on their local session ID", () => {
        // 1. Simulate the Host client state
        setOnlineSession({
            isOnline: true,
            roomId: "ROOM1",
            playerId: "host123", // Local identity is the host
            playerName: "Host Player",
            isHost: true,
            error: null,
            connectedPlayers: {},
        });

        const myId = onlineSession.playerId;
        const isClickable = () => !!myId && gameStore.phase === "TRAVEL_PLANNING";

        expect(isClickable()).toBe(true);

        // Simulate click
        if (isClickable() && myId) {
            dispatch({ type: "PLACE_TOKEN", payload: { playerId: myId, countryId: "ES" } });
        }

        // Verify the store was updated for the HOST
        expect(gameStore.currentSelections["host123"]).toContain("ES");
        expect(gameStore.currentSelections["guest456"]).toBeUndefined();
    });

    it("Offline play should prevent interaction if no player is identified", () => {
        // In the new decoupled architecture, offline play would require mapping physical
        // hot-seat users to a local session, or it's simply disabled.
        // Let's verify that without a playerId, nothing can be selected.

        // 1. Simulate Offline State (noplayerId assigned)
        setOnlineSession({
            isOnline: false,
            roomId: null,
            playerId: null, // No one is locally identified
            playerName: "",
            isHost: false,
            error: null,
            connectedPlayers: {},
        });

        const myId = onlineSession.playerId;
        const isClickable = () => !!myId && gameStore.phase === "TRAVEL_PLANNING";

        // UI should NOT be clickable
        expect(isClickable()).toBe(false);

        // Attempting to dispatch without an ID would error or be blocked by UI
        if (isClickable() && myId) {
            dispatch({ type: "PLACE_TOKEN", payload: { playerId: myId, countryId: "DE" } });
        }

        // No selections should be made
        expect(gameStore.currentSelections).toEqual({});
    });
});

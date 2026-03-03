import { createStore, reconcile } from "solid-js/store";
import { GameAction } from "../types/game";
import { INITIAL_STATE, GameStore } from "./state";
import { reducer } from "./reducer";

// Re-export state interfaces and initial state for consumers
export type { GameStore, RoundSummary } from "./state";
export { INITIAL_STATE } from "./state";

// Create SolidJS Store
export const [gameStore, setGameStore] = createStore<GameStore>({
    ...INITIAL_STATE,
    dispatch: (action: GameAction) => dispatch(action),
});

import { OnlineGameService } from "../services/onlineGameService";
import { onlineSession } from "./onlineSessionStore";

// Dispatch function
// Internal helper to apply action locally without network side effects or recursion checks
export const applyAction = (action: GameAction) => {
    // Manually compose the next state so reconcile can wipe omitted nested keys (like cleared selections)
    const nextState = { ...gameStore, ...reducer(gameStore, action) } as GameStore;
    setGameStore(reconcile(nextState));
};

export const dispatch = (action: GameAction) => {
    if (onlineSession.isOnline) {
        OnlineGameService.sendAction(action);
    } else {
        applyAction(action);
    }
};

// Helper: Force sync state (for Online Play)
export const syncState = (newState: Partial<GameStore>) => {
    console.log("[DEBUG syncState] Incoming Phase:", newState.phase, "Round:", newState.round);
    console.log("[DEBUG syncState] Incoming State Payload keys:", Object.keys(newState));

    // Preserve local dispatch function while reconciling external DB state.
    // Spread INITIAL_STATE first because Firebase RTDB deletes empty arrays/objects,
    // and reconcile() needs them present to avoid setting root keys to undefined.
    const nextState = { ...INITIAL_STATE, ...newState, dispatch: gameStore.dispatch } as GameStore;

    console.log("[DEBUG syncState] Target Reconciled Phase:", nextState.phase);
    setGameStore(reconcile(nextState));
};

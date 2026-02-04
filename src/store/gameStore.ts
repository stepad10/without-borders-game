import { createStore } from "solid-js/store";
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
    setGameStore((state) => reducer(state, action));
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
    setGameStore(newState);
};

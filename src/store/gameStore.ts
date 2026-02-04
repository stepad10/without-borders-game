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

// Dispatch function
export const dispatch = (action: GameAction) => {
    // Intercept for Online Play: If we are a Client, we send action to host instead of reducing locally
    // (This logic will be hooked up in the Service later)
    setGameStore((state) => reducer(state, action));
};

// Helper: Force sync state (for Online Play)
export const syncState = (newState: Partial<GameStore>) => {
    setGameStore(newState);
};

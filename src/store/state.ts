import { GameAction, GameState, CountryId } from "../types/game";

export interface RoundSummary {
    round: number;
    players: Record<
        string,
        {
            journeyCost: number;
            stackingPenalty: number;
            space40Cost: number;
            totalCost: number;
            totalEarnings?: number; // For Round 7
            path: CountryId[] | null; // The actual path taken
        }
    >;
}

export interface GameStore extends GameState {
    settings: {
        mapStyle: "blank" | "codes";
        map: "europe";
        stackingRule: "ordered" | "none";
    };
    roundHistory: RoundSummary[];
    dispatch: (action: GameAction | { type: "UPDATE_SETTINGS"; payload: Partial<GameStore["settings"]> }) => void;
}

export const INITIAL_STATE: Omit<GameStore, "dispatch"> = {
    round: 1,
    phase: "MENU",
    players: {},
    offer: [],
    startingCountry: null,
    destinationCountry: null,
    placements: [],
    deck: [],
    discard: [],
    currentSelections: {},
    settings: {
        mapStyle: "blank",
        map: "europe",
        stackingRule: "none", // Default: No stacking penalties (Casual friendly)
    },
    roundHistory: [],
};

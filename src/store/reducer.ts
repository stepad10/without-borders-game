import { GameAction, CountryId, Player } from "../types/game";
import { GameStore, RoundSummary } from "./state";
import { EUROPE_GRAPH } from "../data/europeGraph";
import { findMultiStagePath, calculateJourneyCost } from "../game-core/pathfinding";

// Helper to shuffle array
const shuffle = <T>(array: T[]): T[] => {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
};

// --- Action Handlers ---

function handleStartGame(state: GameStore, payload: { players: { id: string; name: string; isHost: boolean }[] }): Partial<GameStore> {
    const mapGraph = state.settings.map === "europe" ? EUROPE_GRAPH : EUROPE_GRAPH;
    const allCountries = Object.keys(mapGraph) as CountryId[];
    const deck = shuffle(allCountries);
    const roomPlayers = payload.players;

    return {
        ...state,
        round: 1,
        phase: "DEALING",

        players: roomPlayers.reduce(
            (acc: Record<string, Player>, p, idx: number) => ({
                ...acc,
                [p.id]: {
                    id: p.id,
                    name: p.name,
                    color: ["#ef4444", "#3b82f6", "#22c55e", "#eab308", "#8b5cf6", "#ec4899"][idx % 6], // Extended colors
                    money: 100, // Part 1 (Rounds 1-2) Start Money
                    tokens: { remaining: 1, placed: false },
                },
            }),
            {} as Record<string, Player>,
        ),
        activePlayerId: roomPlayers[0].id, // Auto-select first player
        placements: [],
        offer: [],
        startingCountry: null,
        deck,
        discard: [],
        currentSelections: {},
        roundHistory: [],
    };
}

function handleDealRound(state: GameStore, payload: { round: number }): Partial<GameStore> {
    // ... (unchanged)
    const { round } = payload;
    let currentDeck = [...state.deck];
    let currentDiscard = [...state.discard];

    const drawCard = (): CountryId | undefined => {
        if (currentDeck.length === 0) {
            if (currentDiscard.length === 0) return undefined;
            currentDeck = shuffle(currentDiscard);
            currentDiscard = [];
        }
        return currentDeck.pop();
    };

    const offer: CountryId[] = [];

    // Draw 7 for offer
    for (let i = 0; i < 7; i++) {
        const card = drawCard();
        if (card) offer.push(card);
    }

    // Draw Starting Country
    const startingCountry = drawCard() || null;

    // Draw Destination Country (Only for Rounds 5-7)
    let destinationCountry: CountryId | null = null;
    if (round >= 5) {
        destinationCountry = drawCard() || null;
    }

    // Money Increase Rules (Part 2 & 3)
    const updatedPlayersForDeal = { ...state.players };
    if (round === 3) {
        // Part 2: Add 200€
        Object.keys(updatedPlayersForDeal).forEach((pid) => {
            updatedPlayersForDeal[pid] = {
                ...updatedPlayersForDeal[pid],
                money: updatedPlayersForDeal[pid].money + 200,
            };
        });
    } else if (round === 5) {
        // Part 3: Add 300€
        Object.keys(updatedPlayersForDeal).forEach((pid) => {
            updatedPlayersForDeal[pid] = {
                ...updatedPlayersForDeal[pid],
                money: updatedPlayersForDeal[pid].money + 300,
            };
        });
    }

    return {
        ...state,
        round: round,
        phase: "TRAVEL_PLANNING",
        players: updatedPlayersForDeal,
        deck: currentDeck,
        discard: currentDiscard,
        offer,
        startingCountry,
        destinationCountry,
        placements: [], // Visual reset (though history usually kept in real game, for now reset for clarity)
        currentSelections: {}, // Reset selections
    };
}

function handleResolveRound(state: GameStore): Partial<GameStore> {
    // Move all current board cards to discard
    const usedCards: CountryId[] = [...state.offer];
    if (state.startingCountry) usedCards.push(state.startingCountry);
    if (state.destinationCountry) usedCards.push(state.destinationCountry);

    // Scoring Logic
    const updatedPlayers = { ...state.players };
    const selections = { ...state.currentSelections }; // Clone to mutate with defaults
    const start = state.startingCountry;
    const dest = state.destinationCountry;
    const isFinale = state.round === 7;

    const requiredSelections = state.round <= 2 ? 1 : 2;

    // Auto-Select Defaults Logic
    Object.keys(state.players).forEach((pid) => {
        const playerSelections = selections[pid] || [];
        if (playerSelections.length < requiredSelections) {
            const needed = requiredSelections - playerSelections.length;
            const newSelections = [...playerSelections];

            // Prioritize "SPACE_40" (Take 40)
            if (needed > 0 && !newSelections.includes("SPACE_40")) {
                newSelections.push("SPACE_40");
            }

            // If still needed, fill with first available offer cards
            let offerIndex = 0;
            while (newSelections.length < requiredSelections && offerIndex < state.offer.length) {
                const card = state.offer[offerIndex];
                if (!newSelections.includes(card)) {
                    newSelections.push(card);
                }
                offerIndex++;
            }

            selections[pid] = newSelections;
        }
    });

    // Validation: Ensure all players have correct number of selections (should be true now)
    const allReady = Object.keys(state.players).every((pid) => {
        const s = selections[pid] || [];
        return s.length === requiredSelections;
    });

    if (!allReady) {
        console.warn("Attempted to resolve round without all players ready even after auto-select.");
        return state; // No-op if not ready
    }

    const currentRoundSummary: RoundSummary = {
        round: state.round,
        players: {},
    };

    if (start) {
        Object.keys(updatedPlayers).forEach((pid) => {
            const player = { ...updatedPlayers[pid] };
            const choices = selections[pid] || [];

            let journeyCost = 0;
            let stackingPenalty = 0;
            let space40Cost = 0;
            let roundEarnings = 0;
            let calculatedPath: CountryId[] | null = null;

            // Calculate Journey Cost
            // Filter out SPACE_40 for travel path
            const travelDestinations = choices.filter((c) => c !== "SPACE_40");

            if (travelDestinations.length > 0) {
                try {
                    const fullPath = [start, ...travelDestinations];
                    if (dest) fullPath.push(dest);

                    const path = findMultiStagePath(fullPath, EUROPE_GRAPH);

                    if (path) {
                        calculatedPath = path;
                        // Pass fullPath as waypoints for Neighbor Penalty calculation
                        const cost = calculateJourneyCost(path, EUROPE_GRAPH, fullPath);
                        if (isFinale) {
                            roundEarnings += cost.total;
                        } else {
                            journeyCost += cost.total;
                        }
                    }
                } catch (e) {
                    console.error("Pathfinding failed", e);
                }
            }

            // Base Cost for Space 40
            if (choices.includes("SPACE_40")) {
                space40Cost += 40;
            }

            // Stacking Penalty (Check ALL choices, including SPACE_40)
            choices.forEach((cid) => {
                const tokensOnCountry = state.placements.filter((p) => p.countryId === cid);

                // Sort by timestamp (asc) to determine who was first
                tokensOnCountry.sort((a, b) => a.timestamp - b.timestamp);

                // If rule is 'none', no penalty ever.
                // If rule is 'ordered' (default), first player is safe, others pay.
                if (state.settings.stackingRule === "ordered") {
                    const myIndex = tokensOnCountry.findIndex((p) => p.playerId === pid);
                    if (myIndex > 0) {
                        stackingPenalty += 10;
                    }
                }
            });

            const totalCost = journeyCost + space40Cost + stackingPenalty;

            if (isFinale) {
                roundEarnings -= stackingPenalty;
                player.money += roundEarnings;
            } else {
                player.money = Math.max(0, player.money - totalCost);
            }

            // Store summary for this player
            currentRoundSummary.players[pid] = {
                journeyCost,
                stackingPenalty,
                space40Cost,
                totalCost,
                totalEarnings: isFinale ? roundEarnings : undefined,
                path: calculatedPath,
            };

            // Consume token
            if (player.tokens.remaining > 0) {
                player.tokens = {
                    ...player.tokens,
                    remaining: player.tokens.remaining - 1,
                    placed: true,
                };
            }

            updatedPlayers[pid] = player;
        });
    }

    const nextRound = state.round + 1;
    const nextPhase = nextRound > 7 ? "GAME_END" : "ROUND_END";

    return {
        ...state,
        phase: nextPhase,
        players: updatedPlayers,
        offer: [],
        startingCountry: null,
        destinationCountry: null,
        discard: [...state.discard, ...usedCards],
        currentSelections: {},
        roundHistory: [...state.roundHistory, currentRoundSummary],
    };
}

function handlePlaceToken(state: GameStore, payload: { playerId: string; countryId: CountryId }): Partial<GameStore> {
    const { playerId, countryId } = payload;

    // Limit selections based on round
    // Rounds 1-2: 1 selection
    // Rounds 3-6: 2 selections
    const maxSelections = state.round <= 2 ? 1 : 2;

    const playerSelections = state.currentSelections[playerId] || [];

    let newSelections = [...playerSelections];

    // Standard toggle logic for all selections, including SPACE_40
    if (newSelections.includes(countryId)) {
        newSelections = newSelections.filter((c) => c !== countryId);
    } else if (newSelections.length < maxSelections) {
        newSelections.push(countryId);
    }

    // Create new placements, preserving timestamps for existing selections
    const currentPlayerPlacements = state.placements.filter((p) => p.playerId === playerId);
    const newPlacements = newSelections.map((cid) => {
        const existing = currentPlayerPlacements.find((p) => p.countryId === cid);
        return existing ? existing : { playerId, countryId: cid, timestamp: Date.now() };
    });

    return {
        ...state,
        currentSelections: {
            ...state.currentSelections,
            [playerId]: newSelections,
        },
        // Update placements
        placements: [
            ...state.placements.filter((p) => p.playerId !== playerId), // Remove old for this player
            ...newPlacements,
        ],
    };
}

// --- Main Reducer ---

export function reducer(state: GameStore, action: GameAction): Partial<GameStore> {
    switch (action.type) {
        case "ENTER_SETUP":
            return { ...state, phase: "SETUP" };

        case "ENTER_LOBBY":
            return { ...state, phase: "LOBBY" }; // Payload (room code) is handled by onlineSessionStore

        case "UPDATE_SETTINGS":
            return {
                ...state,
                settings: { ...state.settings, ...action.payload },
            };

        case "SET_ACTIVE_PLAYER":
            return { ...state, activePlayerId: action.payload };

        case "SET_HIGHLIGHTED_PLAYER":
            return { ...state, highlightedPlayerId: action.payload };

        case "START_GAME":
            return handleStartGame(state, action.payload);

        case "DEAL_ROUND":
            return handleDealRound(state, action.payload);

        case "RESOLVE_ROUND":
            return handleResolveRound(state);

        case "PLACE_TOKEN":
            return handlePlaceToken(state, action.payload);

        default:
            return state;
    }
}

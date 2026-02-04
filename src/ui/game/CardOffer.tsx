import { gameStore, dispatch } from "../../store/gameStore";
import { EUROPE_GRAPH } from "../../data/europeGraph";
import { createMemo, For, Show } from "solid-js";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function CardOffer() {
    // Helpers to get name from ID
    const getName = (id: string | null) => (id ? EUROPE_GRAPH[id]?.name || id : "");

    const offerItems = createMemo(() => [...gameStore.offer, "SPACE_40"]);

    return (
        <div class="absolute left-1/2 top-5 z-40 flex -translate-x-1/2 flex-col items-center gap-4 pointer-events-none">
            {/* Start / Destination Center Cards */}
            <div class="flex gap-8 pointer-events-auto">
                <Show when={gameStore.startingCountry}>
                    <Card class="border border-green-500/50 bg-slate-900/90 shadow-lg backdrop-blur-md">
                        <CardContent class="p-3 text-center">
                            <div class="text-[0.65rem] uppercase tracking-wider text-slate-400">Start</div>
                            <div class="text-lg font-bold text-green-400 leading-tight drop-shadow-sm">{getName(gameStore.startingCountry)}</div>
                        </CardContent>
                    </Card>
                </Show>

                <Show when={gameStore.destinationCountry}>
                    <Card class="border border-red-500/50 bg-slate-900/90 shadow-lg backdrop-blur-md">
                        <CardContent class="p-3 text-center">
                            <div class="text-[0.65rem] uppercase tracking-wider text-slate-400">Destination</div>
                            <div class="text-lg font-bold text-red-400 leading-tight drop-shadow-sm">{getName(gameStore.destinationCountry)}</div>
                        </CardContent>
                    </Card>
                </Show>
            </div>

            {/* Offer Bar */}
            <Show when={gameStore.offer.length > 0}>
                <div class="flex gap-2 rounded-xl bg-slate-950/80 p-2 shadow-2xl backdrop-blur-md pointer-events-auto border border-white/10">
                    <For each={offerItems()}>
                        {(countryId) => {
                            const isSpace40 = countryId === "SPACE_40";
                            // Reactive checking of selection
                            const isSelected = () =>
                                gameStore.activePlayerId && (gameStore.currentSelections[gameStore.activePlayerId] || []).includes(countryId);

                            // Find all players who selected this
                            const selectingPlayers = createMemo(() =>
                                Object.keys(gameStore.currentSelections)
                                    .filter((pid) => gameStore.currentSelections[pid]?.includes(countryId))
                                    .map((pid) => gameStore.players[pid]),
                            );

                            const handleCardClick = () => {
                                if (gameStore.activePlayerId && gameStore.phase === "TRAVEL_PLANNING") {
                                    dispatch({ type: "PLACE_TOKEN", payload: { playerId: gameStore.activePlayerId, countryId } });
                                }
                            };

                            const isClickable = () => gameStore.activePlayerId && gameStore.phase === "TRAVEL_PLANNING";

                            return (
                                <Card
                                    onClick={handleCardClick}
                                    class={cn(
                                        "flex min-w-[6rem] cursor-pointer flex-col items-center justify-between transition-all duration-200",
                                        isSelected()
                                            ? "border border-blue-500/50 bg-blue-900/30 shadow-[0_0_10px_rgba(59,130,246,0.5)] scale-105"
                                            : "border border-white/5 bg-slate-800/50 hover:bg-slate-700/80 hover:border-white/20 hover:scale-105",
                                        !isClickable() && "cursor-default hover:scale-100 opacity-80",
                                    )}
                                >
                                    <CardContent class="flex flex-col items-center gap-1 p-2">
                                        <div class={cn("font-bold text-sm", isSelected() ? "text-blue-300" : "text-slate-200")}>
                                            {isSpace40 ? "Space 40" : getName(countryId)}
                                        </div>
                                        <Show when={isSpace40}>
                                            <div class="text-[0.6rem] text-slate-400">Pass (-40€)</div>
                                        </Show>

                                        {/* Player Tokens */}
                                        <div class="mt-1 flex flex-wrap justify-center gap-1">
                                            <For each={selectingPlayers()}>
                                                {(p) => (
                                                    <div
                                                        class="h-3 w-3 rounded-full border border-white shadow-sm ring-1 ring-black/5"
                                                        style={{ background: p.color }}
                                                        title={p.name}
                                                    />
                                                )}
                                            </For>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        }}
                    </For>
                </div>
            </Show>
        </div>
    );
}

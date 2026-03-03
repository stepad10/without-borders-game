import { gameStore, dispatch } from "../../store/gameStore";
import { EUROPE_GRAPH } from "../../data/europeGraph";
import { createMemo, For, Show } from "solid-js";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { onlineSession } from "../../store/onlineSessionStore";

export function CardOffer() {
    // Helpers to get name from ID
    const getName = (id: string | null) => (id ? EUROPE_GRAPH[id]?.name || id : "");

    const offerItems = createMemo(() => [...gameStore.offer, "SPACE_40"]);

    return (
        <div class="absolute left-1/2 top-5 z-40 flex -translate-x-1/2 flex-col items-center gap-4 pointer-events-none">
            <Show when={gameStore.startingCountry || gameStore.destinationCountry || gameStore.offer.length > 0}>
                <div class="flex gap-2 rounded-xl bg-slate-950/80 p-2 shadow-2xl backdrop-blur-md pointer-events-auto border border-white/10 items-stretch">
                    {/* Start Card - Beginning */}
                    <Show when={gameStore.startingCountry}>
                        <Card class="flex min-w-[7rem] flex-col justify-center border border-green-500/50 bg-slate-900/60 shadow-lg backdrop-blur-md">
                            <CardContent class="p-2 text-center">
                                <div class="text-[0.6rem] uppercase tracking-wider text-green-500/80 font-semibold mb-1">Start</div>
                                <div class="text-sm font-bold text-green-400 leading-tight drop-shadow-sm">{getName(gameStore.startingCountry)}</div>
                            </CardContent>
                        </Card>
                    </Show>

                    {/* Offer Cards - Middle */}
                    <For each={offerItems()}>
                        {(countryId) => {
                            const isSpace40 = countryId === "SPACE_40";
                            // Reactive checking of selection
                            const isSelected = () => {
                                const myId = onlineSession.playerId;
                                return myId && (gameStore.currentSelections[myId] || []).includes(countryId);
                            };

                            // Find all players who selected this and sort by placement timestamp
                            const selectingPlayers = createMemo(() => {
                                const placementsForCountry = gameStore.placements.filter((p) => p.countryId === countryId);
                                const sortedPlacements = [...placementsForCountry].sort((a, b) => a.timestamp - b.timestamp);
                                return sortedPlacements.map((p) => gameStore.players[p.playerId]);
                            });

                            const handleCardClick = () => {
                                const myId = onlineSession.playerId;
                                if (myId && gameStore.phase === "TRAVEL_PLANNING") {
                                    dispatch({ type: "PLACE_TOKEN", payload: { playerId: myId, countryId } });
                                }
                            };

                            const isClickable = () => onlineSession.playerId && gameStore.phase === "TRAVEL_PLANNING";

                            return (
                                <Card
                                    onClick={handleCardClick}
                                    class={cn(
                                        "flex min-w-[6rem] cursor-pointer flex-col items-center justify-between transition-all duration-200 border",
                                        isSelected()
                                            ? "border-blue-500/50 bg-blue-900/30 shadow-[0_0_10px_rgba(59,130,246,0.5)] scale-105 z-10"
                                            : "border-white/5 bg-slate-800/50 hover:bg-slate-700/80 hover:border-white/20 hover:scale-105",
                                        !isClickable() && "cursor-default hover:scale-100 opacity-80",
                                    )}
                                >
                                    <CardContent class="flex flex-col items-center justify-center gap-1 p-2 w-full h-full">
                                        <div class={cn("font-bold text-sm text-center leading-tight", isSelected() ? "text-blue-300" : "text-slate-200")}>
                                            {isSpace40 ? "Space 40" : getName(countryId)}
                                        </div>
                                        <Show when={isSpace40}>
                                            <div class="text-[0.6rem] text-slate-400 font-medium">Pass (-40€)</div>
                                        </Show>

                                        {/* Player Tokens */}
                                        <div class="mt-2 flex flex-wrap justify-center gap-1 min-h-[0.75rem]">
                                            <For each={selectingPlayers()}>
                                                {(p) => (
                                                    <div
                                                        class="h-3 w-3 rounded-full border border-white/20 shadow-sm ring-1 ring-black/10"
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

                    {/* Destination Card - End */}
                    <Show when={gameStore.destinationCountry}>
                        <Card class="flex min-w-[7rem] flex-col justify-center border border-red-500/50 bg-slate-900/60 shadow-lg backdrop-blur-md">
                            <CardContent class="p-2 text-center">
                                <div class="text-[0.6rem] uppercase tracking-wider text-red-500/80 font-semibold mb-1">Destination</div>
                                <div class="text-sm font-bold text-red-400 leading-tight drop-shadow-sm">{getName(gameStore.destinationCountry)}</div>
                            </CardContent>
                        </Card>
                    </Show>
                </div>
            </Show>
        </div>
    );
}

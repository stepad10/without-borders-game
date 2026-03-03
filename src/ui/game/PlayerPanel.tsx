import { gameStore } from "../../store/gameStore";
import { For, Show, createMemo } from "solid-js";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { onlineSession } from "../../store/onlineSessionStore";
import { hoveredPlayerId, setHoveredPlayerId } from "../../store/uiStore";

export function PlayerPanel() {
    const playerIds = createMemo(() => Object.keys(gameStore.players));

    return (
        <Show when={playerIds().length > 0}>
            <div class="absolute bottom-5 left-5 right-5 z-40 flex justify-center gap-4 pointer-events-none">
                <For each={playerIds()}>
                    {(id) => {
                        const p = () => gameStore.players[id];
                        const isMe = () => id === onlineSession.playerId;
                        const isHovered = () => hoveredPlayerId() === id;
                        const selectionCount = () => (gameStore.currentSelections[id] || []).length;
                        const isReady = () => selectionCount() === (gameStore.round <= 2 ? 1 : 2);

                        return (
                            <Card
                                onMouseEnter={() => setHoveredPlayerId(id)}
                                onMouseLeave={() => setHoveredPlayerId(null)}
                                class={cn(
                                    "min-w-[9rem] overflow-hidden border transition-all duration-300 pointer-events-auto cursor-pointer",
                                    isMe() && !isHovered()
                                        ? "translate-y-[-0.5rem] border-white/20 bg-slate-900/90 shadow-[0_0_15px_rgba(0,0,0,0.5)] backdrop-blur-md ring-1 ring-white/20"
                                        : isHovered()
                                          ? "translate-y-[-0.5rem] border-white/40 bg-slate-800/95 shadow-[0_0_20px_rgba(255,255,255,0.2)] backdrop-blur-md ring-1 ring-white/40 brightness-110"
                                          : "translate-y-0 border-transparent bg-slate-900/60 text-slate-400 shadow-lg hover:bg-slate-900/80 text-opacity-80",
                                )}
                                style={{
                                    "border-top": `4px solid ${p().color}`, // Clean top border identity
                                }}
                            >
                                <CardContent class="flex flex-col items-center p-3 text-center">
                                    <div class={cn("font-bold text-sm truncate w-full", isMe() ? "text-slate-100" : "text-slate-400")}>
                                        {p().name} {isMe() && "(You)"}
                                    </div>
                                    <div class="mt-1 text-lg font-black text-emerald-400 drop-shadow-sm">{p().money} €</div>
                                    <div class="mt-2 flex w-full items-center justify-center gap-3 text-[0.7rem] text-slate-400 font-medium uppercase tracking-wide">
                                        <div class="flex items-center gap-1.5">
                                            <span>Tokens:</span>
                                            <div class="flex gap-1">
                                                {/* Remaining Unselected Tokens (Filled) */}
                                                <For each={Array(Math.max(0, p().tokens.remaining - selectionCount()))}>
                                                    {() => (
                                                        <div
                                                            class="h-3 w-3 rounded-full shadow-sm ring-1 ring-white/10"
                                                            style={{ "background-color": p().color, border: `1px solid ${p().color}` }}
                                                        />
                                                    )}
                                                </For>
                                                {/* Currently Selected Tokens (Empty/Outlined) */}
                                                <For each={Array(selectionCount())}>
                                                    {() => (
                                                        <div
                                                            class="h-3 w-3 rounded-full bg-transparent shadow-sm ring-1 ring-white/10"
                                                            style={{ border: `1px solid ${p().color}` }}
                                                        />
                                                    )}
                                                </For>
                                                {/* Previously Placed Tokens (Empty/Outlined) - Persist if placed=true */}
                                                <Show when={p().tokens.placed}>
                                                    <div
                                                        class="h-3 w-3 rounded-full bg-transparent opacity-40 ring-1 ring-white/5"
                                                        style={{ border: `1px solid ${p().color}` }}
                                                    />
                                                </Show>
                                            </div>
                                        </div>
                                        <Show when={isReady()}>
                                            <span class="font-bold text-emerald-400 animate-pulse">✓ Ready</span>
                                        </Show>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    }}
                </For>
            </div>
        </Show>
    );
}

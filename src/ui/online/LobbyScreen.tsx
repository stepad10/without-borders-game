import { onlineSession } from "../../store/onlineSessionStore";
import { dispatch, gameStore } from "../../store/gameStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Copy, Check } from "lucide-solid";
import { createSignal, Show, For, JSX } from "solid-js";
import { cn } from "@/lib/utils";

export function LobbyScreen() {
    const [copied, setCopied] = createSignal(false);
    const [activeDescription, setActiveDescription] = createSignal<string | null>(null);

    // Derived list of players from the session store
    const players = () => {
        if (!onlineSession.connectedPlayers) return [];
        return Object.entries(onlineSession.connectedPlayers).map(([id, p]) => ({
            id,
            name: p.name,
            isHost: p.isHost,
        }));
    };

    const copyCode = () => {
        if (onlineSession.roomId) {
            navigator.clipboard.writeText(onlineSession.roomId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleStartGame = () => {
        // Trigger game start (deal initial state)
        // Online Service will sync this to Firebase
        dispatch({
            type: "START_GAME",
            payload: {
                players: players().map((p) => ({ id: p.id, name: p.name, isHost: p.isHost })),
            },
        });
    };

    const updateMapStyle = (style: "blank" | "codes") => {
        if (!onlineSession.isHost) return;
        dispatch({ type: "UPDATE_SETTINGS", payload: { mapStyle: style } });
    };

    const updateStackingRule = (rule: "ordered" | "none") => {
        if (!onlineSession.isHost) return;
        dispatch({ type: "UPDATE_SETTINGS", payload: { stackingRule: rule } });
    };

    const SettingRow = (props: { label: string; description: string; children: JSX.Element }) => (
        <div
            class="flex items-center justify-between rounded-md bg-white/5 p-3 transition-colors hover:bg-white/10"
            onMouseEnter={() => setActiveDescription(props.description)}
            onMouseLeave={() => setActiveDescription(null)}
        >
            <span class="font-medium text-slate-200">{props.label}</span>
            {props.children}
        </div>
    );

    return (
        <div class="flex min-h-screen w-full flex-col items-center justify-center bg-slate-950 p-6 text-slate-100">
            <Card class="w-full max-w-xl border-slate-700 bg-slate-900">
                <CardHeader>
                    <CardTitle class="flex items-center justify-between text-2xl">
                        <span>Lobby</span>
                        <div class="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1 text-sm font-mono text-indigo-400">
                            {onlineSession.roomId}
                            <button onClick={copyCode} class="hover:text-white">
                                <Show when={copied()} fallback={<Copy class="h-4 w-4" />}>
                                    <Check class="h-4 w-4 text-green-500" />
                                </Show>
                            </button>
                        </div>
                    </CardTitle>
                    <CardDescription>Waiting for players to join...</CardDescription>
                </CardHeader>
                <CardContent class="space-y-6">
                    <div class="rounded-md border border-slate-800 bg-slate-950/50 p-4">
                        <h3 class="mb-3 text-sm font-semibold text-slate-400">Players</h3>
                        <div class="space-y-2">
                            <For each={players()}>
                                {(player) => (
                                    <div class="flex items-center justify-between rounded bg-slate-900 px-3 py-2 text-sm">
                                        <div class="flex items-center gap-2">
                                            <div class="h-2 w-2 rounded-full bg-green-500" />
                                            <span>{player.name}</span>
                                            <Show when={player.isHost}>
                                                <span class="text-xs text-yellow-500">(Host)</span>
                                            </Show>
                                        </div>
                                    </div>
                                )}
                            </For>
                        </div>
                    </div>

                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <h3 class="text-xs font-bold uppercase tracking-widest text-slate-500">Settings</h3>
                            <Show when={!onlineSession.isHost}>
                                <span class="text-xs text-slate-500">Only Host can change settings</span>
                            </Show>
                        </div>
                        {/* Map Style Selector */}
                        <SettingRow label="Map Labels" description="Choose 'Blank' for a cleaner look or 'Codes' to see country abbreviations.">
                            <div class="flex gap-1 rounded-lg bg-black/20 p-1">
                                <For each={["blank", "codes"] as const}>
                                    {(style) => (
                                        <button
                                            onClick={() => updateMapStyle(style)}
                                            disabled={!onlineSession.isHost}
                                            class={cn(
                                                "rounded-md px-3 py-1.5 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed",
                                                gameStore.settings.mapStyle === style ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-white",
                                            )}
                                        >
                                            {style === "blank" ? "Blank" : "Codes"}
                                        </button>
                                    )}
                                </For>
                            </div>
                        </SettingRow>

                        {/* Stacking Rule */}
                        <SettingRow
                            label="Stacking Penalty"
                            description={
                                gameStore.settings.stackingRule === "ordered"
                                    ? "Standard Rule: The first player on a country is safe. Anyone arriving later pays -10."
                                    : "Addon Rule: No penalties for stacking. Good for casual play."
                            }
                        >
                            <div class="flex gap-1 rounded-lg bg-black/20 p-1">
                                <button
                                    onClick={() => updateStackingRule("ordered")}
                                    disabled={!onlineSession.isHost}
                                    class={cn(
                                        "rounded-md px-3 py-1.5 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed",
                                        gameStore.settings.stackingRule === "ordered" ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-white",
                                    )}
                                >
                                    Standard
                                </button>
                                <button
                                    onClick={() => updateStackingRule("none")}
                                    disabled={!onlineSession.isHost}
                                    class={cn(
                                        "rounded-md px-3 py-1.5 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed",
                                        gameStore.settings.stackingRule === "none" ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-white",
                                    )}
                                >
                                    None
                                </button>
                            </div>
                        </SettingRow>
                    </div>

                    <Show when={onlineSession.isHost} fallback={<p class="text-center text-sm text-slate-500 animate-pulse">Waiting for host to start...</p>}>
                        <Button onClick={handleStartGame} class="w-full bg-indigo-600 hover:bg-indigo-500 font-bold" size="lg">
                            Start Game
                        </Button>
                    </Show>

                    {/* Description Box */}
                    <div class="flex min-h-[3rem] items-center justify-center border-t border-slate-800 pt-4 text-center text-sm italic text-slate-400">
                        {activeDescription() || "Hover over settings to see more details."}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

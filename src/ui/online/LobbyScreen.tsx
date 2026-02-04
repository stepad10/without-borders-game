import { onlineSession } from "../../store/onlineSessionStore";
import { dispatch } from "../../store/gameStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Copy, Check } from "lucide-solid";
import { createSignal, Show, For } from "solid-js";

export function LobbyScreen() {
    const [copied, setCopied] = createSignal(false);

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

    return (
        <div class="flex min-h-screen w-full flex-col items-center justify-center bg-slate-950 p-6 text-slate-100">
            <Card class="w-full max-w-md border-slate-700 bg-slate-900">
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

                    <Show when={onlineSession.isHost} fallback={<p class="text-center text-sm text-slate-500 animate-pulse">Waiting for host to start...</p>}>
                        <Button onClick={handleStartGame} class="w-full bg-indigo-600 hover:bg-indigo-500">
                            Start Game
                        </Button>
                    </Show>
                </CardContent>
            </Card>
        </div>
    );
}

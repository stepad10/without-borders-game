import { createSignal } from "solid-js";
import { dispatch } from "../../store/gameStore";
import { OnlineGameService } from "../../services/onlineGameService";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Globe } from "lucide-solid";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function WelcomeScreen() {
    const [joinCode, setJoinCode] = createSignal("");
    const [hostName, setHostName] = createSignal("");
    const [playerName, setPlayerName] = createSignal("");
    const [isJoining, setIsJoining] = createSignal(false);
    const [isHosting, setIsHosting] = createSignal(false);

    const handlePassNPlay = () => {
        dispatch({ type: "ENTER_SETUP" });
    };

    const handleCreateRoom = async () => {
        setIsHosting(true);
        try {
            const code = await OnlineGameService.createRoom(hostName() || "Host");
            console.log("Room Created:", code);
            // Dispatch is handled inside service or we might need to manually trigger lobby
            dispatch({ type: "ENTER_LOBBY", payload: code });
        } catch (error) {
            alert("Failed to create room. check console.");
            console.error(error);
        } finally {
            setIsHosting(false);
        }
    };

    const handleJoinRoom = async () => {
        setIsJoining(true);
        const success = await OnlineGameService.joinRoom(joinCode(), playerName() || "Guest");
        if (success) {
            console.log("Joined Room!");
            dispatch({ type: "ENTER_LOBBY", payload: joinCode() });
        } else {
            alert("Invalid Code");
        }
        setIsJoining(false);
    };

    return (
        <div class="flex min-h-screen w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 p-6 text-slate-100">
            <h1 class="mb-12 text-6xl font-black tracking-tight text-white drop-shadow-2xl">Without Borders</h1>

            <div class="grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
                {/* Local Play Card */}
                <Card class="border-white/10 bg-white/5 transition-all hover:bg-white/10 hover:shadow-2xl hover:shadow-blue-500/20">
                    <CardHeader>
                        <CardTitle class="flex items-center gap-2 text-2xl text-white">
                            <Users class="h-6 w-6 text-blue-400" />
                            Pass 'n Play
                        </CardTitle>
                        <CardDescription class="text-slate-400">Play locally on this device with friends.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p class="mb-6 text-sm text-slate-400">Perfect for game nights. Share the device and plan your routes together.</p>
                        <Button onClick={handlePassNPlay} size="lg" class="w-full bg-blue-600 text-lg font-bold hover:bg-blue-500 shadow-lg shadow-blue-500/20">
                            Play Local
                        </Button>
                    </CardContent>
                </Card>

                {/* Online Play Card */}
                <Card class="border-white/10 bg-white/5 transition-all hover:bg-white/10 hover:shadow-2xl hover:shadow-indigo-500/20">
                    <CardHeader>
                        <CardTitle class="flex items-center gap-2 text-2xl text-white">
                            <Globe class="h-6 w-6 text-indigo-400" />
                            Online Play
                        </CardTitle>
                        <CardDescription class="text-slate-400">Challenge players from around the world.</CardDescription>
                    </CardHeader>
                    <CardContent class="space-y-4">
                        <p class="mb-2 text-sm text-slate-400">Create a room or join a friend's game using a code.</p>

                        <Dialog>
                            <DialogTrigger
                                as={Button}
                                size="lg"
                                variant="outline"
                                class="w-full border-indigo-500/50 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                            >
                                Host Game
                            </DialogTrigger>
                            <DialogContent class="bg-slate-900 text-white border-slate-700">
                                <DialogHeader>
                                    <DialogTitle>Create a Room</DialogTitle>
                                    <DialogDescription>Start a new game session and invite players.</DialogDescription>
                                </DialogHeader>
                                <div class="grid gap-4 py-4">
                                    <div class="space-y-2">
                                        <label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                            Your Name
                                        </label>
                                        <input
                                            value={hostName()}
                                            onInput={(e) => setHostName(e.currentTarget.value)}
                                            placeholder="Enter your name"
                                            class="flex h-10 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                                        />
                                    </div>
                                </div>
                                <Button onClick={handleCreateRoom} disabled={isHosting()} class="w-full bg-indigo-600 hover:bg-indigo-500">
                                    {isHosting() ? "Creating..." : "Create Room"}
                                </Button>
                            </DialogContent>
                        </Dialog>

                        <Dialog>
                            <DialogTrigger as={Button} size="lg" variant="ghost" class="w-full text-slate-400 hover:text-white hover:bg-white/5">
                                Join with Code
                            </DialogTrigger>
                            <DialogContent class="bg-slate-900 text-white border-slate-700">
                                <DialogHeader>
                                    <DialogTitle>Join Game</DialogTitle>
                                    <DialogDescription>Enter the 4-letter room code to join.</DialogDescription>
                                </DialogHeader>
                                <div class="grid gap-4 py-4">
                                    <div class="space-y-2">
                                        <label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                            Room Code
                                        </label>
                                        <input
                                            value={joinCode()}
                                            onInput={(e) => setJoinCode(e.currentTarget.value.toUpperCase())}
                                            placeholder="ABCD"
                                            maxLength={4}
                                            class="flex h-10 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-center text-2xl font-mono uppercase tracking-widest placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                                        />
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                            Your Name
                                        </label>
                                        <input
                                            value={playerName()}
                                            onInput={(e) => setPlayerName(e.currentTarget.value)}
                                            placeholder="Guest"
                                            class="flex h-10 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                                        />
                                    </div>
                                </div>
                                <Button onClick={handleJoinRoom} disabled={isJoining()} class="w-full bg-slate-700 hover:bg-slate-600">
                                    {isJoining() ? "Joining..." : "Join Game"}
                                </Button>
                            </DialogContent>
                        </Dialog>
                    </CardContent>
                </Card>
            </div>

            <p class="mt-16 text-sm text-slate-600">v1.0.0 Alpha</p>
        </div>
    );
}

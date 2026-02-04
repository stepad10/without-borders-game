import GeoMap from "./ui/map/GeoMap";

import { GameSidebar } from "./ui/game/GameSidebar";
import { gameStore } from "./store/gameStore";
import { GameEndView } from "./ui/game/GameEndView";
import { MainMenu } from "./ui/menu/MainMenu";
import { WelcomeScreen } from "./ui/menu/WelcomeScreen";
import { LobbyScreen } from "./ui/online/LobbyScreen";
import { Show } from "solid-js";

function App() {
    const showGameUI = () => gameStore.phase !== "MENU" && gameStore.phase !== "SETUP" && gameStore.phase !== "LOBBY";

    return (
        <div class="relative min-h-screen w-full overflow-hidden bg-background text-foreground">
            <Show when={gameStore.phase === "MENU"}>
                <WelcomeScreen />
            </Show>
            <Show when={gameStore.phase === "SETUP"}>
                <MainMenu />
            </Show>
            <Show when={gameStore.phase === "LOBBY"}>
                <LobbyScreen />
            </Show>

            {/* Game Phase */}
            <Show when={showGameUI()}>
                <GameSidebar />

                {/* Main Content Area - Shifted by Sidebar Width */}
                <main class="relative h-screen w-full pl-[300px]">
                    <GeoMap />

                    <Show when={gameStore.phase === "GAME_END"}>
                        <GameEndView />
                    </Show>
                </main>
            </Show>
        </div>
    );
}

export default App;

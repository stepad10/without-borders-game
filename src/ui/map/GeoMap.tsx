import { createSignal, Show, For } from "solid-js";
import { JourneyCost } from "../../game-core/pathfinding";
import { ComposableMap, Geographies, ZoomableGroup, createCoordinates } from "solidjs-simple-maps";
import { Feature } from "geojson";
import europeTopo from "../../assets/europe.json";
import { gameStore } from "../../store/gameStore";
import { MapRegion } from "./MapRegion";
import { MapTokens } from "./MapTokens";
import { SeaRoutes } from "./SeaRoutes";
import { PlayerPaths } from "./PlayerPaths";
import { CardOffer } from "../game/CardOffer";
import { PlayerPanel } from "../game/PlayerPanel";

const geoUrl = europeTopo;

function GeoMap() {
    // Hover state for cost preview
    const [hoveredCost, setHoveredCost] = createSignal<JourneyCost | null>(null);

    return (
        <div class="relative h-full w-full overflow-hidden">
            {/* UI Overlay Layer - Pass events through where needed */}
            <div class="pointer-events-none absolute inset-0 z-40">
                {/* Re-enable pointer events for interactive UI elements */}
                <div class="pointer-events-auto h-full w-full">
                    <CardOffer />
                    <PlayerPanel />
                </div>
            </div>

            <Show
                when={gameStore.phase !== "TRAVEL_PLANNING"}
                fallback={
                    <div class="flex h-full w-full flex-col items-center justify-center bg-slate-950/80 p-6 text-center backdrop-blur-sm">
                        <div class="mb-4 rounded-full bg-slate-800/50 p-4">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke-width="1.5"
                                stroke="currentColor"
                                class="h-10 w-10 text-slate-400"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                                />
                            </svg>
                        </div>
                        <div class="mb-2 text-2xl font-bold text-slate-200">Map Hidden</div>
                        <div class="max-w-md text-sm leading-relaxed text-slate-400">
                            Consult the "Offer" cards on the right.
                            <br />
                            Rely on your knowledge of Europe's geography!
                        </div>
                    </div>
                }
            >
                <div class="map-container relative h-full w-full">
                    {/* Hover Tooltip */}
                    <Show when={hoveredCost() && gameStore.settings.showTravelCosts}>
                        <div class="map-tooltip">
                            <div class="map-tooltip-title">Cost: {hoveredCost()?.total} €</div>
                            <div class="map-tooltip-subtitle">
                                {(hoveredCost()?.breakdown.borders || 0) / 10} Borders |{" "}
                                {(hoveredCost()?.breakdown.neighbors || 0) > 0 ? "Neighbor Penalty" : "No Neighbors"}
                            </div>
                        </div>
                    </Show>

                    <ComposableMap
                        projection="geoMercator"
                        projectionConfig={{ scale: 700, center: createCoordinates(15, 50) }}
                        style={{ width: "100%", height: "100%" }}
                    >
                        <ZoomableGroup center={createCoordinates(15, 50)} zoom={1} minZoom={0.5} maxZoom={4}>
                            <Geographies geography={geoUrl}>
                                {({ geographies }) => (
                                    <>
                                        {/* Sea Routes Layer (Underneath Countries) */}
                                        <SeaRoutes geographies={geographies} />

                                        <For each={geographies}>{(geo) => <MapRegion geo={geo} onHoverCost={setHoveredCost} />}</For>

                                        {/* Player Paths */}
                                        <PlayerPaths geographies={geographies} />

                                        {/* Labels & Tokens Overlay */}
                                        <For each={geographies}>{(geo: Feature) => <MapTokens geo={geo} />}</For>
                                    </>
                                )}
                            </Geographies>
                        </ZoomableGroup>
                    </ComposableMap>
                </div>
            </Show>
        </div>
    );
}

export default GeoMap;

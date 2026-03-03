import { Geography } from "solidjs-simple-maps";
import { Feature } from "geojson";
import { gameStore, dispatch } from "../../store/gameStore";
import { onlineSession } from "../../store/onlineSessionStore";

import { createMemo, createSignal } from "solid-js";

interface MapRegionProps {
    geo: Feature;
}

export function MapRegion(props: MapRegionProps) {
    const geoId = () => (props.geo.id || "") as string;

    const isStart = createMemo(() => gameStore.startingCountry === geoId());
    const isDest = createMemo(() => gameStore.destinationCountry === geoId());
    const isOffer = createMemo(() => gameStore.offer.includes(geoId()));
    const tokensHere = createMemo(() => gameStore.placements.filter((p) => p.countryId === geoId()));

    const [isHovered, setIsHovered] = createSignal(false);

    const handleClick = () => {
        if (gameStore.phase !== "TRAVEL_PLANNING") return;

        // Use accessor value
        if (isOffer()) {
            const myPlayerId = onlineSession.playerId;
            if (!myPlayerId || !gameStore.players[myPlayerId]) return;

            dispatch({
                type: "PLACE_TOKEN",
                payload: { playerId: myPlayerId, countryId: geoId() },
            });
        }
    };

    const handleMouseEnter = () => {
        setIsHovered(true);
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
    };

    // Style logic using createMemo for reactivity based on derived signals
    const currentStyle = createMemo(() => {
        let fill = "#d6d6d6";
        let stroke = "#7d7d7d";
        let strokeWidth = 0.5;

        // Base State
        if (isStart()) {
            fill = "#22c55e"; // Green-500
            stroke = "#166534"; // Green-800
            strokeWidth = 2;
        } else if (isDest()) {
            fill = "#ef4444"; // Red-500
            stroke = "#991b1b"; // Red-800
            strokeWidth = 2;
        } else if (isOffer()) {
            fill = "#fef08a"; // Yellow-200
            stroke = "#eab308"; // Yellow-500
            strokeWidth = 1.5;
        }

        // Hover State overrides
        if (isHovered()) {
            if (isOffer()) {
                fill = "#fcd34d"; // Yellow-300
                stroke = "#333333";
                strokeWidth = 1;
            } else {
                fill = "#a8a8a8"; // Darker Gray
            }
        }

        // Increase stroke width if occupied (applied on top of hover if needed, or stick to base logic)
        if (tokensHere().length > 0) {
            strokeWidth += 0.5;
        }

        return { fill, stroke, strokeWidth };
    });

    return (
        <Geography
            geography={props.geo}
            onClick={handleClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            fill={currentStyle().fill}
            stroke={currentStyle().stroke}
            stroke-width={currentStyle().strokeWidth}
            class="outline-none transition-all duration-200"
        />
    );
}

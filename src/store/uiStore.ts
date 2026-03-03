import { createSignal } from "solid-js";

export const [hoveredPlayerId, setHoveredPlayerId] = createSignal<string | null>(null);

// =============================================================================
// Extensible Map Catalog
// Loads map definitions from ./assets/catalog.json so any newly added map
// automatically appears in the Main Menu without editing UI code.
// =============================================================================
import { CONTROL_POINTS, SECTORS, LANDMARKS } from './trackData.js';

export const DEFAULT_MAPS = [
  {
    id: 'apexia_endurance',
    name: 'Apexia Endurance',
    tag: '30 km • Pantai, Hutan & Gunung',
    defaultTime: 'sunset',
    defaultWeather: 'clear',
    sprintLabel: 'Sprint 6 km',
    controlPoints: CONTROL_POINTS,
    sectors: SECTORS,
    landmarks: LANDMARKS,
  },
];

export let MAPS = [...DEFAULT_MAPS];

export function getMapMeta(id) {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}

export async function loadMapCatalog() {
  try {
    const res = await fetch(`./assets/catalog.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return MAPS;
    const data = await res.json();
    if (Array.isArray(data.maps) && data.maps.length > 0) {
      MAPS = data.maps.map((m) => ({
        ...DEFAULT_MAPS[0],
        ...m,
        controlPoints: Array.isArray(m.controlPoints) && m.controlPoints.length >= 6 ? m.controlPoints : CONTROL_POINTS,
        sectors: Array.isArray(m.sectors) && m.sectors.length >= 1 ? m.sectors : SECTORS,
        landmarks: Array.isArray(m.landmarks) && m.landmarks.length >= 1 ? m.landmarks : LANDMARKS,
      }));
    }
  } catch {
    MAPS = [...DEFAULT_MAPS];
  }
  return MAPS;
}

// Country centroid coordinates [lat, lon] for the deployment globe.
// Geography constants only; deployment data always comes from the store.
//
// Every place the store names has to be in here. buildMarkers drops a place it
// cannot locate, and says nothing: with 33 of them listed, the globe plotted 32
// places under a label reading "58 countries", leaving 67 deployments across 26
// countries off the map. `npm run check-geo` now fails when the store names a
// place this table does not.
import type { Entry } from "@/lib/types";

export const COUNTRY_COORDS: Record<string, [number, number]> = {
  Antarctica: [-76.0, 15.0],
  Argentina: [-34.6, -64.0],
  Australia: [-25.3, 133.8],
  Austria: [47.6, 14.1],
  Bahrain: [26.0, 50.55],
  Bangladesh: [23.8, 90.3],
  Belgium: [50.6, 4.6],
  Brazil: [-10.8, -52.9],
  Canada: [56.1, -106.3],
  Chile: [-35.7, -71.2],
  China: [35.0, 103.0],
  Colombia: [4.1, -73.0],
  Denmark: [56.0, 9.5],
  Egypt: [26.8, 30.8],
  Estonia: [58.7, 25.0],
  Ethiopia: [9.1, 40.5],
  Finland: [64.0, 26.0],
  France: [46.6, 2.4],
  Germany: [51.1, 10.4],
  "Hong Kong": [22.35, 114.15],
  India: [22.0, 79.0],
  Indonesia: [-2.5, 118.0],
  Iraq: [33.2, 43.7],
  Ireland: [53.2, -8.0],
  Israel: [31.4, 35.0],
  Italy: [42.8, 12.8],
  Japan: [36.2, 138.3],
  Kenya: [0.2, 37.9],
  Kuwait: [29.3, 47.6],
  Malaysia: [4.2, 102.0],
  Mexico: [23.9, -102.5],
  Morocco: [31.8, -7.1],
  Netherlands: [52.2, 5.3],
  "New Zealand": [-41.8, 172.8],
  Nigeria: [9.1, 8.7],
  Norway: [61.0, 9.0],
  Pakistan: [30.0, 69.3],
  Peru: [-9.2, -75.0],
  Philippines: [12.9, 121.8],
  Poland: [52.1, 19.4],
  Portugal: [39.5, -8.0],
  Qatar: [25.3, 51.2],
  "Saudi Arabia": [24.0, 45.0],
  Singapore: [1.35, 103.82],
  "South Africa": [-29.0, 25.0],
  "South Korea": [36.4, 127.8],
  Spain: [40.2, -3.6],
  "Sri Lanka": [7.6, 80.7],
  Sweden: [62.0, 15.0],
  Switzerland: [46.8, 8.2],
  Taiwan: [23.7, 121.0],
  Thailand: [15.1, 101.0],
  Togo: [8.6, 0.9],
  Turkey: [39.0, 35.2],
  Ukraine: [48.4, 31.2],
  "United Arab Emirates": [24.0, 54.0],
  "United Kingdom": [54.0, -2.5],
  "United States": [39.8, -98.6],
  Vietnam: [16.0, 106.3],
};

export type GlobeMarker = {
  /** Country name, or "Antarctica" for entries deployed there. */
  place: string;
  /** Filter to apply when clicked: country for real countries, region for Antarctica. */
  filterKey: "country" | "region";
  named: number;
  unnamed: number;
  lat: number;
  lon: number;
};

// One marker per place, with named/unnamed counts. Entries whose region is
// Antarctica are pinned to the continent (the deployment location) instead of
// the operating organization's home country.
export function buildMarkers(entries: Entry[]): GlobeMarker[] {
  const acc = new Map<string, { named: number; unnamed: number }>();
  for (const e of entries) {
    const place = e.region === "Antarctica" ? "Antarctica" : e.company_country;
    if (!place || !COUNTRY_COORDS[place]) continue;
    const slot = acc.get(place) ?? { named: 0, unnamed: 0 };
    if (e.solution_named === false) slot.unnamed += 1;
    else slot.named += 1;
    acc.set(place, slot);
  }
  return [...acc.entries()]
    .map(([place, c]) => {
      const [lat, lon] = COUNTRY_COORDS[place];
      return {
        place,
        filterKey: (place === "Antarctica" ? "region" : "country") as "country" | "region",
        named: c.named,
        unnamed: c.unnamed,
        lat,
        lon,
      };
    })
    .sort((a, b) => b.named + b.unnamed - (a.named + a.unnamed) || a.place.localeCompare(b.place));
}

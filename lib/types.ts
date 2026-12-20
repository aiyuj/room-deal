export type Room = { name: string; rating: number | null; reviews: number; priceKRW: number; freeCancel: boolean; image: string | null; url: string };
export type Preset = { id: string; label: string; checkIn: string; checkOut: string };
export type City = { id: string; name: string };
export type RoomsData = { collectedAt: string; presets: Preset[]; cities: City[]; rooms: Record<string, { picked: Room[]; scanned: number }> };

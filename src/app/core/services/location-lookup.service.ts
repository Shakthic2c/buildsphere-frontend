import { Injectable } from '@angular/core';

export interface PlaceSuggestion {
  placeId: string;
  displayName: string;
  shortName: string;
  latitude: number;
  longitude: number;
}

@Injectable({
  providedIn: 'root',
})
export class LocationLookupService {
  private readonly nominatimBase = 'https://nominatim.openstreetmap.org';

  async searchPlaces(query: string, limit = 5): Promise<PlaceSuggestion[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return [];
    }

    const url = `${this.nominatimBase}/search?format=jsonv2&addressdetails=1&limit=${limit}&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error('Failed to search locations');
    }

    const items = (await response.json()) as Array<{
      place_id: number | string;
      display_name: string;
      name?: string;
      lat: string;
      lon: string;
    }>;

    return items
      .map((item) => ({
        placeId: String(item.place_id),
        displayName: item.display_name,
        shortName: item.name || item.display_name.split(',')[0]?.trim() || item.display_name,
        latitude: Number(Number(item.lat).toFixed(8)),
        longitude: Number(Number(item.lon).toFixed(8)),
      }))
      .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
  }

  async reverseGeocode(lat: number, lng: number): Promise<PlaceSuggestion | null> {
    const url = `${this.nominatimBase}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return null;
    }

    const item = (await response.json()) as {
      place_id?: number | string;
      display_name?: string;
      name?: string;
    };

    if (!item?.display_name) {
      return null;
    }

    return {
      placeId: item.place_id ? String(item.place_id) : '',
      displayName: item.display_name,
      shortName: item.name || item.display_name.split(',')[0]?.trim() || item.display_name,
      latitude: Number(lat.toFixed(8)),
      longitude: Number(lng.toFixed(8)),
    };
  }
}

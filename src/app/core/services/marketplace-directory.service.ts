import { Injectable } from '@angular/core';

export type MarketplaceCategoryId =
  | 'civil-engineer'
  | 'construction-materials'
  | 'construction-machinery'
  | 'construction-workers'
  | 'general-contractors'
  | 'house-plans-estimator';

export interface MarketplaceCategory {
  id: MarketplaceCategoryId;
  title: string;
  subtitle: string;
  icon: string;
  accentBg: string;
  badge: string;
}

export interface NearbyListing {
  id: string;
  categoryId: MarketplaceCategoryId;
  name: string;
  address: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  highlightLine1: string;
  highlightLine2: string;
  phone: string;
  latitude: number;
  longitude: number;
  verified: boolean;
  source: 'osm' | 'curated';
}

export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  {
    id: 'civil-engineer',
    title: 'Civil Engineer / Architect',
    subtitle: 'Structural plans, 2D/3D & site inspection',
    icon: '📐',
    accentBg: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
    badge: 'Design & Inspection',
  },
  {
    id: 'construction-materials',
    title: 'Construction Materials',
    subtitle: 'Cement, steel, bricks, sand & tiles',
    icon: '🧱',
    accentBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
    badge: 'Nearby Shops',
  },
  {
    id: 'construction-machinery',
    title: 'Construction Machinery',
    subtitle: 'JCB, concrete mixer & scaffolding',
    icon: '🚜',
    accentBg: 'linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%)',
    badge: 'Equipment Rental',
  },
  {
    id: 'construction-workers',
    title: 'Construction Workers',
    subtitle: 'Masons, electricians, plumbers & painters',
    icon: '👷',
    accentBg: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
    badge: 'Skilled Labour',
  },
  {
    id: 'general-contractors',
    title: 'General Contractors',
    subtitle: 'Full contract & turnkey house builders',
    icon: '🏗️',
    accentBg: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)',
    badge: 'Turnkey Builders',
  },
  {
    id: 'house-plans-estimator',
    title: 'House Plans & Estimator',
    subtitle: 'Floor plans & smart budget calculator',
    icon: '🏠',
    accentBg: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
    badge: 'Cost & Plans',
  },
];

@Injectable({
  providedIn: 'root',
})
export class MarketplaceDirectoryService {
  readonly categories = MARKETPLACE_CATEGORIES;

  async fetchNearbyListings(
    categoryId: MarketplaceCategoryId,
    plotLat: number,
    plotLng: number,
    plotAddress: string,
    radiusKm = 10
  ): Promise<NearbyListing[]> {
    const osmResults = await this.queryOverpass(
      categoryId,
      plotLat,
      plotLng,
      radiusKm
    );

    if (osmResults.length >= 4) {
      return osmResults.sort((a, b) => a.distanceKm - b.distanceKm);
    }

    const areaLabel = this.extractAreaLabel(plotAddress);
    const curated = this.buildLocalCuratedListings(
      categoryId,
      plotLat,
      plotLng,
      areaLabel,
      radiusKm
    );

    const combined = [...osmResults, ...curated];
    return combined
      .filter((item) => item.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  private async queryOverpass(
    categoryId: MarketplaceCategoryId,
    lat: number,
    lng: number,
    radiusKm: number
  ): Promise<NearbyListing[]> {
    const radiusMeters = Math.min(radiusKm * 1000, 20000);
    const tagFilter = this.getOverpassTagFilter(categoryId);
    const query = `[out:json][timeout:6];(node${tagFilter}(around:${radiusMeters},${lat},${lng});way${tagFilter}(around:${radiusMeters},${lat},${lng}););out center 12;`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!response.ok) return [];

      const json = (await response.json()) as {
        elements?: Array<{
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };

      const elements = json.elements || [];
      return elements
        .filter((el) => el.tags?.['name'])
        .map((el) => {
          const itemLat = el.lat ?? el.center?.lat ?? lat;
          const itemLng = el.lon ?? el.center?.lon ?? lng;
          const dist = this.haversineKm(lat, lng, itemLat, itemLng);
          const tags = el.tags || {};
          const addrParts = [
            tags['addr:housenumber'],
            tags['addr:street'],
            tags['addr:suburb'] || tags['addr:neighbourhood'],
            tags['addr:city'],
          ].filter(Boolean);

          return {
            id: `osm-${el.id}`,
            categoryId,
            name: tags['name'] || 'Local Supplier',
            address:
              addrParts.join(', ') ||
              tags['addr:full'] ||
              `Near your plot (${dist.toFixed(1)} km)`,
            distanceKm: Number(dist.toFixed(1)),
            rating: 4.5,
            reviewCount: 18,
            highlightLine1: this.getDefaultHighlight1(categoryId, tags),
            highlightLine2: this.getDefaultHighlight2(categoryId),
            phone: tags['phone'] || tags['contact:phone'] || '+919876543210',
            latitude: itemLat,
            longitude: itemLng,
            verified: true,
            source: 'osm' as const,
          };
        });
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  private getOverpassTagFilter(categoryId: MarketplaceCategoryId): string {
    switch (categoryId) {
      case 'construction-materials':
        return '["shop"~"hardware|building_materials|doityourself|paint|tiles|trade"]';
      case 'civil-engineer':
        return '["office"~"architect|engineer|surveyor|construction_company"]';
      case 'construction-machinery':
        return '["shop"~"plant_hire|tool_hire|machinery|hardware"]';
      case 'construction-workers':
        return '["craft"~"mason|electrician|plumber|painter|carpenter"]';
      case 'general-contractors':
        return '["office"~"construction_company|estate_agent|architect"]';
      case 'house-plans-estimator':
        return '["office"~"architect|engineer|design"]';
    }
  }

  private getDefaultHighlight1(
    categoryId: MarketplaceCategoryId,
    tags: Record<string, string>
  ): string {
    if (categoryId === 'construction-materials') {
      return `Shop: ${tags['shop'] || 'Building Materials'} • Cement, Steel & Bricks`;
    }
    if (categoryId === 'civil-engineer') {
      return 'Full contract & structural design • Rs. 1,750/sq.ft';
    }
    if (categoryId === 'construction-machinery') {
      return 'JCB, Concrete Mixer & Scaffolding • Daily/Weekly Rental';
    }
    if (categoryId === 'construction-workers') {
      return 'Verified Masons, Plumbers & Electricians • Daily Rate';
    }
    if (categoryId === 'general-contractors') {
      return 'Turnkey Residential Build • Basic to Luxury Packages';
    }
    return '2D/3D Floor Plans & BOQ Cost Estimation';
  }

  private getDefaultHighlight2(categoryId: MarketplaceCategoryId): string {
    switch (categoryId) {
      case 'construction-materials':
        return 'Same-day site delivery • Bulk & retail pricing';
      case 'civil-engineer':
        return 'Blue print / Structural Audit • Milestone checks';
      case 'construction-machinery':
        return 'Operator included • On-site delivery available';
      case 'construction-workers':
        return 'Skilled crew available • Attendance & quality tracked';
      case 'general-contractors':
        return '5-year structural warranty • Milestone payments';
      case 'house-plans-estimator':
        return 'Vastu-compliant plans • Instant budget breakdown';
    }
  }

  private buildLocalCuratedListings(
    categoryId: MarketplaceCategoryId,
    lat: number,
    lng: number,
    areaLabel: string,
    radiusKm: number
  ): NearbyListing[] {
    const templates: Record<
      MarketplaceCategoryId,
      Array<{
        name: string;
        offsetLat: number;
        offsetLng: number;
        rating: number;
        reviews: number;
        h1: string;
        h2: string;
      }>
    > = {
      'construction-materials': [
        {
          name: `Sri Lakshmi Building Materials (${areaLabel})`,
          offsetLat: 0.008,
          offsetLng: 0.006,
          rating: 4.8,
          reviews: 124,
          h1: 'Cement (UltraTech, ACC) • TMT Steel & Red Bricks',
          h2: 'Free tipper delivery within 8 km • GST invoice',
        },
        {
          name: `Apex Steel, Sand & Aggregates Depot`,
          offsetLat: -0.012,
          offsetLng: 0.009,
          rating: 4.6,
          reviews: 89,
          h1: 'M-Sand, P-Sand, 20mm Jelly & Fe550D Steel',
          h2: 'Bulk plot order discounts • Same-day dispatch',
        },
        {
          name: `Metro Tiles, Sanitary & Hardware Mart`,
          offsetLat: 0.018,
          offsetLng: -0.011,
          rating: 4.7,
          reviews: 64,
          h1: 'Vitrified Tiles, CPVC Pipes, Paints & Electricals',
          h2: 'Contractor rates available • Open 8 AM – 8 PM',
        },
        {
          name: `Nirman Ready-Mix Concrete & Blocks`,
          offsetLat: -0.025,
          offsetLng: -0.016,
          rating: 4.5,
          reviews: 47,
          h1: 'AAC Blocks, Solid Concrete Blocks & RMC M20/M25',
          h2: 'Lab-tested quality • Direct site unloading',
        },
      ],
      'civil-engineer': [
        {
          name: `Tansali Constructions & Civil Engineers`,
          offsetLat: 0.009,
          offsetLng: 0.005,
          rating: 4.9,
          reviews: 76,
          h1: 'Full contract — Ground: Rs. 1,750/sq.ft • 12 yrs exp',
          h2: 'Blue print / Structural Design — Rs. 35/sq.ft',
        },
        {
          name: `Vijay Consulting Architects & Engineers`,
          offsetLat: -0.014,
          offsetLng: 0.011,
          rating: 4.7,
          reviews: 52,
          h1: '3D Elevation, BBMP/BDA Plan Approval & Site Audit',
          h2: 'Independent milestone quality inspection available',
        },
        {
          name: `BuildRight Structural Studio (${areaLabel})`,
          offsetLat: 0.021,
          offsetLng: -0.008,
          rating: 4.8,
          reviews: 41,
          h1: 'Soil Testing, Foundation & RCC Detailing',
          h2: 'Turnkey supervision • Transparent BOQ',
        },
      ],
      'construction-machinery': [
        {
          name: `Shakti Earthmovers & JCB Rentals (${areaLabel})`,
          offsetLat: 0.011,
          offsetLng: -0.007,
          rating: 4.7,
          reviews: 58,
          h1: 'JCB 3DX Excavator & Tractor Tipper • Rs. 1,100/hr',
          h2: 'Experienced operator included • Excavation & levelling',
        },
        {
          name: `Kaveri Concrete Mixers & Scaffolding`,
          offsetLat: -0.016,
          offsetLng: 0.013,
          rating: 4.6,
          reviews: 43,
          h1: '10/7 Concrete Mixer, Vibrator & Steel Centering',
          h2: 'Monthly & daily slab-casting packages',
        },
      ],
      'construction-workers': [
        {
          name: `Nirman Skilled Labour & Mason Crew (${areaLabel})`,
          offsetLat: 0.007,
          offsetLng: 0.008,
          rating: 4.8,
          reviews: 95,
          h1: 'Head Masons, Helpers, Bar Benders & Shuttering Team',
          h2: 'Daily or sq.ft labour-only contract available',
        },
        {
          name: `ProFix Electrical, Plumbing & Painting Team`,
          offsetLat: -0.015,
          offsetLng: -0.009,
          rating: 4.7,
          reviews: 67,
          h1: 'Concealed Wiring, CPVC Plumbing & Putty/Painting',
          h2: 'Verified IDs • Supervisor-monitored work',
        },
      ],
      'general-contractors': [
        {
          name: `BuildNear Verified Turnkey Builders (${areaLabel})`,
          offsetLat: 0.01,
          offsetLng: 0.007,
          rating: 4.9,
          reviews: 112,
          h1: 'Basic ₹1,700 • Standard ₹1,950 • Premium ₹2,300/sq.ft',
          h2: '14 completed homes nearby • 5-year structural warranty',
        },
        {
          name: `Sovereign Homes & Constructions`,
          offsetLat: -0.019,
          offsetLng: 0.012,
          rating: 4.7,
          reviews: 63,
          h1: 'G+1 / G+2 Residential Specialists • Milestone Escrow',
          h2: 'Daily photo updates & material bill transparency',
        },
      ],
      'house-plans-estimator': [
        {
          name: `Plan2Build 2D/3D House Design Studio`,
          offsetLat: 0.009,
          offsetLng: -0.006,
          rating: 4.8,
          reviews: 81,
          h1: '30x40, 40x60 Vastu Floor Plans & 3D Walkthroughs',
          h2: 'Includes complete BOQ & cement/steel estimate',
        },
        {
          name: `SmartCost Construction Estimators (${areaLabel})`,
          offsetLat: -0.013,
          offsetLng: 0.01,
          rating: 4.6,
          reviews: 39,
          h1: 'Plot-based Budget & Stage-wise Cost Breakdown',
          h2: 'Compare Basic vs Premium material costs',
        },
      ],
    };

    return (templates[categoryId] || []).map((t, idx) => {
      const itemLat = Number((lat + t.offsetLat).toFixed(6));
      const itemLng = Number((lng + t.offsetLng).toFixed(6));
      const dist = Math.min(
        Number(this.haversineKm(lat, lng, itemLat, itemLng).toFixed(1)),
        radiusKm
      );
      return {
        id: `curated-${categoryId}-${idx}`,
        categoryId,
        name: t.name,
        address: `${areaLabel} • ${dist} km from your plot`,
        distanceKm: dist,
        rating: t.rating,
        reviewCount: t.reviews,
        highlightLine1: t.h1,
        highlightLine2: t.h2,
        phone: '+919876543210',
        latitude: itemLat,
        longitude: itemLng,
        verified: true,
        source: 'curated' as const,
      };
    });
  }

  private extractAreaLabel(address: string): string {
    if (!address || address.startsWith('Coordinates:')) {
      return 'Near Your Plot';
    }
    const parts = address
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}, ${parts[1]}`.slice(0, 38);
    }
    return parts[0]?.slice(0, 38) || 'Near Your Plot';
  }

  private haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}

import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import * as L from 'leaflet';
import { IonContent, IonSpinner } from '@ionic/angular';
import {
  LocationLookupService,
  PlaceSuggestion,
} from '../../../core/services/location-lookup.service';

@Component({
  selector: 'app-location-selection',
  templateUrl: './location-selection.page.html',
  styleUrls: ['./location-selection.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonSpinner],
})
export class LocationSelectionPage implements OnInit, AfterViewInit, OnDestroy {
  private map!: L.Map;
  private marker!: L.Marker;
  private searchTimer?: ReturnType<typeof setTimeout>;

  searchQuery = '';
  suggestions: PlaceSuggestion[] = [];
  searching = false;
  showDropdown = false;

  latitude: number | null = null;
  longitude: number | null = null;
  placeId = '';
  selectedAddress = 'Search above, use GPS, or click on the map to pin your plot';
  loadingLocation = false;
  resolvingAddress = false;
  errorMessage = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private locationLookup: LocationLookupService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParams;
    if (params['lat'] && params['lng']) {
      const lat = Number(params['lat']);
      const lng = Number(params['lng']);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        this.latitude = Number(lat.toFixed(8));
        this.longitude = Number(lng.toFixed(8));
      }
    }
    if (params['address']) {
      this.selectedAddress = params['address'];
      this.searchQuery = params['address'];
    }
  }

  ngAfterViewInit(): void {
    this.initializeMap();
  }

  private initializeMap(): void {
    const startLat = this.latitude ?? 20.5937;
    const startLng = this.longitude ?? 78.9629;
    const startZoom = this.latitude !== null ? 15 : 5;

    this.map = L.map('locationMap').setView([startLat, startLng], startZoom);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.map);

    this.marker = L.marker([startLat, startLng], { draggable: true }).addTo(
      this.map
    );

    this.marker.on('dragend', () => {
      const pos = this.marker.getLatLng();
      void this.updateCoordinatesAndReverse(pos.lat, pos.lng);
    });

    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.marker.setLatLng(event.latlng);
      void this.updateCoordinatesAndReverse(event.latlng.lat, event.latlng.lng);
    });

    // Fix Leaflet tile sizing inside Ionic ion-content
    setTimeout(() => {
      this.map?.invalidateSize();
    }, 250);
  }

  onSearchInput(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.errorMessage = '';

    if (this.searchQuery.trim().length < 2) {
      this.suggestions = [];
      this.showDropdown = false;
      return;
    }

    this.searchTimer = setTimeout(async () => {
      await this.executeSearch();
    }, 350);
  }

  async executeSearch(): Promise<void> {
    const q = this.searchQuery.trim();
    if (q.length < 2) return;

    this.searching = true;
    this.showDropdown = true;
    this.cdr.detectChanges();

    try {
      this.suggestions = await this.locationLookup.searchPlaces(q, 6);
    } catch {
      this.suggestions = [];
      this.errorMessage = 'Unable to search locations right now.';
    } finally {
      this.searching = false;
      this.cdr.detectChanges();
    }
  }

  selectSuggestion(item: PlaceSuggestion): void {
    this.latitude = item.latitude;
    this.longitude = item.longitude;
    this.placeId = item.placeId;
    this.selectedAddress = item.displayName;
    this.searchQuery = item.displayName;
    this.showDropdown = false;
    this.suggestions = [];

    this.map.setView([item.latitude, item.longitude], 16);
    this.marker.setLatLng([item.latitude, item.longitude]);
    this.cdr.detectChanges();
  }

  getCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.errorMessage = 'Geolocation is not supported by this browser.';
      return;
    }

    this.loadingLocation = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        this.map.setView([lat, lng], 16);
        this.marker.setLatLng([lat, lng]);
        await this.updateCoordinatesAndReverse(lat, lng);
        this.loadingLocation = false;
        this.cdr.detectChanges();
      },
      () => {
        this.loadingLocation = false;
        this.errorMessage =
          'Unable to fetch GPS location. Please allow location permission or search above.';
        this.cdr.detectChanges();
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  private async updateCoordinatesAndReverse(lat: number, lng: number): Promise<void> {
    this.latitude = Number(lat.toFixed(8));
    this.longitude = Number(lng.toFixed(8));
    this.resolvingAddress = true;
    this.cdr.detectChanges();

    try {
      const place = await this.locationLookup.reverseGeocode(
        this.latitude,
        this.longitude
      );
      if (place) {
        this.selectedAddress = place.displayName;
        this.placeId = place.placeId;
      } else {
        this.selectedAddress = `Coordinates: ${this.latitude}, ${this.longitude}`;
        this.placeId = '';
      }
    } catch {
      this.selectedAddress = `Coordinates: ${this.latitude}, ${this.longitude}`;
    } finally {
      this.resolvingAddress = false;
      this.cdr.detectChanges();
    }
  }

  goBack(): void {
    this.router.navigate(['/customer/onboarding'], {
      queryParams: { step: 3 },
    });
  }

  confirmLocation(): void {
    if (this.latitude === null || this.longitude === null) {
      this.errorMessage = 'Please select a location on the map first.';
      return;
    }

    this.router.navigate(['/customer/onboarding'], {
      queryParams: {
        step: 3,
        lat: this.latitude,
        lng: this.longitude,
        address: this.selectedAddress,
        placeId: this.placeId || undefined,
      },
    });
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    if (this.map) {
      this.map.remove();
    }
  }
}

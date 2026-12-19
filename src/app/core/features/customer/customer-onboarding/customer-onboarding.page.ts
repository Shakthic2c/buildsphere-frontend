import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { IonContent, IonSpinner } from '@ionic/angular';
import { AuthService } from '../../../services/auth.service';
import { TokenService } from '../../../services/token.service';
import {
  LocationLookupService,
  PlaceSuggestion,
} from '../../../services/location-lookup.service';
import { AppTheme, ThemeOption, ThemeService } from '../../../services/theme.service';

interface OnboardingDraft {
  fullName?: string;
  phoneNumber?: string;
  currentLocation?: string;
  plotAddress?: string;
  latitude?: number | null;
  longitude?: number | null;
  placeId?: string;
}

@Component({
  selector: 'app-customer-onboarding',
  templateUrl: './customer-onboarding.page.html',
  styleUrls: ['./customer-onboarding.page.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IonContent, IonSpinner],
})
export class CustomerOnboardingPage implements OnInit, OnDestroy {
  private readonly draftKey = 'buildsphere_onboarding_draft';

  onboardingForm: FormGroup;

  step = 1;
  isLoading = false;
  errorMessage = '';

  latitude: number | null = null;
  longitude: number | null = null;
  placeId = '';

  // Autocomplete & GPS state
  currentSuggestions: PlaceSuggestion[] = [];
  plotSuggestions: PlaceSuggestion[] = [];
  searchingCurrent = false;
  searchingPlot = false;
  detectingGps = false;
  showCurrentDropdown = false;
  showPlotDropdown = false;

  themes: ThemeOption[] = [];
  currentTheme: AppTheme = 'ocean-blue';

  private currentSearchTimer?: ReturnType<typeof setTimeout>;
  private plotSearchTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private tokenService: TokenService,
    private locationLookup: LocationLookupService,
    private themeService: ThemeService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    const user = this.tokenService.getUser();
    const defaultName = user
      ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
      : '';

    this.onboardingForm = this.fb.group({
      fullName: [defaultName, [Validators.required, Validators.maxLength(150)]],
      phoneNumber: [
        '',
        [Validators.required, Validators.pattern(/^\+?[0-9]{7,15}$/)],
      ],
      currentLocation: [''],
      plotAddress: ['', [Validators.required, Validators.minLength(5)]],
    });
  }

  ngOnInit(): void {
    this.themes = this.themeService.themes;
    this.currentTheme = this.themeService.getTheme();
    this.themeService.currentTheme$.subscribe((t) => (this.currentTheme = t));

    this.restoreDraft();

    this.route.queryParams.subscribe((params) => {
      if (params['step']) {
        const s = Number(params['step']);
        if (s >= 1 && s <= 3) {
          this.step = s;
        }
      }

      if (params['lat'] && params['lng']) {
        const lat = Number(params['lat']);
        const lng = Number(params['lng']);

        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= -90 &&
          lat <= 90 &&
          lng >= -180 &&
          lng <= 180
        ) {
          this.latitude = Number(lat.toFixed(8));
          this.longitude = Number(lng.toFixed(8));
          this.placeId = params['placeId'] || '';

          const addr =
            params['address'] || `Coordinates: ${this.latitude}, ${this.longitude}`;
          this.onboardingForm.patchValue({
            plotAddress: addr,
            currentLocation:
              this.onboardingForm.get('currentLocation')?.value || addr,
          });
          this.step = 3;
          this.saveDraft();
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.currentSearchTimer) clearTimeout(this.currentSearchTimer);
    if (this.plotSearchTimer) clearTimeout(this.plotSearchTimer);
  }

  setTheme(themeId: AppTheme): void {
    this.themeService.setTheme(themeId);
  }

  nextStep(): void {
    this.errorMessage = '';

    if (this.step === 1) {
      const nameControl = this.onboardingForm.get('fullName');
      nameControl?.markAsTouched();
      if (nameControl?.invalid) return;
      this.saveDraft();
      this.step = 2;
      return;
    }

    if (this.step === 2) {
      const phoneControl = this.onboardingForm.get('phoneNumber');
      const cleaned = String(phoneControl?.value || '')
        .replace(/[\s\-()]/g, '')
        .trim();
      phoneControl?.setValue(cleaned);
      phoneControl?.markAsTouched();
      if (phoneControl?.invalid) return;
      this.saveDraft();
      this.step = 3;
    }
  }

  previousStep(): void {
    this.errorMessage = '';
    if (this.step > 1) {
      this.step--;
    }
  }

  onCurrentLocationInput(): void {
    const query = String(this.onboardingForm.get('currentLocation')?.value || '');
    if (this.currentSearchTimer) clearTimeout(this.currentSearchTimer);

    if (query.trim().length < 2) {
      this.currentSuggestions = [];
      this.showCurrentDropdown = false;
      return;
    }

    this.currentSearchTimer = setTimeout(async () => {
      this.searchingCurrent = true;
      this.showCurrentDropdown = true;
      this.cdr.detectChanges();
      try {
        this.currentSuggestions = await this.locationLookup.searchPlaces(query, 5);
      } catch {
        this.currentSuggestions = [];
      } finally {
        this.searchingCurrent = false;
        this.cdr.detectChanges();
      }
    }, 350);
  }

  selectCurrentSuggestion(item: PlaceSuggestion): void {
    this.latitude = item.latitude;
    this.longitude = item.longitude;
    this.placeId = item.placeId;
    this.onboardingForm.patchValue({ currentLocation: item.displayName });
    this.showCurrentDropdown = false;
    this.currentSuggestions = [];
    this.saveDraft();
  }

  onPlotAddressInput(): void {
    const query = String(this.onboardingForm.get('plotAddress')?.value || '');
    if (this.plotSearchTimer) clearTimeout(this.plotSearchTimer);

    if (query.trim().length < 3) {
      this.plotSuggestions = [];
      this.showPlotDropdown = false;
      return;
    }

    this.plotSearchTimer = setTimeout(async () => {
      this.searchingPlot = true;
      this.showPlotDropdown = true;
      this.cdr.detectChanges();
      try {
        this.plotSuggestions = await this.locationLookup.searchPlaces(query, 5);
      } catch {
        this.plotSuggestions = [];
      } finally {
        this.searchingPlot = false;
        this.cdr.detectChanges();
      }
    }, 400);
  }

  selectPlotSuggestion(item: PlaceSuggestion): void {
    this.latitude = item.latitude;
    this.longitude = item.longitude;
    this.placeId = item.placeId;
    this.onboardingForm.patchValue({ plotAddress: item.displayName });
    this.showPlotDropdown = false;
    this.plotSuggestions = [];
    this.saveDraft();
  }

  detectCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.errorMessage = 'Geolocation is not supported by your browser.';
      return;
    }

    this.detectingGps = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(8));
        const lng = Number(pos.coords.longitude.toFixed(8));
        this.latitude = lat;
        this.longitude = lng;

        try {
          const place = await this.locationLookup.reverseGeocode(lat, lng);
          const addr = place?.displayName || `Coordinates: ${lat}, ${lng}`;
          this.placeId = place?.placeId || '';
          this.onboardingForm.patchValue({ currentLocation: addr });
          if (!this.onboardingForm.get('plotAddress')?.value) {
            this.onboardingForm.patchValue({ plotAddress: addr });
          }
          this.saveDraft();
        } catch {
          this.onboardingForm.patchValue({
            currentLocation: `Coordinates: ${lat}, ${lng}`,
          });
        } finally {
          this.detectingGps = false;
          this.cdr.detectChanges();
        }
      },
      () => {
        this.detectingGps = false;
        this.errorMessage =
          'Unable to detect GPS location. Please type your area or pick on the map.';
        this.cdr.detectChanges();
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  openLocationPicker(): void {
    this.saveDraft();
    this.router.navigate(['/location-selection'], {
      queryParams: {
        lat: this.latitude ?? undefined,
        lng: this.longitude ?? undefined,
        address: this.onboardingForm.get('plotAddress')?.value || undefined,
      },
    });
  }

  async submitOnboarding(): Promise<void> {
    this.errorMessage = '';

    const plotControl = this.onboardingForm.get('plotAddress');
    plotControl?.markAsTouched();

    if (this.onboardingForm.invalid || this.isLoading) {
      this.onboardingForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    const plotAddress = String(this.onboardingForm.value.plotAddress || '').trim();

    // If coordinates aren't set yet, geocode the plot address (or current location)
    if (this.latitude === null || this.longitude === null) {
      try {
        const results = await this.locationLookup.searchPlaces(plotAddress, 1);
        if (results.length > 0) {
          this.latitude = results[0].latitude;
          this.longitude = results[0].longitude;
          this.placeId = results[0].placeId;
        } else {
          const fallbackQuery = String(
            this.onboardingForm.value.currentLocation || ''
          ).trim();
          if (fallbackQuery) {
            const areaResults = await this.locationLookup.searchPlaces(fallbackQuery, 1);
            if (areaResults.length > 0) {
              this.latitude = areaResults[0].latitude;
              this.longitude = areaResults[0].longitude;
              this.placeId = areaResults[0].placeId;
            }
          }
        }
      } catch {
        // handled below
      }
    }

    if (this.latitude === null || this.longitude === null) {
      this.isLoading = false;
      this.errorMessage =
        'Could not locate coordinates for this address. Please select a suggestion from the dropdown or pick your site on the Map.';
      this.cdr.detectChanges();
      return;
    }

    const cleanedPhone = String(this.onboardingForm.value.phoneNumber || '')
      .replace(/[\s\-()]/g, '')
      .trim();

    const request = {
      fullName: String(this.onboardingForm.value.fullName).trim(),
      phoneNumber: cleanedPhone,
      homeLatitude: this.latitude,
      homeLongitude: this.longitude,
      homeAddress: plotAddress,
      homePlaceId: this.placeId || undefined,
    };

    this.authService
      .completeCustomerOnboarding(request)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          if (response.success && response.data?.profileCompleted) {
            sessionStorage.removeItem(this.draftKey);
            this.router.navigateByUrl('/customer/dashboard');
          } else {
            this.errorMessage =
              response.message || 'Unable to complete your profile.';
            this.cdr.detectChanges();
          }
        },
        error: (error) => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to save your profile. Please try again.';
          this.cdr.detectChanges();
        },
      });
  }

  private saveDraft(): void {
    const draft: OnboardingDraft = {
      fullName: this.onboardingForm.get('fullName')?.value || '',
      phoneNumber: this.onboardingForm.get('phoneNumber')?.value || '',
      currentLocation: this.onboardingForm.get('currentLocation')?.value || '',
      plotAddress: this.onboardingForm.get('plotAddress')?.value || '',
      latitude: this.latitude,
      longitude: this.longitude,
      placeId: this.placeId,
    };
    sessionStorage.setItem(this.draftKey, JSON.stringify(draft));
  }

  private restoreDraft(): void {
    const raw = sessionStorage.getItem(this.draftKey);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as OnboardingDraft;
      this.onboardingForm.patchValue({
        fullName: draft.fullName || this.onboardingForm.get('fullName')?.value,
        phoneNumber: draft.phoneNumber || '',
        currentLocation: draft.currentLocation || '',
        plotAddress: draft.plotAddress || '',
      });
      if (draft.latitude !== undefined && draft.latitude !== null) {
        this.latitude = draft.latitude;
      }
      if (draft.longitude !== undefined && draft.longitude !== null) {
        this.longitude = draft.longitude;
      }
      if (draft.placeId) {
        this.placeId = draft.placeId;
      }
    } catch {
      // ignore corrupted draft
    }
  }
}

import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonSpinner } from '@ionic/angular';
import { AuthService } from '../../../services/auth.service';
import { TokenService, StoredUser } from '../../../services/token.service';
import {
  AppTheme,
  LayoutMode,
  LayoutOption,
  ThemeOption,
  ThemeService,
} from '../../../services/theme.service';
import {
  ADMIN_SIDEBAR_MENU,
  CUSTOMER_SIDEBAR_MENU,
  SidebarMenuItem,
} from '../../../config/sidebar-menu.config';
import {
  MarketplaceCategory,
  MarketplaceCategoryId,
  MarketplaceDirectoryService,
  NearbyListing,
} from '../../../services/marketplace-directory.service';

interface DashboardStat {
  label: string;
  value: string;
  subtitle: string;
  trend: string;
  accent: string;
}

type MobileTab = 'home' | 'account' | 'add' | 'offers' | 'wishlist';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonSpinner],
})
export class DashboardPage implements OnInit {
  user: StoredUser | null = null;
  isAdmin = false;
  menuItems: SidebarMenuItem[] = [];

  sidebarCollapsed = false;
  mobileSidebarOpen = false;
  expandedMenus = new Set<string>(['dashboard']);
  activeMenuId = 'dashboard';
  activeSubmenuId = 'overview';

  themes: ThemeOption[] = [];
  layouts: LayoutOption[] = [];
  currentTheme: AppTheme = 'ocean-blue';
  currentLayout: LayoutMode = 'urban-grid';
  isLoggingOut = false;

  stats: DashboardStat[] = [];

  // Customer plot location (from /auth/customer/profile)
  plotAddress = 'Bengaluru, Karnataka';
  plotLat = 12.9716;
  plotLng = 77.5946;

  // Marketplace & Mobile Screenshot UI State
  categories: MarketplaceCategory[] = [];
  searchQuery = '';
  activeMobileTab: MobileTab = 'home';
  selectedCategory: MarketplaceCategory | null = null;
  selectedRadiusKm = 10;
  nearbyListings: NearbyListing[] = [];
  loadingListings = false;
  enquirySuccessMsg = '';
  wishlistIds = new Set<string>();
  savedWishlist: NearbyListing[] = [];

  // Quick Requirement (+ Add) form
  reqTitle = '';
  reqBudget = '';
  reqFloors = 'G+1';
  reqSubmitted = false;

  constructor(
    private authService: AuthService,
    private tokenService: TokenService,
    private themeService: ThemeService,
    private marketplace: MarketplaceDirectoryService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.user = this.tokenService.getUser();
    this.isAdmin = this.tokenService.hasRole('ADMIN');
    this.menuItems = this.isAdmin ? ADMIN_SIDEBAR_MENU : CUSTOMER_SIDEBAR_MENU;
    this.categories = this.marketplace.categories;

    this.themes = this.themeService.themes;
    this.layouts = this.themeService.layouts;
    this.currentTheme = this.themeService.getTheme();
    this.currentLayout = this.themeService.getLayout();
    this.themeService.currentTheme$.subscribe((t) => (this.currentTheme = t));
    this.themeService.currentLayout$.subscribe((l) => (this.currentLayout = l));

    this.restoreWishlist();
    this.loadRoleStats();
    if (!this.isAdmin) {
      this.loadCustomerPlotLocation();
    }
  }

  private loadCustomerPlotLocation(): void {
    this.authService.getCustomerProfile().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          if (res.data.homeAddress) {
            this.plotAddress = res.data.homeAddress;
          }
          if (res.data.homeLatitude != null && res.data.homeLongitude != null) {
            this.plotLat = Number(res.data.homeLatitude);
            this.plotLng = Number(res.data.homeLongitude);
          }
          this.cdr.detectChanges();
        }
      },
      error: () => {
        // Keep default fallback coordinates if profile lookup fails
      },
    });
  }

  private loadRoleStats(): void {
    if (this.isAdmin) {
      this.stats = [
        {
          label: 'Active Projects',
          value: '—',
          subtitle: 'Platform-wide construction',
          trend: 'Live API ready',
          accent: 'var(--bs-primary)',
        },
        {
          label: 'Registered Users',
          value: '—',
          subtitle: 'Customers, Contractors, Sellers',
          trend: 'Identity Service',
          accent: 'var(--bs-secondary)',
        },
        {
          label: 'Pending Verifications',
          value: '—',
          subtitle: 'Business & KYC queue',
          trend: 'Verification',
          accent: 'var(--bs-warning)',
        },
        {
          label: 'Platform Revenue',
          value: '—',
          subtitle: 'Commissions & settlements',
          trend: 'Finance Service',
          accent: 'var(--bs-success)',
        },
      ];
    } else {
      this.stats = [
        {
          label: 'Active Projects',
          value: '—',
          subtitle: 'In-progress builds',
          trend: 'Project Service',
          accent: 'var(--bs-primary)',
        },
        {
          label: 'Pending Quotations',
          value: '—',
          subtitle: 'Awaiting your review',
          trend: 'Marketplace',
          accent: 'var(--bs-warning)',
        },
        {
          label: 'My Properties',
          value: '1',
          subtitle: this.shortPlotAddress,
          trend: 'Pinned Plot',
          accent: 'var(--bs-secondary)',
        },
        {
          label: 'Total Payments',
          value: '—',
          subtitle: 'Milestone disbursements',
          trend: 'Finance Service',
          accent: 'var(--bs-success)',
        },
      ];
    }
  }

  get displayName(): string {
    if (!this.user) return 'User';
    return `${this.user.firstName} ${this.user.lastName}`.trim() || this.user.email;
  }

  get userInitials(): string {
    if (!this.user) return 'BS';
    const f = this.user.firstName?.[0] || '';
    const l = this.user.lastName?.[0] || '';
    return (f + l).toUpperCase() || this.user.email[0]?.toUpperCase() || 'U';
  }

  get shortPlotAddress(): string {
    if (!this.plotAddress) return 'Set Plot Location';
    const parts = this.plotAddress.split(',').map((p) => p.trim()).filter(Boolean);
    return parts.slice(0, 2).join(', ') || this.plotAddress;
  }

  get filteredCategories(): MarketplaceCategory[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.categories;
    return this.categories.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.badge.toLowerCase().includes(q)
    );
  }

  get activeMenuLabel(): string {
    const item = this.menuItems.find((m) => m.id === this.activeMenuId);
    return item?.label || 'Dashboard';
  }

  get activeSubmenuLabel(): string {
    const item = this.menuItems.find((m) => m.id === this.activeMenuId);
    const sub = item?.submenus?.find((s) => s.id === this.activeSubmenuId);
    return sub?.label || '';
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen = !this.mobileSidebarOpen;
  }

  selectMenu(item: SidebarMenuItem): void {
    this.selectedCategory = null;
    this.activeMenuId = item.id;
    if (item.submenus && item.submenus.length > 0) {
      if (this.expandedMenus.has(item.id)) {
        this.expandedMenus.delete(item.id);
      } else {
        this.expandedMenus.add(item.id);
      }
      this.activeSubmenuId = item.submenus[0].id;
    } else {
      this.activeSubmenuId = '';
    }
    this.mobileSidebarOpen = false;
  }

  selectSubmenu(item: SidebarMenuItem, subId: string, event: Event): void {
    event.stopPropagation();
    this.selectedCategory = null;
    this.activeMenuId = item.id;
    this.activeSubmenuId = subId;
    this.expandedMenus.add(item.id);
    this.mobileSidebarOpen = false;
  }

  openSettings(): void {
    this.selectedCategory = null;
    this.activeMenuId = 'settings';
    this.activeSubmenuId = 'theme-settings';
    this.expandedMenus.add('settings');
    this.mobileSidebarOpen = false;
  }

  selectTheme(themeId: AppTheme): void {
    this.themeService.setTheme(themeId);
  }

  selectLayout(layoutId: LayoutMode): void {
    this.themeService.setLayout(layoutId);
  }

  // Mobile Bottom Nav
  setMobileTab(tab: MobileTab): void {
    this.activeMobileTab = tab;
    this.selectedCategory = null;
    this.enquirySuccessMsg = '';
    if (tab === 'home') {
      this.activeMenuId = 'dashboard';
    }
  }

  // Open a category and fetch nearby shops/providers around plot location
  async openCategory(category: MarketplaceCategory): Promise<void> {
    this.selectedCategory = category;
    this.activeMobileTab = 'home';
    this.enquirySuccessMsg = '';
    await this.loadNearbyForSelectedCategory();
  }

  async changeRadius(radiusKm: number): Promise<void> {
    this.selectedRadiusKm = radiusKm;
    await this.loadNearbyForSelectedCategory();
  }

  private async loadNearbyForSelectedCategory(): Promise<void> {
    if (!this.selectedCategory) return;
    this.loadingListings = true;
    this.cdr.detectChanges();
    try {
      this.nearbyListings = await this.marketplace.fetchNearbyListings(
        this.selectedCategory.id as MarketplaceCategoryId,
        this.plotLat,
        this.plotLng,
        this.plotAddress,
        this.selectedRadiusKm
      );
    } finally {
      this.loadingListings = false;
      this.cdr.detectChanges();
    }
  }

  closeCategory(): void {
    this.selectedCategory = null;
    this.enquirySuccessMsg = '';
  }

  openMapDirections(item: NearbyListing): void {
    const url = `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`;
    window.open(url, '_blank', 'noopener');
  }

  callListing(item: NearbyListing): void {
    window.location.href = `tel:${item.phone}`;
  }

  whatsappListing(item: NearbyListing): void {
    const cleanPhone = item.phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(
      `Hi ${item.name}, I found you on BuildSphere for my plot near ${this.shortPlotAddress}.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank', 'noopener');
  }

  enquireListing(item: NearbyListing): void {
    this.enquirySuccessMsg = `Enquiry sent to ${item.name}! They will contact you regarding ${this.shortPlotAddress}.`;
    this.cdr.detectChanges();
  }

  toggleWishlist(item: NearbyListing): void {
    if (this.wishlistIds.has(item.id)) {
      this.wishlistIds.delete(item.id);
      this.savedWishlist = this.savedWishlist.filter((w) => w.id !== item.id);
    } else {
      this.wishlistIds.add(item.id);
      this.savedWishlist = [item, ...this.savedWishlist];
    }
    localStorage.setItem('buildsphere_wishlist', JSON.stringify(this.savedWishlist));
  }

  private restoreWishlist(): void {
    try {
      const raw = localStorage.getItem('buildsphere_wishlist');
      if (!raw) return;
      const parsed = JSON.parse(raw) as NearbyListing[];
      this.savedWishlist = parsed;
      this.wishlistIds = new Set(parsed.map((p) => p.id));
    } catch {
      // ignore
    }
  }

  submitQuickRequirement(): void {
    if (!this.reqTitle.trim()) return;
    this.reqSubmitted = true;
    setTimeout(() => {
      this.reqTitle = '';
      this.reqBudget = '';
    }, 300);
  }

  editPlotLocation(): void {
    this.router.navigate(['/location-selection'], {
      queryParams: {
        lat: this.plotLat,
        lng: this.plotLng,
        address: this.plotAddress,
      },
    });
  }

  logout(): void {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;
    this.authService.logout().subscribe({
      next: () => {
        this.isLoggingOut = false;
        this.router.navigateByUrl('/login');
      },
      error: () => {
        this.isLoggingOut = false;
        this.tokenService.clearTokens();
        this.router.navigateByUrl('/login');
      },
    });
  }
}

import { Component, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { CompanyService, InteriorDesignCompany } from '../services/company.service';
import { AuthModalComponent } from './auth-modal.component';
import { CompanyEditModalComponent } from './company-edit-modal.component';
import { AdminReviewersModalComponent } from './admin-reviewers-modal.component';
import { UserProfileModalComponent } from './user-profile-modal.component';

interface StateNode {
  name: string;
  count: number;
  expanded: boolean;
  cities: CityNode[];
}
interface CityNode {
  name: string;
  count: number;
  expanded: boolean;
  locations: LocationNode[];
}
interface LocationNode {
  name: string;
  count: number;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

@Component({
  selector: 'app-companies-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AuthModalComponent,
    CompanyEditModalComponent,
    AdminReviewersModalComponent,
    UserProfileModalComponent
  ],
  template: `
    <div class="app-container">
      <!-- TOP NAV / NAVBAR -->
      <header class="main-navbar">
        <a class="nav-logo" (click)="resetAllFilters()">
          <div class="nav-logo-icon">
            <i class="fa-solid fa-house"></i>
          </div>
          <span class="nav-logo-text">Design My Interior</span>
        </a>

        <div class="nav-actions">
          <button class="btn-search" (click)="focusSearchInput()">
            <i class="fa-solid fa-magnifying-glass"></i> Search
          </button>

          <!-- Guest State -->
          <ng-container *ngIf="!currentUser()">
            <button class="btn-login" (click)="openAuthModal()">Log In</button>
          </ng-container>

          <!-- Logged-in State -->
          <ng-container *ngIf="currentUser() as user">
            <div class="nav-user-widget">
              <div class="user-avatar-main" style="cursor: pointer;" (click)="openProfileModal()" title="View Profile">
                {{ user.name.substring(0, 1).toUpperCase() }}
              </div>
              
              <button *ngIf="user.role === 'ADMIN'" 
                      class="btn btn-secondary" 
                      style="padding: 0.35rem 0.75rem; font-size: 0.75rem; border-radius: 9999px;" 
                      (click)="openAdminReviewersModal()">
                <i class="fa-solid fa-users-gear"></i> Admins
              </button>
              
              <button *ngIf="user.role === 'REVIEWER' || user.role === 'COMPANY'" 
                      class="btn btn-secondary" 
                      style="padding: 0.35rem 0.75rem; font-size: 0.75rem; border-radius: 9999px;" 
                      (click)="openProfileModal()">
                <i class="fa-solid fa-user-pen"></i> Profile
              </button>
              
              <button class="btn btn-secondary" 
                      style="padding: 0.35rem 0.5rem; font-size: 0.75rem; border-radius: 9999px;" 
                      (click)="logout()" 
                      title="Log Out">
                <i class="fa-solid fa-right-from-bracket"></i>
              </button>
            </div>
          </ng-container>
        </div>
      </header>

      <!-- MAIN WORKSPACE -->
      <main>
        <!-- HERO SECTION -->
        <section class="hero-container">
          <div class="hero-content">
            <h1 class="hero-title">Find the right<br>Interior Designer.</h1>
            <p class="hero-subtitle">Verified professionals across India.</p>

            <div class="hero-search-wrapper">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" 
                     id="heroSearchInput"
                     [(ngModel)]="searchFilter" 
                     (input)="applyFilters()" 
                     class="hero-search-input" 
                     placeholder="Search by company or city...">
            </div>

            <!-- Location Pills selection -->
            <div class="hero-pills">
              <button class="hero-pill" 
                      [class.active]="!locationFilter.state" 
                      (click)="clearLocationFilter()">All</button>
              <button class="hero-pill" 
                      [class.active]="locationFilter.state === 'Delhi'" 
                      (click)="selectLocation('Delhi', 'New Delhi')">Delhi</button>
              <button class="hero-pill" 
                      [class.active]="locationFilter.city === 'Mumbai'" 
                      (click)="selectLocation('Maharashtra', 'Mumbai')">Mumbai</button>
              <button class="hero-pill" 
                      [class.active]="locationFilter.city === 'Pune'" 
                      (click)="selectLocation('Maharashtra', 'Pune')">Pune</button>
              <button class="hero-pill" 
                      [class.active]="locationFilter.city === 'Bangalore'" 
                      (click)="selectLocation('Karnataka', 'Bangalore')">Bangalore</button>
              <button class="hero-pill" 
                      [class.active]="locationFilter.city === 'Hyderabad'" 
                      (click)="selectLocation('Telangana', 'Hyderabad')">Hyderabad</button>
              <button class="hero-pill" 
                      [class.active]="locationFilter.city === 'Kolkata'" 
                      (click)="selectLocation('West Bengal', 'Kolkata')">Kolkata</button>
            </div>
          </div>

          <div class="hero-image-wrapper">
            <img src="/hero_interior.png" class="hero-image" alt="Design My Interior Hero Living Room">
          </div>
        </section>

        <!-- FEATURED COMPANIES SECTION -->
        <section class="featured-section">
          <div class="featured-header-row">
            <div class="featured-title-group">
              <h2 class="featured-title">Featured Interior Design Companies</h2>
              <p class="featured-subtitle">Handpicked and verified for quality and excellence.</p>
            </div>
            <a class="featured-view-all" (click)="resetAllFilters()" style="cursor: pointer;">
              View all companies &rarr;
            </a>
          </div>

          <!-- Empty state when no results -->
          <div *ngIf="filteredCompanies.length === 0" class="empty-state">
            <i class="fa-solid fa-folder-open"></i>
            <h3>No Results Found</h3>
            <p>We couldn't find any interior design companies matching your filters. Try clearing your queries or selecting another location.</p>
            <button class="btn btn-secondary" (click)="resetAllFilters()">Clear All Filters</button>
          </div>

          <!-- Companies list grid -->
          <div class="companies-grid" *ngIf="filteredCompanies.length > 0">
            <div class="company-card-new" *ngFor="let comp of filteredCompanies">
              <div class="card-image-wrapper-new" (click)="navigateToDetails(comp.id)" style="cursor: pointer;">
                <img *ngIf="comp.logo" [src]="comp.logo" class="card-image-new" alt="Interior Design project cover" onerror="this.style.display='none'">
                <div *ngIf="!comp.logo" class="card-cover-placeholder" style="width:100%; height:100%; background: var(--accent-gradient); color: white; display: flex; align-items: center; justify-content: center; font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 700;">
                  {{ comp.name.substring(0, 2).toUpperCase() }}
                </div>
              </div>

              <div class="card-body-new">
                <a class="card-title-new" (click)="navigateToDetails(comp.id)" style="cursor: pointer;">
                  {{ comp.name }}
                </a>
                
                <div class="card-location-new">
                  <i class="fa-solid fa-location-dot"></i>
                  <span>{{ comp.location }}, {{ comp.city }}</span>
                </div>

                <div class="card-rating-new">
                  <div class="stars-container">
                    <ng-container *ngFor="let type of getStarsArray(comp.averageRating || 0)">
                      <i class="fa-solid fa-star" *ngIf="type === 1"></i>
                      <i class="fa-solid fa-star-half-stroke" *ngIf="type === 0.5"></i>
                      <i class="fa-regular fa-star" *ngIf="type === 0"></i>
                    </ng-container>
                  </div>
                  <span class="rating-avg-text">{{ (comp.averageRating || 0) > 0 ? comp.averageRating : '0.0' }}</span>
                  <span class="rating-count-text">({{ comp.reviewCount }} {{ comp.reviewCount === 1 ? 'review' : 'reviews' }})</span>
                </div>

                <p class="card-desc-new">
                  {{ getCompanyTagline(comp.name) }}
                </p>

                <div class="card-footer-new">
                  <a class="card-link-new" (click)="navigateToDetails(comp.id)" style="cursor: pointer;">
                    View Profile &rarr;
                  </a>

                  <!-- Admin Only Edit Action -->
                  <div *ngIf="currentUser()?.role === 'ADMIN'" style="margin-top: 0.75rem;">
                    <button class="btn btn-secondary" 
                            (click)="openAdminEditCompany(comp); $event.stopPropagation()" 
                            style="width: 100%; justify-content: center; font-size: 0.75rem; padding: 0.45rem; border-color: rgba(217, 119, 6, 0.3); color: #d97706;">
                      <i class="fa-solid fa-pen-to-square"></i> Admin Edit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- BENEFITS / FEATURES FOOTER -->
        <footer class="features-footer">
          <div class="features-grid">
            <div class="feature-item">
              <div class="feature-icon">
                <i class="fa-regular fa-circle-check"></i>
              </div>
              <div class="feature-content">
                <h4 class="feature-title">Verified Professionals</h4>
                <p class="feature-desc">All companies are verified and background checked.</p>
              </div>
            </div>

            <div class="feature-item">
              <div class="feature-icon">
                <i class="fa-regular fa-star"></i>
              </div>
              <div class="feature-content">
                <h4 class="feature-title">Genuine Reviews</h4>
                <p class="feature-desc">Real reviews from real homeowners.</p>
              </div>
            </div>

            <div class="feature-item">
              <div class="feature-icon">
                <i class="fa-solid fa-headset"></i>
              </div>
              <div class="feature-content">
                <h4 class="feature-title">Expert Support</h4>
                <p class="feature-desc">Need help? Our team is here for you.</p>
              </div>
            </div>

            <div class="feature-item">
              <div class="feature-icon">
                <i class="fa-solid fa-lock"></i>
              </div>
              <div class="feature-content">
                <h4 class="feature-title">Safe & Secure</h4>
                <p class="feature-desc">Your data and privacy are always protected.</p>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>

    <!-- MODALS SECTION -->
    <app-auth-modal *ngIf="isAuthModalOpen" 
                    [activeTab]="initialAuthTab" 
                    [registerRole]="initialAuthRole" 
                    (close)="closeAuthModal()" 
                    (success)="onAuthSuccess()"></app-auth-modal>
    
    <app-company-edit-modal *ngIf="isEditCompanyModalOpen && activeCompanyForEdit"
                            [company]="activeCompanyForEdit"
                            (close)="closeAdminEditCompany()"
                            (success)="fetchCompanies()"></app-company-edit-modal>

    <app-admin-reviewers-modal *ngIf="isAdminReviewersModalOpen"
                               (close)="closeAdminReviewersModal()"
                               (updated)="onReviewersUpdated($event)"></app-admin-reviewers-modal>

    <app-user-profile-modal *ngIf="isProfileModalOpen"
                            (close)="closeProfileModal()"
                            (success)="onProfileUpdated($event)"></app-user-profile-modal>

    <!-- TOAST NOTIFICATIONS -->
    <div id="toast-container">
      <div class="toast" *ngFor="let toast of toasts" 
           [class.toast-success]="toast.type === 'success'" 
           [class.toast-error]="toast.type === 'error'">
        <i class="fa-solid fa-circle-check" *ngIf="toast.type === 'success'"></i>
        <i class="fa-solid fa-triangle-exclamation" *ngIf="toast.type === 'error'"></i>
        <div>{{ toast.message }}</div>
      </div>
    </div>
  `
})
export class CompaniesListComponent implements OnInit {
  allCompanies: InteriorDesignCompany[] = [];
  filteredCompanies: InteriorDesignCompany[] = [];
  locationTree: StateNode[] = [];
  toasts: Toast[] = [];
  toastIdCounter = 0;

  // Filters
  locationFilter = { state: null as string | null, city: null as string | null, location: null as string | null };
  searchFilter = '';
  ratingFilter = 0; // 0 = All, 4 = 4+, 5 = 5 only

  // Modals state
  isAuthModalOpen = false;
  isEditCompanyModalOpen = false;
  isAdminReviewersModalOpen = false;
  isProfileModalOpen = false;
  isSidebarCollapsed = false;

  // Initial Auth Modal configurations from Query Params
  initialAuthTab: 'login' | 'register' | 'otp-verify' | 'forgot-password' | 'reset-password' = 'login';
  initialAuthRole: 'reviewer' | 'company' = 'reviewer';

  // Active items
  activeCompanyForEdit: InteriorDesignCompany | null = null;

  currentUser: any;

  constructor(
    private authService: AuthService,
    private companyService: CompanyService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.currentUser = this.authService.currentUser;

    // Reactively redirect to landing page if user becomes unauthenticated
    effect(() => {
      const user = this.authService.currentUser();
      const token = localStorage.getItem('token');
      const hasAuthParam = this.route.snapshot.queryParams['auth'] || window.location.search.includes('auth=');
      if (!user && !token && !hasAuthParam) {
        this.router.navigate(['/']);
      }
    });
  }

  ngOnInit() {
    this.fetchCompanies();
    this.route.queryParams.subscribe(params => {
      if (params['auth']) {
        if (params['auth'] === 'register') {
          this.initialAuthTab = 'register';
          this.initialAuthRole = params['role'] === 'company' ? 'company' : 'reviewer';
        } else {
          this.initialAuthTab = 'login';
        }
        this.isAuthModalOpen = true;
      }
    });
  }

  fetchCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (data) => {
        this.allCompanies = data;
        this.buildLocationTree();
        this.applyFilters();
      },
      error: () => {
        this.showToast('Failed to load design companies.', 'error');
      }
    });
  }

  buildLocationTree() {
    const statesMap: { [state: string]: { [city: string]: { [loc: string]: number } } } = {};
    
    this.allCompanies.forEach(company => {
      const state = company.state.trim();
      const city = company.city.trim();
      const loc = company.location.trim();

      if (!statesMap[state]) statesMap[state] = {};
      if (!statesMap[state][city]) statesMap[state][city] = {};
      if (!statesMap[state][city][loc]) statesMap[state][city][loc] = 0;
      
      statesMap[state][city][loc]++;
    });

    this.locationTree = Object.keys(statesMap).sort().map(stateName => {
      const citiesMap = statesMap[stateName];
      let stateCount = 0;

      const cities: CityNode[] = Object.keys(citiesMap).sort().map(cityName => {
        const locationsMap = citiesMap[cityName];
        let cityCount = 0;

        const locations: LocationNode[] = Object.keys(locationsMap).sort().map(locName => {
          const count = locationsMap[locName];
          cityCount += count;
          return { name: locName, count };
        });

        stateCount += cityCount;
        return { name: cityName, count: cityCount, expanded: false, locations };
      });

      return { name: stateName, count: stateCount, expanded: false, cities };
    });
  }

  selectLocation(state: string | null, city: string | null = null, loc: string | null = null) {
    this.locationFilter = { state, city, location: loc };
    
    if (state) {
      const stateNode = this.locationTree.find(s => s.name === state);
      if (stateNode) {
        stateNode.expanded = true;
        if (city) {
          const cityNode = stateNode.cities.find(c => c.name === city);
          if (cityNode) {
            cityNode.expanded = true;
          }
        }
      }
    }
    
    this.applyFilters();
  }

  clearLocationFilter() {
    this.locationFilter = { state: null, city: null, location: null };
    this.applyFilters();
  }

  applyFilters() {
    this.filteredCompanies = this.allCompanies.filter(company => {
      // Location check
      if (this.locationFilter.state && company.state.trim().toLowerCase() !== this.locationFilter.state.toLowerCase()) return false;
      if (this.locationFilter.city && company.city.trim().toLowerCase() !== this.locationFilter.city.toLowerCase()) return false;
      if (this.locationFilter.location && company.location.trim().toLowerCase() !== this.locationFilter.location.toLowerCase()) return false;

      // Text search: matches company name or city name
      if (this.searchFilter) {
        const query = this.searchFilter.toLowerCase();
        const matchesName = company.name.toLowerCase().includes(query);
        const matchesCity = company.city.toLowerCase().includes(query);
        const matchesLocation = company.location.toLowerCase().includes(query);
        if (!matchesName && !matchesCity && !matchesLocation) return false;
      }

      // Rating check
      const avg = company.averageRating || 0;
      if (this.ratingFilter === 4 && avg < 4.0) return false;
      if (this.ratingFilter === 5 && avg < 5.0) return false;

      return true;
    });
  }

  setRatingFilter(stars: number) {
    this.ratingFilter = stars;
    this.applyFilters();
  }

  resetAllFilters() {
    this.locationFilter = { state: null, city: null, location: null };
    this.searchFilter = '';
    this.ratingFilter = 0;
    this.applyFilters();
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    const id = this.toastIdCounter++;
    this.toasts.push({ id, message, type });
    
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 4000);
  }

  navigateToDetails(id?: number) {
    if (id !== undefined) {
      this.router.navigate(['/company', id]);
    }
  }

  openAuthModal() {
    this.initialAuthTab = 'login';
    this.initialAuthRole = 'reviewer';
    this.isAuthModalOpen = true;
  }

  closeAuthModal() {
    this.isAuthModalOpen = false;
    this.fetchCompanies();
  }

  onAuthSuccess() {
    this.showToast('Successfully logged in!');
    this.fetchCompanies();
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => {
        this.showToast('Successfully logged out.');
        this.fetchCompanies();
      }
    });
  }

  openAdminEditCompany(company: InteriorDesignCompany) {
    this.activeCompanyForEdit = company;
    this.isEditCompanyModalOpen = true;
  }

  closeAdminEditCompany() {
    this.isEditCompanyModalOpen = false;
    this.activeCompanyForEdit = null;
  }

  openAdminReviewersModal() {
    this.isAdminReviewersModalOpen = true;
  }

  closeAdminReviewersModal() {
    this.isAdminReviewersModalOpen = false;
  }

  onReviewersUpdated(message: string) {
    this.showToast(message, 'success');
  }

  openProfileModal() {
    this.isProfileModalOpen = true;
  }

  closeProfileModal() {
    this.isProfileModalOpen = false;
  }

  onProfileUpdated(message: string) {
    this.showToast(message, 'success');
    this.fetchCompanies();
  }

  toggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  getStarsArray(rating: number): number[] {
    const fullStars = Math.floor(rating);
    const half = rating % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - fullStars - half;
    
    const arr = [];
    for (let i = 0; i < fullStars; i++) arr.push(1);
    if (half) arr.push(0.5);
    for (let i = 0; i < empty; i++) arr.push(0);
    return arr;
  }

  getLocationHeader(): string {
    let text = 'All Companies';
    if (this.locationFilter.state) {
      text = this.locationFilter.state;
      if (this.locationFilter.city) {
        text += ` › ${this.locationFilter.city}`;
        if (this.locationFilter.location) {
          text += ` › ${this.locationFilter.location}`;
        }
      }
    }
    return text;
  }

  // Taglines mapping helper matching mockup cards
  getCompanyTagline(name: string): string {
    const taglines: { [key: string]: string } = {
      'DesignCo': 'Creating functional and beautiful spaces tailored to you.',
      'HomeStyle': 'Minimal design. Maximum impact. Spaces that feel like home.',
      'Elite Spaces': 'Luxury interiors for modern living. Thoughtful. Timeless. You.',
      'Luxe Living': 'Elevating everyday living with custom interior solutions.',
      'Modern Nest': 'Modern aesthetics meets functional design for urban homes.',
      'Pixel Interiors': 'Bringing virtual dreams to reality with precision.',
      'Connaught Decors': 'Classic luxury and heritage designs for modern offices.'
    };
    return taglines[name] || 'Premium interior design services tailored to your lifestyle.';
  }

  focusSearchInput() {
    const inputEl = document.getElementById('heroSearchInput');
    if (inputEl) {
      inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => inputEl.focus(), 500);
    }
  }
}

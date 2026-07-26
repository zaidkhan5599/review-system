import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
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
      <!-- Floating Sidebar Toggle Arrow Button -->
      <button class="sidebar-toggle-btn" 
              [class.collapsed]="isSidebarCollapsed" 
              (click)="toggleSidebar()" 
              [attr.title]="isSidebarCollapsed ? 'Expand Location Explorer' : 'Collapse Location Explorer'">
        <i class="fa-solid" [class.fa-chevron-left]="!isSidebarCollapsed" [class.fa-chevron-right]="isSidebarCollapsed"></i>
      </button>

      <!-- SIDEBAR: Location Tree -->
      <aside [class.collapsed]="isSidebarCollapsed">
        <div class="logo-area">
          <div class="logo-icon">
            <i class="fa-solid fa-compass-drafting"></i>
          </div>
          <div class="logo-text">Design My Interior</div>
        </div>

        <div>
          <div class="sidebar-section-title">Location Explorer</div>
          <button class="reset-filter-btn" (click)="clearLocationFilter()">
            <i class="fa-solid fa-globe"></i> All Locations
          </button>

          <div class="location-tree" style="margin-top: 1.25rem;">
            <!-- Loop States -->
            <div class="tree-node" *ngFor="let state of locationTree">
              <div class="node-header" 
                   [class.active]="locationFilter.state === state.name && !locationFilter.city"
                   [class.expanded]="state.expanded"
                   (click)="state.expanded = !state.expanded; selectLocation(state.name)">
                <div class="node-label">
                  <i class="fa-solid fa-chevron-right"></i>
                  <span>{{ state.name }}</span>
                </div>
                <span class="node-count">{{ state.count }}</span>
              </div>

              <!-- Loop Cities under State -->
              <div class="node-children" *ngIf="state.expanded">
                <div class="tree-node" *ngFor="let city of state.cities">
                  <div class="node-header" 
                       [class.active]="locationFilter.state === state.name && locationFilter.city === city.name && !locationFilter.location"
                       [class.expanded]="city.expanded"
                       (click)="city.expanded = !city.expanded; selectLocation(state.name, city.name); $event.stopPropagation()">
                    <div class="node-label">
                      <i class="fa-solid fa-chevron-right"></i>
                      <span>{{ city.name }}</span>
                    </div>
                    <span class="node-count">{{ city.count }}</span>
                  </div>

                  <!-- Loop Locations under City -->
                  <div class="node-children" *ngIf="city.expanded">
                    <div class="node-header" 
                         *ngFor="let loc of city.locations"
                         [class.active]="locationFilter.state === state.name && locationFilter.city === city.name && locationFilter.location === loc.name"
                         (click)="selectLocation(state.name, city.name, loc.name); $event.stopPropagation()"
                         style="padding-left: 1rem;">
                      <div class="node-label">
                        <i class="fa-solid fa-location-dot" style="font-size: 0.75rem;"></i>
                        <span>{{ loc.name }}</span>
                      </div>
                      <span class="node-count" style="background: rgba(99, 102, 241, 0.08); color: #818cf8;">{{ loc.count }}</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- MAIN WORKSPACE -->
      <main>
        <!-- TOP HEADER -->
        <div class="main-header">
          <div class="title-group">
            <h1>{{ getLocationHeader() }}</h1>
            <p>Explore verified genuine reviews for interior design service providers.</p>
          </div>

          <!-- Authentication Widget / Header Controls -->
          <div class="action-group">
            <!-- Guest State -->
            <ng-container *ngIf="!currentUser()">
              <button class="btn btn-secondary" (click)="openAuthModal()">
                <i class="fa-solid fa-user-plus"></i> Register / Log In
              </button>
            </ng-container>

            <!-- Logged-in State -->
            <ng-container *ngIf="currentUser() as user">
              <div class="user-widget">
                <div class="user-avatar-main">{{ user.name.substring(0, 1).toUpperCase() }}</div>
                <div style="display: flex; flex-direction: column;">
                  <span style="font-size: 0.85rem; font-weight: 600;">{{ user.name }}</span>
                  <span class="user-badge" style="width: fit-content; margin-top: 0.15rem;">{{ user.role }}</span>
                </div>
                <!-- Admin Only Manage Reviewers Action Button -->
                <button *ngIf="user.role === 'ADMIN'" 
                        class="btn btn-secondary" 
                        style="padding: 0.4rem 0.8rem; font-size: 0.8rem; border-radius: 8px; border-color: rgba(99, 102, 241, 0.4); color: var(--primary-accent); background: rgba(99, 102, 241, 0.08);" 
                        (click)="openAdminReviewersModal()">
                  <i class="fa-solid fa-users-gear"></i> Manage Reviewers
                </button>
                <!-- Reviewer & Company Edit Profile Button -->
                <button *ngIf="user.role === 'REVIEWER' || user.role === 'COMPANY'" 
                        class="btn btn-secondary" 
                        style="padding: 0.4rem 0.8rem; font-size: 0.8rem; border-radius: 8px; border-color: rgba(99, 102, 241, 0.4); color: var(--primary-accent); background: rgba(99, 102, 241, 0.08);" 
                        (click)="openProfileModal()">
                  <i class="fa-solid fa-user-pen"></i> Edit Profile
                </button>
                <button class="btn btn-secondary" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; border-radius: 8px;" (click)="logout()">
                  <i class="fa-solid fa-right-from-bracket"></i> Log Out
                </button>
              </div>
            </ng-container>
          </div>
        </div>

        <!-- TOOLBAR (Search & Filters) -->
        <div class="toolbar">
          <div class="search-container">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" [(ngModel)]="searchFilter" (input)="applyFilters()" class="search-input" placeholder="Search provider by name...">
          </div>

          <div class="rating-filters">
            <span class="filter-label">Filter by Rating:</span>
            <button class="filter-pill" [class.active]="ratingFilter === 0" (click)="setRatingFilter(0)">All Ratings</button>
            <button class="filter-pill" [class.active]="ratingFilter === 4" (click)="setRatingFilter(4)">4.0 ★ & Above</button>
            <button class="filter-pill" [class.active]="ratingFilter === 5" (click)="setRatingFilter(5)">5.0 ★ Only</button>
          </div>
        </div>

        <!-- COMPANIES LISTING -->
        <div *ngIf="filteredCompanies.length === 0" class="empty-state">
          <i class="fa-solid fa-folder-open"></i>
          <h3>No Results Found</h3>
          <p>We couldn't find any interior design companies matching your filters. Try clearing your queries or selecting another location.</p>
          <button class="btn btn-secondary" (click)="resetAllFilters()">Clear All Filters</button>
        </div>

        <div *ngIf="filteredCompanies.length > 0" style="display: flex; flex-direction: column; gap: 2rem;">
          <div class="group-section">
            <div class="group-header">
              <i class="fa-solid fa-map-location-dot"></i>
              <h2>All Service Providers</h2>
              <span>({{ filteredCompanies.length }} providers listed)</span>
            </div>
            
            <div class="company-grid">
              <div class="company-card" *ngFor="let comp of filteredCompanies">
                <div class="card-cover-wrapper">
                  <img *ngIf="comp.logo" [src]="comp.logo" class="card-cover-image" alt="Interior Design Cover" onerror="this.style.display='none'">
                  <div *ngIf="!comp.logo" class="card-cover-placeholder">{{ comp.name.substring(0, 2).toUpperCase() }}</div>
                </div>

                <div class="card-content">
                  <div class="card-header-row">
                    <h3 class="company-name">{{ comp.name }}</h3>
                    <div class="location-badges">
                      <span class="badge badge-accent">{{ comp.location }}</span>
                      <span class="badge">{{ comp.city }}</span>
                    </div>
                  </div>

                  <div class="card-rating-row">
                    <div class="stars-container">
                      <ng-container *ngFor="let type of getStarsArray(comp.averageRating || 0)">
                        <i class="fa-solid fa-star" *ngIf="type === 1"></i>
                        <i class="fa-solid fa-star-half-stroke" *ngIf="type === 0.5"></i>
                        <i class="fa-regular fa-star" *ngIf="type === 0"></i>
                      </ng-container>
                    </div>
                    <span class="rating-avg-text">{{ (comp.averageRating || 0) > 0 ? comp.averageRating : 'Unrated' }}</span>
                    <span class="rating-count-text">({{ comp.reviewCount }} {{ comp.reviewCount === 1 ? 'Review' : 'Reviews' }})</span>
                  </div>

                  <div class="card-details">
                    <div class="card-detail-item">
                      <i class="fa-solid fa-phone"></i>
                      <span>{{ comp.contactNumber }}</span>
                    </div>
                    <div class="card-detail-item">
                      <i class="fa-solid fa-map-pin"></i>
                      <span>{{ comp.state }}</span>
                    </div>
                  </div>

                  <!-- Card Actions -->
                  <div class="card-actions">
                    <button class="card-btn card-btn-secondary" (click)="navigateToDetails(comp.id)">
                      <i class="fa-solid fa-circle-info"></i> Details
                    </button>
                    
                    <button class="card-btn card-btn-primary" (click)="navigateToDetails(comp.id)">
                      <i class="fa-solid fa-pen-clip"></i> Review
                    </button>

                    <!-- Admin Only Edit Company -->
                    <button *ngIf="currentUser()?.role === 'ADMIN'" 
                            class="card-btn card-btn-secondary" 
                            (click)="openAdminEditCompany(comp); $event.stopPropagation()" 
                            style="grid-column: span 2; border-color: rgba(180,83,9,0.3); color: #b45309; background: rgba(180,83,9,0.05); margin-top: 0.25rem;">
                      <i class="fa-solid fa-pen-to-square"></i> Admin Edit Company
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- MODALS SECTION -->
    <app-auth-modal *ngIf="isAuthModalOpen" (close)="closeAuthModal()" (success)="onAuthSuccess()"></app-auth-modal>
    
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

  // Active items
  activeCompanyForEdit: InteriorDesignCompany | null = null;

  currentUser: any;

  constructor(
    private authService: AuthService,
    private companyService: CompanyService,
    private router: Router
  ) {
    this.currentUser = this.authService.currentUser;
  }

  ngOnInit() {
    this.fetchCompanies();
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
      if (this.locationFilter.state && company.state.trim().toLowerCase() !== this.locationFilter.state.toLowerCase()) return false;
      if (this.locationFilter.city && company.city.trim().toLowerCase() !== this.locationFilter.city.toLowerCase()) return false;
      if (this.locationFilter.location && company.location.trim().toLowerCase() !== this.locationFilter.location.toLowerCase()) return false;

      if (this.searchFilter && !company.name.toLowerCase().includes(this.searchFilter.toLowerCase())) return false;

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
}

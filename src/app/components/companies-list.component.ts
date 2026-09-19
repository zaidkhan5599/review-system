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
import { PrivacyTermsModalComponent } from './privacy-terms-modal.component';
import { MarketplaceService, IdeaBoard, BoardItem, RFQ, EstimateResult, EstimateOptions, EstimateBreakdown } from '../services/marketplace.service';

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
    UserProfileModalComponent,
    PrivacyTermsModalComponent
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

            <!-- Cascading Location Dropdowns -->
            <div class="location-filters-row">
              <div class="filter-dropdown-wrapper">
                <i class="fa-solid fa-map-pin filter-icon"></i>
                <select class="filter-select" [(ngModel)]="selectedState" (change)="onStateChange()">
                  <option value="">Select State</option>
                  <option *ngFor="let s of availableStates" [value]="s">{{s}}</option>
                </select>
                <i class="fa-solid fa-chevron-down chevron-icon"></i>
              </div>

              <div class="filter-dropdown-wrapper" [class.disabled]="!selectedState">
                <i class="fa-solid fa-city filter-icon"></i>
                <select class="filter-select" [(ngModel)]="selectedCity" (change)="onCityChange()" [disabled]="!selectedState">
                  <option value="">Select City</option>
                  <option *ngFor="let c of availableCities" [value]="c">{{c}}</option>
                </select>
                <i class="fa-solid fa-chevron-down chevron-icon"></i>
              </div>

              <div class="filter-dropdown-wrapper" [class.disabled]="!selectedCity">
                <i class="fa-solid fa-location-crosshairs filter-icon"></i>
                <select class="filter-select" [(ngModel)]="selectedArea" (change)="onAreaChange()" [disabled]="!selectedCity">
                  <option value="">Select Area</option>
                  <option *ngFor="let a of availableAreas" [value]="a">{{a}}</option>
                </select>
                <i class="fa-solid fa-chevron-down chevron-icon"></i>
              </div>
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
        <!-- Discovery & Marketplace Tabs -->
        <div class="tabs-navigation">
          <button class="tab-btn" [class.active]="activeTab === 'companies'" (click)="setActiveTab('companies')">
            <i class="fa-solid fa-house-chimney"></i> Studios
          </button>
          <button class="tab-btn" [class.active]="activeTab === 'floorplans'" (click)="setActiveTab('floorplans')">
            <i class="fa-solid fa-layer-group"></i> Floor Plans
          </button>
          <button class="tab-btn" [class.active]="activeTab === 'estimator'" (click)="setActiveTab('estimator')">
            <i class="fa-solid fa-calculator"></i> BoQ Estimator
          </button>
          <button *ngIf="currentUser() && currentUser().role === 'REVIEWER'" class="tab-btn" [class.active]="activeTab === 'ideaboards'" (click)="setActiveTab('ideaboards')">
            <i class="fa-solid fa-heart"></i> Idea Boards
          </button>
          <button *ngIf="currentUser()" class="tab-btn" [class.active]="activeTab === 'rfqs'" (click)="setActiveTab('rfqs')">
            <i class="fa-solid fa-comment-dollar"></i> Quotes & RFQs
          </button>
        </div>

        <!-- FEATURED COMPANIES SECTION -->
        <section class="featured-section" *ngIf="activeTab === 'companies'">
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

        <!-- FLOOR PLANS TAB -->
        <section class="featured-section" *ngIf="activeTab === 'floorplans'">
          <div class="featured-header-row">
            <div class="featured-title-group">
              <h2 class="featured-title">Floor Plan Matcher</h2>
              <p class="featured-subtitle">Find design layouts customized by our studios for standard apartments.</p>
            </div>
          </div>

          <!-- Floor Plan Filter Bar -->
          <div class="floorplan-filter-bar">
            <div class="filter-dropdown-wrapper">
              <i class="fa-solid fa-building filter-icon"></i>
              <select class="filter-select" [(ngModel)]="selectedSociety" (change)="applyFloorPlanFilters()">
                <option value="">All Societies / Projects</option>
                <option *ngFor="let s of societiesList" [value]="s">{{s}}</option>
              </select>
              <i class="fa-solid fa-chevron-down chevron-icon"></i>
            </div>
            
            <div class="filter-dropdown-wrapper">
              <i class="fa-solid fa-layer-group filter-icon"></i>
              <select class="filter-select" [(ngModel)]="selectedLayout" (change)="applyFloorPlanFilters()">
                <option value="">All Layout Configurations</option>
                <option *ngFor="let l of layoutsList" [value]="l">{{l}}</option>
              </select>
              <i class="fa-solid fa-chevron-down chevron-icon"></i>
            </div>
            <button class="btn btn-secondary" style="border-radius:9999px; font-size:0.75rem;" (click)="resetFloorPlanFilters()">Reset</button>
          </div>

          <!-- Empty state -->
          <div *ngIf="filteredFloorPlans.length === 0" class="empty-state">
            <i class="fa-solid fa-folder-open"></i>
            <h3>No Floor Plans Found</h3>
            <p>No portfolios match your chosen society or layout combination yet.</p>
          </div>

          <!-- Floor plan grid -->
          <div class="companies-grid" *ngIf="filteredFloorPlans.length > 0">
            <div class="company-card-new" *ngFor="let item of filteredFloorPlans">
              <div class="card-image-wrapper-new" (click)="navigateToDetails(item.companyId)" style="cursor: pointer;">
                <img [src]="item.image" class="card-image-new" alt="Floor plan project image">
                <span class="floorplan-badge">{{item.layoutType}}</span>
              </div>
              <div class="card-body-new">
                <a class="card-title-new" (click)="navigateToDetails(item.companyId)" style="cursor: pointer;">
                  {{item.title}}
                </a>
                <div class="card-location-new">
                  <i class="fa-solid fa-building"></i>
                  <span>{{item.societyName}}</span>
                </div>
                <div class="card-location-new" style="margin-top:0.25rem;">
                  <i class="fa-solid fa-palette"></i>
                  <span>By: <strong>{{item.companyName}}</strong></span>
                </div>
                <p class="card-desc-new">{{item.description}}</p>
                <div class="card-footer-new">
                  <a class="card-link-new" (click)="navigateToDetails(item.companyId)" style="cursor: pointer;">
                    View Studio & walkthrough &rarr;
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- BOQ ESTIMATOR TAB -->
        <section class="featured-section" *ngIf="activeTab === 'estimator'">
          <div class="featured-header-row">
            <div class="featured-title-group">
              <h2 class="featured-title">Bill of Quantities (BoQ) Estimator</h2>
              <p class="featured-subtitle">Specify your scope of work and compare customized estimates from design studios instantly.</p>
            </div>
          </div>

          <div class="estimator-container">
            <div class="estimator-form-card">
              <div class="estimator-card-header">
                <div>
                  <h3>Select Scope of Work</h3>
                  <p class="estimator-card-desc">Configure your room-by-room specifications to calculate accurate turnkey estimates.</p>
                </div>
              </div>

              <!-- Section 1: Kitchen & Utility -->
              <div class="estimator-section">
                <div class="section-label">
                  <i class="fa-solid fa-utensils"></i>
                  <span>Modular Kitchen & Utilities</span>
                </div>
                <div class="estimator-row">
                  <div class="estimator-group">
                    <label>Kitchen Finish Type</label>
                    <select class="estimator-input" [(ngModel)]="estimatorOptions.kitchen">
                      <option value="">Not Required (₹0)</option>
                      <option value="laminate">Laminate Finish (Standard)</option>
                      <option value="acrylic">Acrylic Finish (High Gloss)</option>
                      <option value="pu">PU Polish / Lacquered Glass (Luxury)</option>
                    </select>
                  </div>
                  <div class="estimator-group-checkbox" style="align-self: flex-end; padding-bottom: 0.65rem;">
                    <input type="checkbox" id="kitchenCounter" [(ngModel)]="estimatorOptions.kitchenCountertop">
                    <label for="kitchenCounter">Premium Quartz Countertop</label>
                  </div>
                </div>
              </div>

              <!-- Section 2: Wardrobes & Storage -->
              <div class="estimator-section">
                <div class="section-label">
                  <i class="fa-solid fa-door-closed"></i>
                  <span>Bedrooms & Wardrobes</span>
                </div>
                <div class="estimator-row">
                  <div class="estimator-group">
                    <label>Wardrobe Type</label>
                    <select class="estimator-input" [(ngModel)]="estimatorOptions.wardrobe">
                      <option value="">Not Required (₹0)</option>
                      <option value="laminate">Laminate Hinged Wardrobe</option>
                      <option value="sliding">Premium Sliding Acrylic Wardrobe</option>
                      <option value="glass">Floor-to-Ceiling Tinted Profile Glass</option>
                    </select>
                  </div>
                  <div class="estimator-group" *ngIf="estimatorOptions.wardrobe">
                    <label>Quantity of Wardrobes</label>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                      <input type="number" class="estimator-input" [(ngModel)]="estimatorOptions.wardrobeCount" min="1" max="6" style="max-width: 100px;">
                      <span style="font-size: 0.8rem; color: var(--text-secondary);">Bedrooms</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Section 3: Living, Dining & Foyer -->
              <div class="estimator-section">
                <div class="section-label">
                  <i class="fa-solid fa-couch"></i>
                  <span>Living, Dining & Foyer Woodwork</span>
                </div>
                <div class="estimator-grid-toggles">
                  <div class="estimator-group-checkbox">
                    <input type="checkbox" id="tvunit" [(ngModel)]="estimatorOptions.livingTv">
                    <label for="tvunit">Living Room TV Console & Paneling</label>
                  </div>
                  <div class="estimator-group-checkbox">
                    <input type="checkbox" id="crockery" [(ngModel)]="estimatorOptions.crockeryUnit">
                    <label for="crockery">Dining Crockery & Bar Display Unit</label>
                  </div>
                  <div class="estimator-group-checkbox">
                    <input type="checkbox" id="foyer" [(ngModel)]="estimatorOptions.foyerCabinet">
                    <label for="foyer">Foyer Shoe Cabinet & CNC Partition</label>
                  </div>
                  <div class="estimator-group-checkbox">
                    <input type="checkbox" id="pooja" [(ngModel)]="estimatorOptions.poojaUnit">
                    <label for="pooja">Pooja Unit / Mandir with Backlit Jali</label>
                  </div>
                </div>
              </div>

              <!-- Section 4: Ceilings & Lighting -->
              <div class="estimator-section">
                <div class="section-label">
                  <i class="fa-solid fa-lightbulb"></i>
                  <span>False Ceilings & Lighting</span>
                </div>
                <div class="estimator-row">
                  <div class="estimator-group">
                    <label>False Ceiling Scope</label>
                    <select class="estimator-input" [(ngModel)]="estimatorOptions.falseCeiling">
                      <option value="">Not Required (₹0)</option>
                      <option value="living">Living & Dining with LED Cove Lights</option>
                      <option value="full">Full Home False Ceiling (All Rooms)</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- Section 5: Wall Finishes & Painting -->
              <div class="estimator-section">
                <div class="section-label">
                  <i class="fa-solid fa-paint-roller"></i>
                  <span>Wall Finishes & Painting</span>
                </div>
                <div class="estimator-row">
                  <div class="estimator-group">
                    <label>Wall Painting</label>
                    <select class="estimator-input" [(ngModel)]="estimatorOptions.painting">
                      <option value="">Not Required (₹0)</option>
                      <option value="royale">Asian Paints Royale Luxury Emulsion</option>
                    </select>
                  </div>
                  <div class="estimator-group-checkbox" style="align-self: flex-end; padding-bottom: 0.65rem;">
                    <input type="checkbox" id="accentWall" [(ngModel)]="estimatorOptions.accentWall">
                    <label for="accentWall">Designer Accent Wall (Louvers / Wallpaper)</label>
                  </div>
                </div>
              </div>

              <!-- Section 6: Flooring & Bathrooms -->
              <div class="estimator-section">
                <div class="section-label">
                  <i class="fa-solid fa-shower"></i>
                  <span>Flooring & Bathrooms</span>
                </div>
                <div class="estimator-row">
                  <div class="estimator-group-checkbox" style="align-self: center;">
                    <input type="checkbox" id="woodenFloor" [(ngModel)]="estimatorOptions.woodenFlooring">
                    <label for="woodenFloor">Master Bedroom Wooden / SPC Flooring</label>
                  </div>
                  <div class="estimator-group">
                    <label>Bathroom Vanities & LED Mirrors</label>
                    <select class="estimator-input" [(ngModel)]="estimatorOptions.bathroomVanityCount">
                      <option [value]="0">Not Required (₹0)</option>
                      <option [value]="1">1 Bathroom</option>
                      <option [value]="2">2 Bathrooms</option>
                      <option [value]="3">3 Bathrooms</option>
                      <option [value]="4">4 Bathrooms</option>
                    </select>
                  </div>
                </div>
              </div>

              <div class="estimator-actions" style="margin-top: 1.5rem; display: flex; gap: 0.75rem;">
                <button class="btn btn-primary" (click)="runEstimator()">
                  <i class="fa-solid fa-calculator"></i> Calculate & Compare Estimates
                </button>
                <button class="btn btn-secondary" (click)="resetEstimator()">Clear</button>
              </div>
            </div>

            <!-- Estimator results -->
            <div class="estimator-results-card" *ngIf="estimatorResults.length > 0">
              <div class="results-header-box">
                <h3>Ranked Studio Estimates</h3>
                <span class="results-count-badge">{{estimatorResults.length}} Studios Quoting</span>
              </div>
              <p class="results-subtitle">Ranked by lowest turnkey cost. Expand breakdown to view item-by-item pricing.</p>

              <div class="estimates-list">
                <div class="estimate-item-container" *ngFor="let res of estimatorResults; let idx = index">
                  <div class="estimate-item-row">
                    <div class="estimate-rank" [class.rank-gold]="idx === 0">#{{idx + 1}}</div>
                    <img *ngIf="res.logo" [src]="res.logo" class="estimate-logo">
                    <div class="estimate-details">
                      <span class="estimate-studio-name">{{res.name}}</span>
                      <span class="estimate-price">Total Est: <strong>₹{{res.estimatedCost.toLocaleString('en-IN')}}</strong></span>
                    </div>
                    <div class="estimate-actions-row">
                      <button class="btn-breakdown-toggle" (click)="toggleBreakdown(res.companyId)" title="Toggle BoQ Breakdown">
                        <i class="fa-solid" [class.fa-chevron-down]="!isBreakdownExpanded(res.companyId)" [class.fa-chevron-up]="isBreakdownExpanded(res.companyId)"></i>
                        <span>{{ isBreakdownExpanded(res.companyId) ? 'Hide' : 'Breakdown' }}</span>
                      </button>
                      <button class="btn btn-secondary btn-sm" (click)="navigateToDetails(res.companyId)">View</button>
                      <button class="btn btn-primary btn-sm" (click)="requestQuoteWithScope(res.companyId)" title="Request Custom Quote with this Scope">Quote</button>
                    </div>
                  </div>

                  <!-- Itemized Breakdown Accordion -->
                  <div class="estimate-breakdown-table" *ngIf="isBreakdownExpanded(res.companyId) && res.breakdown">
                    <div class="breakdown-row" *ngIf="res.breakdown.kitchen > 0">
                      <span><i class="fa-solid fa-utensils"></i> Kitchen & Countertop</span>
                      <strong>₹{{res.breakdown.kitchen.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row" *ngIf="res.breakdown.wardrobes > 0">
                      <span><i class="fa-solid fa-door-closed"></i> Wardrobes ({{estimatorOptions.wardrobeCount || 0}} units)</span>
                      <strong>₹{{res.breakdown.wardrobes.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row" *ngIf="res.breakdown.livingDining > 0">
                      <span><i class="fa-solid fa-couch"></i> Living, Dining & Foyer</span>
                      <strong>₹{{res.breakdown.livingDining.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row" *ngIf="res.breakdown.ceilings > 0">
                      <span><i class="fa-solid fa-lightbulb"></i> False Ceiling & Coves</span>
                      <strong>₹{{res.breakdown.ceilings.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row" *ngIf="res.breakdown.walls > 0">
                      <span><i class="fa-solid fa-paint-roller"></i> Painting & Accent Walls</span>
                      <strong>₹{{res.breakdown.walls.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row" *ngIf="res.breakdown.flooring > 0">
                      <span><i class="fa-solid fa-border-all"></i> Wooden Flooring</span>
                      <strong>₹{{res.breakdown.flooring.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row" *ngIf="res.breakdown.bathrooms > 0">
                      <span><i class="fa-solid fa-shower"></i> Bathroom Vanities</span>
                      <strong>₹{{res.breakdown.bathrooms.toLocaleString('en-IN')}}</strong>
                    </div>
                    <div class="breakdown-row breakdown-total">
                      <span>Total Estimated BoQ</span>
                      <strong>₹{{res.estimatedCost.toLocaleString('en-IN')}}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- IDEA BOARDS TAB -->
        <section class="featured-section" *ngIf="activeTab === 'ideaboards'">
          <div class="featured-header-row">
            <div class="featured-title-group">
              <h2 class="featured-title">My Idea Boards</h2>
              <p class="featured-subtitle">Save designs from different studios here and request multi-designer quotes with one click.</p>
            </div>
          </div>

          <div class="ideaboards-layout">
            <!-- Left panel: Boards list -->
            <div class="boards-sidebar">
              <div class="create-board-box">
                <input type="text" [(ngModel)]="newBoardTitle" placeholder="New board title..." class="board-title-input">
                <button class="btn btn-primary btn-sm" style="width:100%; margin-top:0.5rem;" (click)="createBoard()">Create Board</button>
              </div>

              <div class="boards-list-container">
                <div class="board-sidebar-item" 
                     *ngFor="let board of ideaBoards" 
                     [class.active]="selectedBoard?.id === board.id"
                     (click)="selectIdeaBoard(board)">
                  <span>{{board.title}}</span>
                  <i class="fa-solid fa-chevron-right"></i>
                </div>
              </div>
            </div>

            <!-- Right panel: Selected board items -->
            <div class="board-items-workspace">
              <div class="board-workspace-header" *ngIf="selectedBoard">
                <h3>{{selectedBoard.title}}</h3>
                <button class="btn-delete-board" (click)="deleteBoard(selectedBoard.id)">
                  <i class="fa-solid fa-trash-can"></i> Delete Board
                </button>
              </div>

              <div *ngIf="selectedBoard && selectedBoardItems.length === 0" class="empty-state-board">
                <i class="fa-regular fa-folder-open" style="font-size:2.5rem; color:var(--text-secondary); margin-bottom:0.5rem; display:block;"></i>
                <p>This board is empty. Browse design profiles and click "Save to Board" to collect designs here!</p>
              </div>

              <div class="board-items-grid" *ngIf="selectedBoard && selectedBoardItems.length > 0">
                <div class="board-item-card" *ngFor="let item of selectedBoardItems">
                  <img [src]="item.image" class="board-item-img">
                  <div class="board-item-info">
                    <h4>{{item.title}}</h4>
                    <span>By: {{item.companyName}}</span>
                  </div>
                  <button class="btn-remove-item" (click)="removeBoardItem(item.boardItemId)" title="Remove from board">
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </div>
              </div>

              <!-- RFQ Trigger box -->
              <div class="rfq-trigger-card" *ngIf="selectedBoard && selectedBoardItems.length > 0">
                <h3>Request Consultation for "{{selectedBoard.title}}"</h3>
                <p>Select studios from your board to send them your requirements and request quotes:</p>
                
                <div class="rfq-companies-select">
                  <div class="rfq-company-checkbox" *ngFor="let item of selectedBoardItems">
                    <input type="checkbox" [id]="'rfq-co-' + item.companyId" (change)="toggleRfqCompany(item.companyId)">
                    <label [for]="'rfq-co-' + item.companyId">{{item.companyName}}</label>
                  </div>
                </div>

                <div class="rfq-message-group" style="margin-top:1rem; display:flex; flex-direction:column; gap:0.35rem;">
                  <label for="rfq-msg">Briefly describe your home size & requirements:</label>
                  <textarea id="rfq-msg" [(ngModel)]="newRfqMessage" placeholder="e.g. 2 BHK interior design in Pune. Need modular kitchen, living room TV unit, and wardrobes for 2 bedrooms. Possession in 3 months." rows="3" style="width:100%; padding:0.5rem; border-radius:6px; border:1px solid var(--card-border); font-family:inherit; font-size:0.8rem;"></textarea>
                </div>

                <button class="btn btn-primary" style="margin-top:1rem;" (click)="sendRFQ()">Send Consultation Request to Selected Studios</button>
              </div>
            </div>
          </div>
        </section>

        <!-- QUOTES & RFQS TAB -->
        <section class="featured-section" *ngIf="activeTab === 'rfqs'">
          <div class="featured-header-row">
            <div class="featured-title-group">
              <h2 class="featured-title">Consultation Requests & Quotes</h2>
              <p class="featured-subtitle">Track conversation status and check pricing proposals submitted by design studios.</p>
            </div>
          </div>

          <div *ngIf="rfqsList.length === 0" class="empty-state">
            <i class="fa-solid fa-comments"></i>
            <h3>No Consultation Requests</h3>
            <p>You haven't sent or received any requests yet.</p>
          </div>

          <div class="rfqs-list-container" *ngIf="rfqsList.length > 0">
            <div class="rfq-card" *ngFor="let rfq of rfqsList">
              <div class="rfq-header">
                <div class="rfq-title">
                  <h3 *ngIf="currentUser()?.role === 'REVIEWER'">Consultation with {{rfq.companyName}}</h3>
                  <h3 *ngIf="currentUser()?.role === 'COMPANY'">Request from {{rfq.reviewerName}}</h3>
                  <span class="rfq-date">{{rfq.createdAt | date:'mediumDate'}}</span>
                </div>
                <span class="rfq-status-badge" [class.responded]="rfq.status === 'RESPONDED'">{{rfq.status}}</span>
              </div>
              
              <div class="rfq-body">
                <p><strong>Requirement Message:</strong></p>
                <div class="rfq-message-box">{{rfq.message}}</div>
                
                <p *ngIf="rfq.boardTitle" style="margin-top:0.75rem; font-size:0.8rem; color:var(--accent-secondary); display:flex; align-items:center; gap:0.35rem;">
                  <i class="fa-solid fa-heart"></i> Attached Idea Board: <strong>{{rfq.boardTitle}}</strong>
                </p>

                <!-- Reviewer view: display reply -->
                <div class="rfq-reply-section" *ngIf="rfq.reply" style="margin-top:1rem; padding-top:0.75rem; border-top:1px dashed var(--card-border);">
                  <p><strong>Studio Proposal & Reply:</strong></p>
                  <div class="rfq-reply-box">{{rfq.reply}}</div>
                </div>

                <!-- Company view: input reply form -->
                <div class="rfq-reply-form" *ngIf="currentUser()?.role === 'COMPANY' && rfq.status === 'PENDING'" style="margin-top:1rem; padding-top:0.75rem; border-top:1px dashed var(--card-border);">
                  <textarea [(ngModel)]="rfqReplies[rfq.id!]" placeholder="Type your price proposal, estimated timeline, and next steps..." rows="3" style="width:100%; padding:0.5rem; border-radius:6px; border:1px solid var(--card-border); font-family:inherit; font-size:0.8rem;"></textarea>
                  <button class="btn btn-primary btn-sm" style="margin-top:0.5rem;" (click)="submitRfqReply(rfq.id)">Submit Quote & Response</button>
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

          <!-- LEGAL COMPLIANCE & PII DISCLOSURE FOOTER BAR -->
          <div class="legal-footer-bar">
            <div class="legal-footer-links">
              <a (click)="openPrivacyModal('pii')"><i class="fa-solid fa-database"></i> PII Data Held & Purpose</a>
              <span class="footer-dot">•</span>
              <a (click)="openPrivacyModal('security')"><i class="fa-solid fa-shield-halved"></i> Security & DPDP Compliance</a>
              <span class="footer-dot">•</span>
              <a (click)="openPrivacyModal('terms')"><i class="fa-solid fa-file-contract"></i> Terms of Service & Authenticity</a>
              <span class="footer-dot">•</span>
              <a (click)="openPrivacyModal('rights')"><i class="fa-solid fa-user-shield"></i> Rights & Grievance Redressal</a>
            </div>
            <div class="legal-footer-copy">
              <span>© 2026 Design My Interior. DPDP Act 2023 & IT Act 2000 Compliant Architecture.</span>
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

    <app-privacy-terms-modal *ngIf="isPrivacyModalOpen"
                            [activeTab]="privacyModalTab"
                            (close)="closePrivacyModal()"></app-privacy-terms-modal>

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

  // Discovery Tabs
  activeTab: 'companies' | 'floorplans' | 'estimator' | 'ideaboards' | 'rfqs' = 'companies';

  // Floor Plans
  allFloorPlans: BoardItem[] = [];
  filteredFloorPlans: BoardItem[] = [];
  selectedSociety = '';
  selectedLayout = '';
  societiesList: string[] = [];
  layoutsList: string[] = [];

  // BoQ Estimator
  estimatorOptions: EstimateOptions = {
    kitchen: '',
    kitchenCountertop: false,
    wardrobe: '',
    wardrobeCount: 2,
    livingTv: false,
    crockeryUnit: false,
    foyerCabinet: false,
    poojaUnit: false,
    falseCeiling: '',
    painting: '',
    accentWall: false,
    woodenFlooring: false,
    bathroomVanityCount: 0
  };
  estimatorResults: EstimateResult[] = [];
  expandedBreakdowns: { [companyId: number]: boolean } = {};

  // Idea Boards
  ideaBoards: IdeaBoard[] = [];
  selectedBoard: IdeaBoard | null = null;
  selectedBoardItems: BoardItem[] = [];
  newBoardTitle = '';

  // RFQ / Consultations
  rfqsList: RFQ[] = [];
  selectedRfqCompanies: number[] = [];
  newRfqMessage = '';
  rfqReplies: { [rfqId: number]: string } = {};

  // Filters
  locationFilter = { state: null as string | null, city: null as string | null, location: null as string | null };
  searchFilter = '';
  ratingFilter = 0; // 0 = All, 4 = 4+, 5 = 5 only

  // Cascading dropdown filters
  selectedState = '';
  selectedCity = '';
  selectedArea = '';

  availableStates: string[] = [];
  availableCities: string[] = [];
  availableAreas: string[] = [];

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
    private marketplaceService: MarketplaceService,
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
        this.availableStates = Array.from(new Set(this.allCompanies.map(c => c.state.trim()))).sort();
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

    this.selectedState = state || '';
    this.selectedCity = city || '';
    this.selectedArea = loc || '';

    if (this.selectedState) {
      this.availableCities = Array.from(new Set(
        this.allCompanies
          .filter(c => c.state.trim() === this.selectedState)
          .map(c => c.city.trim())
      )).sort();
    } else {
      this.availableCities = [];
    }

    if (this.selectedState && this.selectedCity) {
      this.availableAreas = Array.from(new Set(
        this.allCompanies
          .filter(c => c.state.trim() === this.selectedState && c.city.trim() === this.selectedCity)
          .map(c => c.location.trim())
      )).sort();
    } else {
      this.availableAreas = [];
    }
    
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
    this.selectedState = '';
    this.selectedCity = '';
    this.selectedArea = '';
    this.availableCities = [];
    this.availableAreas = [];
    this.applyFilters();
  }

  onStateChange() {
    this.selectedCity = '';
    this.selectedArea = '';
    this.availableAreas = [];
    
    if (this.selectedState) {
      this.availableCities = Array.from(new Set(
        this.allCompanies
          .filter(c => c.state.trim() === this.selectedState)
          .map(c => c.city.trim())
      )).sort();
    } else {
      this.availableCities = [];
    }

    this.locationFilter.state = this.selectedState || null;
    this.locationFilter.city = null;
    this.locationFilter.location = null;
    this.applyFilters();
  }

  onCityChange() {
    this.selectedArea = '';
    
    if (this.selectedState && this.selectedCity) {
      this.availableAreas = Array.from(new Set(
        this.allCompanies
          .filter(c => c.state.trim() === this.selectedState && c.city.trim() === this.selectedCity)
          .map(c => c.location.trim())
      )).sort();
    } else {
      this.availableAreas = [];
    }

    this.locationFilter.city = this.selectedCity || null;
    this.locationFilter.location = null;
    this.applyFilters();
  }

  onAreaChange() {
    this.locationFilter.location = this.selectedArea || null;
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
    this.selectedState = '';
    this.selectedCity = '';
    this.selectedArea = '';
    this.availableCities = [];
    this.availableAreas = [];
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

  // ==========================================
  // DISCOVERY & MARKETPLACE TABS LOGIC
  // ==========================================
  setActiveTab(tab: 'companies' | 'floorplans' | 'estimator' | 'ideaboards' | 'rfqs') {
    this.activeTab = tab;
    if (tab === 'floorplans') {
      this.fetchFloorPlans();
    } else if (tab === 'ideaboards') {
      this.fetchIdeaBoards();
    } else if (tab === 'rfqs') {
      this.fetchRFQs();
    }
  }

  // Floor Plans
  fetchFloorPlans() {
    this.marketplaceService.getFloorPlans().subscribe({
      next: (data) => {
        this.allFloorPlans = data;
        this.societiesList = Array.from(new Set(data.map(item => item.societyName))).filter(Boolean).sort() as string[];
        this.layoutsList = Array.from(new Set(data.map(item => item.layoutType))).filter(Boolean).sort() as string[];
        this.applyFloorPlanFilters();
      },
      error: () => {
        this.showToast('Failed to load floor plans.', 'error');
      }
    });
  }

  applyFloorPlanFilters() {
    this.filteredFloorPlans = this.allFloorPlans.filter(item => {
      if (this.selectedSociety && item.societyName !== this.selectedSociety) return false;
      if (this.selectedLayout && item.layoutType !== this.selectedLayout) return false;
      return true;
    });
  }

  resetFloorPlanFilters() {
    this.selectedSociety = '';
    this.selectedLayout = '';
    this.applyFloorPlanFilters();
  }

  // Estimator
  runEstimator() {
    const opts = this.estimatorOptions;
    const hasAny = !!(opts.kitchen || opts.kitchenCountertop || (opts.wardrobe && (opts.wardrobeCount || 0) > 0) ||
      opts.livingTv || opts.crockeryUnit || opts.foyerCabinet || opts.poojaUnit ||
      opts.falseCeiling || opts.painting || opts.accentWall || opts.woodenFlooring ||
      (opts.bathroomVanityCount || 0) > 0);

    if (!hasAny) {
      this.showToast('Please select at least one item to calculate estimate.', 'error');
      return;
    }
    this.marketplaceService.calculateEstimate(opts).subscribe({
      next: (res) => {
        this.estimatorResults = res;
        this.showToast(`Estimates calculated across ${res.length} studios.`);
      },
      error: () => {
        this.showToast('Failed to calculate estimates.', 'error');
      }
    });
  }

  resetEstimator() {
    this.estimatorOptions = {
      kitchen: '',
      kitchenCountertop: false,
      wardrobe: '',
      wardrobeCount: 2,
      livingTv: false,
      crockeryUnit: false,
      foyerCabinet: false,
      poojaUnit: false,
      falseCeiling: '',
      painting: '',
      accentWall: false,
      woodenFlooring: false,
      bathroomVanityCount: 0
    };
    this.estimatorResults = [];
    this.expandedBreakdowns = {};
  }

  toggleBreakdown(companyId: number) {
    this.expandedBreakdowns[companyId] = !this.expandedBreakdowns[companyId];
  }

  isBreakdownExpanded(companyId: number): boolean {
    return !!this.expandedBreakdowns[companyId];
  }

  requestQuoteWithScope(companyId?: number) {
    const summaryParts: string[] = [];
    const opts = this.estimatorOptions;
    if (opts.kitchen) {
      summaryParts.push(`Modular Kitchen: ${opts.kitchen.toUpperCase()} finish${opts.kitchenCountertop ? ' + Quartz Countertop' : ''}`);
    }
    if (opts.wardrobe && (opts.wardrobeCount || 0) > 0) {
      summaryParts.push(`Wardrobes: ${opts.wardrobeCount}x ${opts.wardrobe.toUpperCase()}`);
    }
    if (opts.livingTv) summaryParts.push('Living Room TV Console & Paneling');
    if (opts.crockeryUnit) summaryParts.push('Dining Crockery & Bar Unit');
    if (opts.foyerCabinet) summaryParts.push('Foyer Shoe Rack with CNC Partition');
    if (opts.poojaUnit) summaryParts.push('Pooja Unit / Mandir with Backlit Jali');
    if (opts.falseCeiling) {
      summaryParts.push(`False Ceiling: ${opts.falseCeiling === 'full' ? 'Full Home' : 'Living & Dining'} with LED Coves`);
    }
    if (opts.painting) {
      summaryParts.push(`Wall Painting: ${opts.painting === 'royale' ? 'Royale Luxury Emulsion' : 'Standard'}`);
    }
    if (opts.accentWall) summaryParts.push('Designer Accent Feature Wall (Fluted Louvers / Wallpaper)');
    if (opts.woodenFlooring) summaryParts.push('Master Bedroom Wooden / SPC Flooring');
    if ((opts.bathroomVanityCount || 0) > 0) {
      summaryParts.push(`Bathroom Vanities: ${opts.bathroomVanityCount} bathrooms`);
    }

    this.newRfqMessage = `Scope of Work configured from BoQ Estimator:\n• ` + summaryParts.join('\n• ') + `\n\nPlease provide your detailed consultation and customized quotation.`;
    
    if (companyId) {
      this.selectedRfqCompanies = [companyId];
    }
    this.setActiveTab('ideaboards');
    this.showToast('Scope copied! Select or create an Idea Board to dispatch your consultation request.');
  }

  // Idea Boards
  fetchIdeaBoards() {
    if (!this.currentUser()) return;
    this.marketplaceService.getIdeaBoards().subscribe({
      next: (data) => {
        this.ideaBoards = data;
        if (data.length > 0 && !this.selectedBoard) {
          this.selectIdeaBoard(data[0]);
        }
      },
      error: () => {
        this.showToast('Failed to load idea boards.', 'error');
      }
    });
  }

  selectIdeaBoard(board: IdeaBoard) {
    this.selectedBoard = board;
    if (board.id !== undefined) {
      this.marketplaceService.getBoardItems(board.id).subscribe({
        next: (items) => {
          this.selectedBoardItems = items;
        },
        error: () => {
          this.showToast('Failed to load board items.', 'error');
        }
      });
    }
  }

  createBoard() {
    if (!this.newBoardTitle.trim()) return;
    this.marketplaceService.createIdeaBoard(this.newBoardTitle.trim()).subscribe({
      next: (board) => {
        this.showToast(`Board "${board.title}" created!`);
        this.newBoardTitle = '';
        this.fetchIdeaBoards();
      },
      error: () => {
        this.showToast('Failed to create idea board.', 'error');
      }
    });
  }

  deleteBoard(boardId?: number) {
    if (boardId === undefined) return;
    if (confirm('Are you sure you want to delete this idea board?')) {
      this.marketplaceService.deleteIdeaBoard(boardId).subscribe({
        next: () => {
          this.showToast('Idea board deleted.');
          this.selectedBoard = null;
          this.selectedBoardItems = [];
          this.fetchIdeaBoards();
        },
        error: () => {
          this.showToast('Failed to delete board.', 'error');
        }
      });
    }
  }

  removeBoardItem(itemId?: number) {
    if (itemId === undefined || !this.selectedBoard || this.selectedBoard.id === undefined) return;
    this.marketplaceService.removeBoardItem(this.selectedBoard.id, itemId).subscribe({
      next: () => {
        this.showToast('Item removed from board.');
        if (this.selectedBoard) {
          this.selectIdeaBoard(this.selectedBoard);
        }
      },
      error: () => {
        this.showToast('Failed to remove item.', 'error');
      }
    });
  }

  // RFQ / Consultations
  fetchRFQs() {
    if (!this.currentUser()) return;
    this.marketplaceService.getRFQs().subscribe({
      next: (data) => {
        this.rfqsList = data;
      },
      error: () => {
        this.showToast('Failed to load consultation requests.', 'error');
      }
    });
  }

  toggleRfqCompany(coId?: number) {
    if (coId === undefined) return;
    const index = this.selectedRfqCompanies.indexOf(coId);
    if (index > -1) {
      this.selectedRfqCompanies.splice(index, 1);
    } else {
      this.selectedRfqCompanies.push(coId);
    }
  }

  sendRFQ() {
    if (this.selectedRfqCompanies.length === 0) {
      this.showToast('Please select at least one design studio.', 'error');
      return;
    }
    if (!this.newRfqMessage.trim()) {
      this.showToast('Please write a short message detailing your requirements.', 'error');
      return;
    }
    const boardId = this.selectedBoard ? this.selectedBoard.id || null : null;
    this.marketplaceService.createRFQ(this.selectedRfqCompanies, boardId, this.newRfqMessage.trim()).subscribe({
      next: () => {
        this.showToast('Consultation request and board sent successfully!');
        this.newRfqMessage = '';
        this.selectedRfqCompanies = [];
        this.setActiveTab('rfqs');
      },
      error: () => {
        this.showToast('Failed to send request.', 'error');
      }
    });
  }

  submitRfqReply(rfqId?: number) {
    if (rfqId === undefined) return;
    const replyText = this.rfqReplies[rfqId];
    if (!replyText || !replyText.trim()) {
      this.showToast('Reply message cannot be empty.', 'error');
      return;
    }
    this.marketplaceService.respondRFQ(rfqId, replyText.trim()).subscribe({
      next: () => {
        this.showToast('Response submitted successfully.');
        this.rfqReplies[rfqId] = '';
        this.fetchRFQs();
      },
      error: () => {
        this.showToast('Failed to submit response.', 'error');
      }
    });
  }

  // PRIVACY & TERMS MODAL
  isPrivacyModalOpen = false;
  privacyModalTab: 'pii' | 'security' | 'terms' | 'rights' = 'pii';

  openPrivacyModal(tab: 'pii' | 'security' | 'terms' | 'rights' = 'pii') {
    this.privacyModalTab = tab;
    this.isPrivacyModalOpen = true;
  }

  closePrivacyModal() {
    this.isPrivacyModalOpen = false;
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { CompanyService, InteriorDesignCompany, Review } from '../services/company.service';
import { AuthModalComponent } from './auth-modal.component';
import { UserProfileModalComponent } from './user-profile-modal.component';
import { ReviewEditModalComponent } from './review-edit-modal.component';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

@Component({
  selector: 'app-company-details',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AuthModalComponent,
    UserProfileModalComponent,
    ReviewEditModalComponent
  ],
  template: `
    <div class="app-container" style="display: flex; flex-direction: column; min-height: 100vh;">
      <!-- TOP NAV / HEADER -->
      <header class="main-header" style="display: flex; align-items: center; justify-content: space-between; padding: 1.25rem 2rem; background: var(--card-bg); border-bottom: 1px solid var(--card-border); border-radius: 12px; margin-bottom: 2rem; box-shadow: var(--shadow-premium); gap: 1.5rem; flex-wrap: wrap;">
        <!-- Left Side: Back button with classic design -->
        <button class="btn btn-secondary" (click)="goBack()" style="gap: 0.6rem; padding: 0.6rem 1.2rem; font-weight: 500; font-size: 0.95rem; border-radius: 8px; font-family: 'Inter', sans-serif;">
          <i class="fa-solid fa-arrow-left"></i> Back to Search
        </button>

        <!-- Center: Branding with increased classic font -->
        <div class="logo-area" style="border-right: none; padding: 0; cursor: pointer; display: flex; align-items: center; gap: 0.85rem;" (click)="goBack()">
          <div class="logo-icon" style="width: 44px; height: 44px; border-radius: 12px; font-size: 1.35rem; display: flex; align-items: center; justify-content: center; background: var(--accent-gradient); box-shadow: 0 4px 14px rgba(120, 53, 15, 0.25);">
            <i class="fa-solid fa-compass-drafting"></i>
          </div>
          <div class="logo-text" style="font-family: 'Cormorant Garamond', serif; font-size: 1.8rem; font-weight: 700; background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; letter-spacing: -0.01em;">
            Design My Interior
          </div>
        </div>

        <!-- Right Side: User Controls / Actions -->
        <div class="action-group" style="display: flex; align-items: center; gap: 1rem;">
          <!-- Guest State -->
          <ng-container *ngIf="!currentUser()">
            <button class="btn btn-secondary" (click)="openAuthModal()" style="gap: 0.6rem; padding: 0.6rem 1.2rem; font-weight: 500; font-size: 0.95rem; border-radius: 8px; font-family: 'Inter', sans-serif;">
              <i class="fa-solid fa-user-plus"></i> Register / Log In
            </button>
          </ng-container>

          <!-- Logged-in State -->
          <ng-container *ngIf="currentUser() as user">
            <div class="user-widget" style="display: flex; align-items: center; gap: 0.85rem; background: rgba(0,0,0,0.02); padding: 0.4rem 0.8rem; border-radius: 10px; border: 1px solid var(--card-border);">
              <div class="user-avatar-main" style="width: 36px; height: 36px; border-radius: 50%; background: var(--accent-primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.95rem; box-shadow: 0 2px 6px rgba(120, 53, 15, 0.2);">
                {{ user.name.substring(0, 1).toUpperCase() }}
              </div>
              <div style="display: flex; flex-direction: column; line-height: 1.2;">
                <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-primary);">{{ user.name }}</span>
                <span class="user-badge" style="width: fit-content; margin-top: 0.15rem; font-size: 0.7rem; padding: 0.1rem 0.35rem; border-radius: 4px;">{{ user.role }}</span>
              </div>
              <button *ngIf="user.role === 'REVIEWER' || user.role === 'COMPANY'" 
                      class="btn btn-secondary" 
                      style="padding: 0.45rem 0.9rem; font-size: 0.8rem; border-radius: 8px; border-color: rgba(99, 102, 241, 0.4); color: var(--primary-accent); background: rgba(99, 102, 241, 0.08);" 
                      (click)="openProfileModal()">
                <i class="fa-solid fa-user-pen"></i> Edit Profile
              </button>
              <button class="btn btn-secondary" style="padding: 0.45rem 0.9rem; font-size: 0.8rem; border-radius: 8px;" (click)="logout()">
                <i class="fa-solid fa-right-from-bracket"></i> Log Out
              </button>
            </div>
          </ng-container>
        </div>
      </header>

      <!-- MAIN LAYOUT -->
      <div *ngIf="loading" class="empty-state" style="margin: auto;">
        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 2.5rem; color: var(--accent-primary);"></i>
        <h3>Loading Company Details...</h3>
      </div>

      <div *ngIf="!loading && !company" class="empty-state" style="margin: auto;">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <h3>Company Not Found</h3>
        <p>The company you are trying to view does not exist or has been removed.</p>
        <button class="btn btn-primary" (click)="goBack()">Go Back Home</button>
      </div>

      <main *ngIf="!loading && company" class="details-page-container" style="flex-grow: 1; padding: 0 1rem 3rem 1rem;">

        <!-- Showcase Media Manager (Owner Only Inline Editor) -->
        <div *ngIf="isOwner()" style="background: var(--card-bg); border: 2px dashed var(--accent-primary); border-radius: 12px; padding: 1.5rem; margin-bottom: 2rem; box-shadow: var(--shadow-premium);">
          <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; font-weight: 700; color: var(--text-primary); margin: 0 0 1rem 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
            <i class="fa-solid fa-pen-to-square" style="color: var(--accent-primary);"></i> Edit Your Showcase Media & Links
          </h3>
          <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0 0 1.25rem 0;">
            As the owner of <strong>{{ company.name }}</strong>, you can configure your video showcase link, project reveal images, and social links directly here on your profile page.
          </p>

          <form (submit)="saveShowcaseMedia($event)" style="display: flex; flex-direction: column; gap: 1.25rem;">
            <!-- Video & Whatsapp -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem;">
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Promo Video Link (Direct MP4 URL)</label>
                <input type="text" [(ngModel)]="editMedia.promoVideo" name="promoVideo" placeholder="e.g. https://domain.com/video.mp4" style="width: 100%; padding: 0.65rem; border-radius: 8px; border: 1px solid var(--card-border); background: rgba(0,0,0,0.02); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">WhatsApp Link</label>
                <input type="text" [(ngModel)]="editMedia.whatsapp" name="whatsapp" placeholder="e.g. https://wa.me/919876543210" style="width: 100%; padding: 0.65rem; border-radius: 8px; border: 1px solid var(--card-border); background: rgba(0,0,0,0.02); color: var(--text-primary);">
              </div>
            </div>

            <!-- Social Links -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem;">
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">YouTube Link</label>
                <input type="text" [(ngModel)]="editMedia.youtube" name="youtube" placeholder="https://youtube.com/..." style="width: 100%; padding: 0.65rem; border-radius: 8px; border: 1px solid var(--card-border); background: rgba(0,0,0,0.02); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Instagram Link</label>
                <input type="text" [(ngModel)]="editMedia.instagram" name="instagram" placeholder="https://instagram.com/..." style="width: 100%; padding: 0.65rem; border-radius: 8px; border: 1px solid var(--card-border); background: rgba(0,0,0,0.02); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Facebook Link</label>
                <input type="text" [(ngModel)]="editMedia.facebook" name="facebook" placeholder="https://facebook.com/..." style="width: 100%; padding: 0.65rem; border-radius: 8px; border: 1px solid var(--card-border); background: rgba(0,0,0,0.02); color: var(--text-primary);">
              </div>
            </div>

            <!-- Showcase Images Upload -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 0.25rem;">
              <!-- Before image upload -->
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary);">Before Renovation Showcase Image</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.85rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(0,0,0,0.02); position: relative; min-height: 100px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                  <i class="fa-solid fa-image" style="font-size: 1.35rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload Before Image</p>
                  <input type="file" accept="image/*" (change)="onDetailBeforeSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="editMedia.beforeImage" style="margin-top: 0.75rem; display: flex; align-items: center; gap: 0.5rem; background: var(--card-bg); padding: 0.25rem 0.5rem; border-radius: 6px; border: 1px solid var(--card-border);">
                    <img [src]="editMedia.beforeImage" style="width: 44px; height: 44px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                    <span style="font-size: 0.75rem; color: var(--success-color); font-weight: 600;">Selected</span>
                    <button type="button" class="close-btn" style="display: inline-flex; width: 18px; height: 18px; font-size: 0.75rem; background: rgba(255,255,255,0.1);" (click)="removeDetailBefore(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                  </div>
                </div>
              </div>

              <!-- After image upload -->
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-weight: 600; font-size: 0.85rem; color: var(--text-primary);">After Design Showcase Image</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.85rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(0,0,0,0.02); position: relative; min-height: 100px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                  <i class="fa-solid fa-image" style="font-size: 1.35rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload After Image</p>
                  <input type="file" accept="image/*" (change)="onDetailAfterSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="editMedia.afterImage" style="margin-top: 0.75rem; display: flex; align-items: center; gap: 0.5rem; background: var(--card-bg); padding: 0.25rem 0.5rem; border-radius: 6px; border: 1px solid var(--card-border);">
                    <img [src]="editMedia.afterImage" style="width: 44px; height: 44px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                    <span style="font-size: 0.75rem; color: var(--success-color); font-weight: 600;">Selected</span>
                    <button type="button" class="close-btn" style="display: inline-flex; width: 18px; height: 18px; font-size: 0.75rem; background: rgba(255,255,255,0.1);" (click)="removeDetailAfter(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Buttons -->
            <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem; border-top: 1px solid var(--card-border); padding-top: 1rem;">
              <button type="button" class="btn btn-secondary" (click)="resetShowcaseForm()">Reset</button>
              <button type="submit" class="btn btn-primary" [disabled]="savingMedia">
                <i class="fa-solid fa-floppy-disk" *ngIf="!savingMedia"></i>
                <i class="fa-solid fa-spinner fa-spin" *ngIf="savingMedia"></i>
                Save Showcase Media
              </button>
            </div>
          </form>
        </div>

        <!-- SECTION 1: Company Profile Hero Card -->
        <div class="details-hero-card">
          <!-- Logo -->
          <div style="width: 100px; height: 100px; border-radius: 12px; overflow: hidden; background: #FAF8F5; border: 1px solid var(--card-border); display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-premium); flex-shrink: 0;">
            <img *ngIf="company.logo" [src]="company.logo" style="width: 100%; height: 100%; object-fit: cover;">
            <span *ngIf="!company.logo" style="font-family: 'Cormorant Garamond', serif; font-size: 2.5rem; font-weight: 700; color: var(--accent-primary);">
              {{ company.name.substring(0, 2).toUpperCase() }}
            </span>
          </div>

          <!-- Name, Location Badges, Contact Links -->
          <div style="flex-grow: 1; display: flex; flex-direction: column; gap: 0.5rem;">
            <h2 style="font-family: 'Cormorant Garamond', serif; font-size: 2.2rem; font-weight: 700; color: var(--text-primary); margin: 0;">
              {{ company.name }}
            </h2>
            <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
              <span class="badge badge-accent">{{ company.location }}</span>
              <span class="badge">{{ company.city }}</span>
              <span class="badge">{{ company.state }}</span>
            </div>
            
            <div style="display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: 0.5rem; font-size: 0.85rem; color: var(--text-secondary);">
              <span *ngIf="company.localStreet" style="display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-map-location-dot" style="color: var(--accent-primary); width: 14px;"></i> {{ company.localStreet }}
              </span>
              <span style="display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-phone" style="color: var(--accent-primary); width: 14px;"></i> {{ company.contactNumber }}
              </span>
              <span *ngIf="company.email" style="display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-envelope" style="color: var(--accent-primary); width: 14px;"></i> {{ company.email }}
              </span>
            </div>
          </div>

          <!-- Social media icons -->
          <div style="display: flex; flex-direction: column; gap: 0.5rem; min-width: 200px;">
            <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); letter-spacing: 0.05em;">Social Channels</span>
            <div class="social-links-row" style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <a *ngIf="company.youtube" [href]="company.youtube" target="_blank" class="social-link-btn youtube" title="YouTube">
                <i class="fa-brands fa-youtube"></i>
                <span>YouTube</span>
              </a>
              <a *ngIf="company.instagram" [href]="company.instagram" target="_blank" class="social-link-btn instagram" title="Instagram">
                <i class="fa-brands fa-instagram"></i>
                <span>Instagram</span>
              </a>
              <a *ngIf="company.facebook" [href]="company.facebook" target="_blank" class="social-link-btn facebook" title="Facebook">
                <i class="fa-brands fa-facebook"></i>
                <span>Facebook</span>
              </a>
              <a *ngIf="company.whatsapp" [href]="company.whatsapp" target="_blank" class="social-link-btn whatsapp" title="WhatsApp">
                <i class="fa-brands fa-whatsapp"></i>
                <span>WhatsApp</span>
              </a>
              <span *ngIf="!company.youtube && !company.instagram && !company.facebook && !company.whatsapp" style="font-size: 0.8rem; color: var(--text-secondary); font-style: italic;">
                None provided
              </span>
            </div>
          </div>
        </div>

        <!-- SECTION: Promo Video Showcase -->
        <div *ngIf="company.promoVideo" style="display: flex; flex-direction: column; gap: 0.75rem; background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 12px; padding: 1.5rem; box-shadow: var(--shadow-premium);">
          <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; font-weight: 700; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
            <i class="fa-solid fa-circle-play" style="color: var(--accent-primary);"></i> Video Showcase: Meet Our Design Team
          </h3>
          <div style="position: relative; width: 100%; max-width: 800px; margin: 0 auto; aspect-ratio: 16/9; border-radius: 8px; overflow: hidden; border: 1px solid var(--card-border); background: #000; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
            <video [src]="company.promoVideo" 
                   controls 
                   preload="metadata" 
                   style="width: 100%; height: 100%; object-fit: cover;" 
                   poster="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&h=450&q=80">
            </video>
          </div>
        </div>

        <!-- SECTION 2: Project Reveal Slider & Ratings Breakdown -->
        <div class="details-grid-two-col">
          
          <!-- Project Reveal Slider -->
          <div *ngIf="company.beforeImage && company.afterImage" style="display: flex; flex-direction: column; gap: 0.75rem; background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 12px; padding: 1.5rem; box-shadow: var(--shadow-premium);">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.35rem; font-weight: 700; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
              <i class="fa-solid fa-wand-magic-sparkles" style="color: var(--accent-primary);"></i> Project Reveal: Before vs. After
            </h3>
            <div class="before-after-slider">
              <div class="image-container before-image">
                <img [src]="company.beforeImage" alt="Before Renovation">
                <span class="slider-badge before-badge">Before</span>
              </div>
              <div class="image-container after-image" [style.clipPath]="'inset(0 ' + (100 - sliderValue) + '% 0 0)'">
                <img [src]="company.afterImage" alt="After Design">
                <span class="slider-badge after-badge">After</span>
              </div>
              <input type="range" min="0" max="100" [(ngModel)]="sliderValue" class="slider-range-input">
              <div class="slider-split-line" [style.left.%]="sliderValue">
                <div class="slider-drag-handle">
                  <i class="fa-solid fa-arrows-left-right"></i>
                </div>
              </div>
            </div>
            <small style="font-size: 0.75rem; color: var(--text-secondary); text-align: center; display: block; margin-top: 0.25rem;">
              Drag the slider to see the transformation reveal!
            </small>
            <small style="font-size: 0.65rem; color: var(--text-secondary); word-break: break-all; display: block; text-align: center; margin-top: 0.5rem; opacity: 0.55;">
              Debug Image URLs:
              <br><strong>Before:</strong> {{ company.beforeImage }}
              <br><strong>After:</strong> {{ company.afterImage }}
            </small>
          </div>

          <!-- Ratings Summary & Breakdown -->
          <div style="display: flex; flex-direction: column; gap: 1rem; background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 12px; padding: 1.5rem; box-shadow: var(--shadow-premium);">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.35rem; font-weight: 700; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
              <i class="fa-solid fa-star-half-stroke" style="color: var(--accent-primary);"></i> Customer Ratings Summary
            </h3>
            
            <div style="display: flex; gap: 1.5rem; align-items: center;">
              <!-- Overall rating card -->
              <div class="detail-rating-card" style="padding: 1rem; width: 120px; flex-shrink: 0;">
                <div class="large-rating-num" style="font-size: 2.8rem;">{{ company.averageRating || '0.0' }}</div>
                <div class="stars-container" style="font-size: 0.75rem;">
                  <ng-container *ngFor="let type of getStarsArray(company.averageRating || 0)">
                    <i class="fa-solid fa-star" *ngIf="type === 1"></i>
                    <i class="fa-solid fa-star-half-stroke" *ngIf="type === 0.5"></i>
                    <i class="fa-regular fa-star" *ngIf="type === 0"></i>
                  </ng-container>
                </div>
                <div class="rating-count-text" style="font-size: 0.7rem;">{{ company.reviewCount }} {{ company.reviewCount === 1 ? 'review' : 'reviews' }}</div>
              </div>

              <!-- Breakdown list -->
              <div class="breakdown-list">
                <div class="breakdown-row" *ngFor="let stars of [5, 4, 3, 2, 1]">
                  <span class="breakdown-label">{{ stars }} ★</span>
                  <div class="breakdown-bar-bg">
                    <div class="breakdown-bar-fg" [style.width.%]="getBreakdownPercentage(stars)"></div>
                  </div>
                  <span class="breakdown-value">{{ getBreakdownPercentage(stars) }}%</span>
                </div>
              </div>
            </div>

            <!-- Address Extra Banner -->
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: auto; font-size: 0.8rem; color: var(--success-color); background: rgba(22,163,74,0.04); padding: 0.6rem; border-radius: 6px; border: 1px solid rgba(22,163,74,0.15);">
              <i class="fa-solid fa-circle-check"></i>
              <span>All ratings and reviews on this page are verified genuine client transactions.</span>
            </div>
          </div>

        </div>

        <!-- SECTION 3: Reviews Area (Reviews Timeline & Write Review Form) -->
        <div class="reviews-section-layout">
          
          <!-- Section 1: Reviews Timeline -->
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 700; color: var(--text-primary); border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              <i class="fa-solid fa-comments" style="color: var(--accent-primary);"></i> Reviews Timeline
            </h3>

            <div *ngIf="!company.reviews || company.reviews.length === 0" class="empty-state" style="padding: 2rem; background: rgba(0,0,0,0.01); border-radius: 8px; border: 1px dashed var(--card-border);">
              <i class="fa-regular fa-comment-dots" style="font-size: 2rem;"></i>
              <h4 style="margin-top: 0.5rem;">No Reviews Yet</h4>
              <p>Be the first reviewer to submit your verified invoice and feedback!</p>
            </div>

            <div class="reviews-list-container" *ngIf="company.reviews && company.reviews.length > 0">
              <div class="review-item" *ngFor="let rev of company.reviews" [class.flagged-suspicious]="rev.status === 'FLAGGED'">
                
                <div class="review-header">
                  <div class="reviewer-meta">
                    <div class="reviewer-avatar">{{ rev.reviewerName.substring(0, 1).toUpperCase() }}</div>
                    <div style="display: flex; flex-direction: column;">
                      <span class="reviewer-name">{{ rev.reviewerName }}</span>
                      <span class="review-date">{{ rev.timestamp | date:'mediumDate' }}</span>
                    </div>
                  </div>
                  
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <!-- Verification Badges -->
                    <span class="trust-badge-mini" 
                          [style.color]="rev.verified ? 'var(--success-color)' : (rev.status === 'FLAGGED' ? 'var(--error-color)' : '#d97706')"
                          [style.borderColor]="rev.verified ? 'rgba(22,163,74,0.3)' : (rev.status === 'FLAGGED' ? 'rgba(220,38,38,0.3)' : 'rgba(217,119,6,0.3)')"
                          [style.background]="rev.verified ? 'rgba(22,163,74,0.04)' : (rev.status === 'FLAGGED' ? 'rgba(220,38,38,0.04)' : 'rgba(217,119,6,0.04)')">
                      <i class="fa-solid" [class.fa-shield-halved]="rev.verified" [class.fa-circle-exclamation]="!rev.verified"></i>
                      {{ rev.status }}
                    </span>
                  </div>
                </div>

                <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 0.25rem;">
                  <div class="stars-container" style="font-size: 0.8rem;">
                    <i class="fa-solid fa-star" *ngFor="let s of [1, 2, 3, 4, 5]" [style.color]="rev.rating >= s ? '#b45309' : '#e7e5e4'"></i>
                  </div>
                  <span style="font-size: 0.8rem; font-weight: 700;">{{ rev.rating }}.0 ★</span>
                </div>

                <p class="review-comment" style="margin-top: 0.5rem;">
                  {{ rev.status === 'FLAGGED' ? '[Warning: This review has been flagged as suspicious by moderation filters or multiple community flags]' : rev.comment }}
                </p>

                <!-- Invoice Details (Reviewer/Admin Only) -->
                <div *ngIf="rev.invoiceNumber || rev.uploadedInvoiceName" 
                     style="margin-top: 0.5rem; font-size: 0.75rem; color: var(--text-secondary); background: rgba(0,0,0,0.02); padding: 0.5rem; border-radius: 6px; border: 1px solid var(--card-border); display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;">
                  <span *ngIf="rev.invoiceNumber"><strong>Invoice #:</strong> {{ rev.invoiceNumber }}</span>
                  <span *ngIf="rev.uploadedInvoiceName" style="display: flex; align-items: center; gap: 0.25rem;">
                    <i class="fa-solid fa-file-invoice"></i> <strong>File:</strong> {{ rev.uploadedInvoiceName }}
                  </span>
                </div>

                <!-- Admin Action Controls -->
                <div *ngIf="currentUser()?.role === 'ADMIN'" 
                     style="display: flex; gap: 0.5rem; justify-content: flex-end; border-top: 1px solid var(--card-border); padding-top: 0.5rem; margin-top: 0.5rem;">
                  <button class="btn btn-secondary" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 6px;" (click)="handleVerifyReview(rev)" *ngIf="!rev.verified">
                    <i class="fa-solid fa-circle-check" style="color: var(--success-color);"></i> Approve Verification
                  </button>
                  <button class="btn btn-secondary" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 6px;" (click)="handleFlagReview(rev)" *ngIf="rev.status !== 'FLAGGED'">
                    <i class="fa-solid fa-flag" style="color: var(--error-color);"></i> Flag Content
                  </button>
                  <button class="btn btn-secondary" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 6px;" (click)="openAdminEditReview(rev)">
                    <i class="fa-solid fa-pen-to-square"></i> Edit
                  </button>
                  <button class="btn btn-secondary" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 6px; border-color: rgba(220,38,38,0.2); color: var(--error-color); background: rgba(220,38,38,0.02);" (click)="handleDeleteReview(rev)">
                    <i class="fa-solid fa-trash-can"></i> Delete
                  </button>
                </div>

                <!-- Non-Admin Flag Trigger -->
                <div *ngIf="currentUser()?.role !== 'ADMIN' && rev.status !== 'FLAGGED'" style="display: flex; justify-content: flex-end; margin-top: 0.25rem;">
                  <button class="reset-filter-btn" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; display: flex; align-items: center; gap: 0.25rem; background: transparent; border: none; color: var(--text-secondary); cursor: pointer;" (click)="handleFlagReview(rev)">
                    <i class="fa-solid fa-flag"></i> Flag Suspicious
                  </button>
                </div>

              </div>
            </div>
          </div>

          <!-- Section 2: Write a Review Form -->
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 700; color: var(--text-primary); border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              <i class="fa-solid fa-pen-clip" style="color: var(--accent-primary);"></i> Write a Genuine Review
            </h3>

            <!-- Guard: Guest State -->
            <div *ngIf="!currentUser()" class="empty-state" style="padding: 1.5rem; background: rgba(133,77,14,0.02); border-radius: 8px; border: 1px solid rgba(133,77,14,0.12);">
              <p style="font-size: 0.9rem; color: var(--text-primary); font-weight: 600; margin-bottom: 0.5rem;">
                Are you a client of {{ company.name }}?
              </p>
              <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1rem;">
                To submit ratings and upload invoices, you must register or log in with a Reviewer profile.
              </p>
              <button class="btn btn-primary" (click)="openAuthModal()">Login / Sign Up to Review</button>
            </div>

            <!-- Guard: Logged-in Role-based States -->
            <div *ngIf="currentUser() as user" [ngSwitch]="user.role">
              <div *ngSwitchCase="'COMPANY'" class="empty-state" style="padding: 1.5rem; background: rgba(0,0,0,0.01); border-radius: 8px; border: 1px solid var(--card-border);">
                <i class="fa-solid fa-building-circle-exclamation" style="font-size: 1.5rem; color: var(--text-secondary);"></i>
                <h4 style="margin-top: 0.5rem;">Company Account</h4>
                <p>Interior design company accounts cannot write ratings or reviews. Log in as a Reviewer to publish feedback.</p>
              </div>

              <div *ngSwitchCase="'ADMIN'" class="empty-state" style="padding: 1.5rem; background: rgba(0,0,0,0.01); border-radius: 8px; border: 1px solid var(--card-border);">
                <i class="fa-solid fa-user-shield" style="font-size: 1.5rem; color: var(--text-secondary);"></i>
                <h4 style="margin-top: 0.5rem;">Administrator</h4>
                <p>Admins do not post direct customer reviews. Please log in with a Reviewer profile to test write features.</p>
              </div>

              <!-- Active Form for Reviewer role -->
              <div *ngSwitchCase="'REVIEWER'">
                
                <!-- Checked duplicate review alert -->
                <div *ngIf="hasAlreadyReviewed()" class="empty-state" style="padding: 1.5rem; background: rgba(22,163,74,0.03); border-radius: 8px; border: 1px solid rgba(22,163,74,0.15);">
                  <i class="fa-solid fa-circle-check" style="font-size: 1.75rem; color: var(--success-color);"></i>
                  <h4 style="margin-top: 0.5rem; color: var(--text-primary);">Feedback Recorded</h4>
                  <p>You have already submitted a review for this service provider. Duplicate reviews are not allowed to maintain authenticity.</p>
                </div>

                <form *ngIf="!hasAlreadyReviewed()" (submit)="submitNewReview($event)" style="display: flex; flex-direction: column; gap: 1.25rem;">
                  
                  <!-- Rating star selector -->
                  <div class="form-group">
                    <label>Your Overall Rating *</label>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                      <div class="interactive-stars">
                        <i class="fa-solid fa-star" 
                           *ngFor="let stars of [1, 2, 3, 4, 5]" 
                           [class.active]="newReview.rating >= stars" 
                           (click)="setFormRating(stars)"
                           [attr.title]="stars + ' Stars'"></i>
                      </div>
                      <span style="font-weight: 700; font-size: 1.1rem; color: var(--text-primary);">
                        {{ newReview.rating }}.0 / 5.0
                      </span>
                    </div>
                  </div>

                  <!-- Comment Text Box -->
                  <div class="form-group">
                    <label for="rev-comment">Review Description *</label>
                    <textarea id="rev-comment" 
                              rows="4" 
                              [(ngModel)]="newReview.comment" 
                              name="comment"
                              placeholder="Describe your project experience: quality of woodwork, compliance with timelines, design capabilities..." 
                              required></textarea>
                    
                    <!-- Quick feedback tag buttons -->
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.25rem;">
                      <button type="button" class="filter-pill" (click)="addCommentTag('Premium carpentry')">+ carpentry</button>
                      <button type="button" class="filter-pill" (click)="addCommentTag('Finished on-time')">+ on-time</button>
                      <button type="button" class="filter-pill" (click)="addCommentTag('Great space utilization')">+ design</button>
                      <button type="button" class="filter-pill" (click)="addCommentTag('Transparent billing')">+ cost-effective</button>
                    </div>
                  </div>

                  <!-- Invoice Verification (Trust Mechanism) -->
                  <div style="background: rgba(133,77,14,0.02); padding: 1.25rem; border-radius: 8px; border: 1px dashed rgba(133,77,14,0.15); display: flex; flex-direction: column; gap: 0.75rem;">
                    <div>
                      <h4 style="font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; gap: 0.35rem; color: var(--accent-primary);">
                        <i class="fa-solid fa-shield-halved"></i> Verified Customer Trust Verification
                      </h4>
                      <p style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.15rem;">
                        Providing proof of transaction ensures your review holds maximum weight and automatically earns the <strong>VERIFIED</strong> trust badge.
                      </p>
                    </div>

                    <div class="form-row">
                      <div class="form-group">
                        <label for="invoice-num">Invoice / Work Order Reference</label>
                        <input type="text" 
                               id="invoice-num" 
                               [(ngModel)]="newReview.invoiceNumber" 
                               name="invoiceNumber"
                               placeholder="e.g. INV/2026/1029">
                      </div>

                      <div class="form-group">
                        <label>Upload Invoice Document</label>
                        <div class="file-upload-wrapper" 
                             style="border: 1px dashed var(--card-border); padding: 0.55rem; border-radius: 6px; text-align: center; cursor: pointer; background: #ffffff; position: relative;">
                          <i class="fa-solid fa-file-arrow-up" style="font-size: 1rem; color: var(--text-secondary);"></i>
                          <span style="font-size: 0.8rem; color: var(--text-secondary); margin-left: 0.25rem;">Select invoice copy</span>
                          <input type="file" 
                                 accept=".pdf,.png,.jpg,.jpeg" 
                                 (change)="onInvoiceSelected($event)" 
                                 style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                        </div>
                      </div>
                    </div>

                    <!-- Uploaded file display -->
                    <div *ngIf="selectedInvoiceFile" 
                         style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.8rem; color: var(--success-color); background: rgba(22,163,74,0.05); padding: 0.4rem; border-radius: 4px; width: fit-content;">
                      <i class="fa-solid fa-circle-check"></i>
                      <span>Attached: {{ selectedInvoiceFile }}</span>
                      <button type="button" class="close-btn" style="width: 14px; height: 14px; font-size: 0.6rem; background: rgba(0,0,0,0.08);" (click)="removeInvoice()">
                        <i class="fa-solid fa-xmark"></i>
                      </button>
                    </div>
                  </div>

                  <button type="submit" class="btn btn-primary" style="justify-content: center; padding: 0.75rem;">
                    <i class="fa-solid fa-paper-plane"></i> Submit Customer Review
                  </button>

                </form>
              </div>
            </div>

          </div>

        </div>

      </main>
    </div>

    <!-- MODALS SECTION -->
    <app-auth-modal *ngIf="isAuthModalOpen" (close)="closeAuthModal()" (success)="onAuthSuccess()"></app-auth-modal>
    
    <app-user-profile-modal *ngIf="isProfileModalOpen" (close)="closeProfileModal()" (success)="onProfileUpdated($event)"></app-user-profile-modal>

    <app-review-edit-modal *ngIf="isEditReviewModalOpen && activeReviewForEdit"
                           [review]="activeReviewForEdit"
                           (close)="closeAdminEditReview()"
                           (success)="onReviewEditSuccess()"></app-review-edit-modal>

    <!-- OTP IDENTITY VERIFICATION MODAL -->
    <div id="otp-verification-modal" class="modal-backdrop" *ngIf="isOtpModalOpen" (click)="isOtpModalOpen = false">
      <div class="modal-content" style="max-width: 400px;" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>Verify Your Identity</h3>
          <button class="close-btn" (click)="isOtpModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body" style="text-align: center; gap: 1.25rem;">
          <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5;">
            We have simulated sending a 4-digit verification code to your email. Please enter it below to complete your review.
          </p>
          <div class="form-group" style="align-items: center;">
            <input type="text" 
                   [(ngModel)]="otpInput" 
                   placeholder="e.g. 1234" 
                   maxlength="4" 
                   style="width: 150px; text-align: center; font-size: 1.5rem; letter-spacing: 0.4rem; font-weight: 700; padding: 0.5rem; background: rgba(0,0,0,0.2);">
          </div>
          <div *ngIf="otpError" class="form-warning" style="justify-content: center; align-items: center;">
            <i class="fa-solid fa-circle-exclamation"></i> Invalid verification code. Try again.
          </div>
        </div>
        <div class="modal-footer" style="justify-content: center; width: 100%;">
          <button class="btn btn-primary" style="width: 100%;" (click)="confirmOtp()">Verify & Submit</button>
        </div>
      </div>
    </div>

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
export class CompanyDetailsComponent implements OnInit {
  company: InteriorDesignCompany | null = null;
  loading = true;
  sliderValue = 50;

  // Modals state
  isAuthModalOpen = false;
  isOtpModalOpen = false;
  isEditReviewModalOpen = false;
  isProfileModalOpen = false;

  toasts: Toast[] = [];
  toastIdCounter = 0;

  // Showcase direct editing (Owner Mode)
  savingMedia = false;
  editMedia = {
    promoVideo: '',
    beforeImage: '',
    afterImage: '',
    youtube: '',
    instagram: '',
    facebook: '',
    whatsapp: ''
  };

  isOwner(): boolean {
    const user = this.authService.currentUser();
    return user?.role === 'COMPANY' && this.company?.email?.toLowerCase() === user?.email?.toLowerCase();
  }

  onDetailBeforeSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.editMedia.beforeImage = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeDetailBefore() {
    this.editMedia.beforeImage = '';
  }

  onDetailAfterSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.editMedia.afterImage = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeDetailAfter() {
    this.editMedia.afterImage = '';
  }

  resetShowcaseForm() {
    if (this.company) {
      this.editMedia = {
        promoVideo: this.company.promoVideo || '',
        beforeImage: this.company.beforeImage || '',
        afterImage: this.company.afterImage || '',
        youtube: this.company.youtube || '',
        instagram: this.company.instagram || '',
        facebook: this.company.facebook || '',
        whatsapp: this.company.whatsapp || ''
      };
    }
  }

  saveShowcaseMedia(event: Event) {
    event.preventDefault();
    const payload = {
      youtube: this.editMedia.youtube,
      instagram: this.editMedia.instagram,
      facebook: this.editMedia.facebook,
      whatsapp: this.editMedia.whatsapp,
      beforeImage: this.editMedia.beforeImage,
      afterImage: this.editMedia.afterImage,
      promoVideo: this.editMedia.promoVideo
    };

    this.savingMedia = true;
    this.authService.updateProfile(payload).subscribe({
      next: () => {
        this.savingMedia = false;
        this.showToast('Showcase media updated successfully!', 'success');
        if (this.company?.id) {
          this.fetchCompany(this.company.id);
        }
      },
      error: (err) => {
        this.savingMedia = false;
        this.showToast(err.error?.error || 'Failed to update showcase media.', 'error');
      }
    });
  }

  // Active items
  activeReviewForEdit: Review | null = null;

  // Review submission state
  newReview = {
    rating: 5,
    comment: '',
    invoiceNumber: '',
    uploadedInvoiceName: ''
  };
  selectedInvoiceFile: string | null = null;

  // OTP Validation state
  simulatedOtpCode = '';
  pendingReviewPayload: any = null;
  otpInput = '';
  otpError = false;

  currentUser: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private companyService: CompanyService
  ) {
    this.currentUser = this.authService.currentUser;
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (id) {
        this.fetchCompany(id);
      } else {
        this.loading = false;
      }
    });
  }

  fetchCompany(id: number) {
    this.loading = true;
    this.companyService.getCompanyById(id).subscribe({
      next: (data) => {
        console.log('Fetched Company details from API:', data);
        this.company = data;
        this.loading = false;
        this.editMedia = {
          promoVideo: data.promoVideo || '',
          beforeImage: data.beforeImage || '',
          afterImage: data.afterImage || '',
          youtube: data.youtube || '',
          instagram: data.instagram || '',
          facebook: data.facebook || '',
          whatsapp: data.whatsapp || ''
        };
      },
      error: () => {
        this.showToast('Failed to load company details.', 'error');
        this.loading = false;
      }
    });
  }

  goBack() {
    this.router.navigate(['/']);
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

  getBreakdownPercentage(rating: number): number {
    if (!this.company || !this.company.reviews || this.company.reviews.length === 0) return 0;
    const count = this.company.reviews.filter(r => r.rating === rating).length;
    return Math.round((count / this.company.reviews.length) * 100);
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    const id = this.toastIdCounter++;
    this.toasts.push({ id, message, type });
    
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 4000);
  }

  openAuthModal() {
    this.isAuthModalOpen = true;
  }

  closeAuthModal() {
    this.isAuthModalOpen = false;
    if (this.company?.id) {
      this.fetchCompany(this.company.id);
    }
  }

  onAuthSuccess() {
    this.showToast('Successfully logged in!');
    if (this.company?.id) {
      this.fetchCompany(this.company.id);
    }
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => {
        this.showToast('Successfully logged out.');
        if (this.company?.id) {
          this.fetchCompany(this.company.id);
        }
      }
    });
  }

  openProfileModal() {
    this.isProfileModalOpen = true;
  }

  closeProfileModal() {
    this.isProfileModalOpen = false;
  }

  onProfileUpdated(message: string) {
    this.showToast(message, 'success');
    if (this.company?.id) {
      this.fetchCompany(this.company.id);
    }
  }

  // Write Review
  setFormRating(stars: number) {
    this.newReview.rating = stars;
  }

  addCommentTag(tag: string) {
    if (this.newReview.comment) {
      this.newReview.comment += ', ' + tag;
    } else {
      this.newReview.comment = tag;
    }
  }

  onInvoiceSelected(event: any) {
    const files = event.target.files;
    if (files && files.length > 0) {
      this.selectedInvoiceFile = files[0].name;
      this.newReview.uploadedInvoiceName = files[0].name;
      this.showToast(`Invoice attached: ${files[0].name}`);
    }
  }

  removeInvoice() {
    this.selectedInvoiceFile = null;
    this.newReview.uploadedInvoiceName = '';
  }

  hasAlreadyReviewed(): boolean {
    if (!this.company || !this.company.reviews || !this.currentUser()) return false;
    const email = this.currentUser()?.email?.toLowerCase().trim();
    const name = this.currentUser()?.name?.toLowerCase().trim();
    const id = this.currentUser()?.id;

    return this.company.reviews.some(r => 
      (r.email && r.email.toLowerCase().trim() === email) ||
      (r.reviewerName && r.reviewerName.toLowerCase().trim() === name) ||
      (r.reviewerId === id)
    );
  }

  submitNewReview(event: Event) {
    event.preventDefault();
    if (!this.company) return;

    if (this.hasAlreadyReviewed()) {
      this.showToast('You have already submitted a review for this company.', 'error');
      return;
    }

    this.pendingReviewPayload = {
      rating: this.newReview.rating,
      comment: this.newReview.comment,
      invoiceNumber: this.newReview.invoiceNumber,
      uploadedInvoiceName: this.selectedInvoiceFile
    };

    // Simulated 4-digit code
    this.simulatedOtpCode = Math.floor(1000 + Math.random() * 9000).toString();
    this.otpInput = '';
    this.otpError = false;
    
    this.showToast(`[Security Code] Check your inbox: OTP is ${this.simulatedOtpCode}`);
    this.isOtpModalOpen = true;
  }

  confirmOtp() {
    if (this.otpInput.trim() !== this.simulatedOtpCode) {
      this.otpError = true;
      return;
    }

    if (!this.company?.id) return;

    this.companyService.addReview(this.company.id, this.pendingReviewPayload).subscribe({
      next: () => {
        this.showToast('Review submitted successfully!');
        this.isOtpModalOpen = false;
        this.resetReviewForm();
        this.fetchCompany(this.company!.id!);
      },
      error: (err) => {
        const errorMsg = err.error?.error || 'Failed to submit review.';
        this.showToast(errorMsg, 'error');
        this.isOtpModalOpen = false;
      }
    });
  }

  resetReviewForm() {
    this.newReview = {
      rating: 5,
      comment: '',
      invoiceNumber: '',
      uploadedInvoiceName: ''
    };
    this.selectedInvoiceFile = null;
  }

  // Moderation
  handleFlagReview(review: Review) {
    if (!review.id) return;
    this.companyService.flagReview(review.id).subscribe({
      next: () => {
        this.showToast('Review flagged.');
        if (this.company?.id) this.fetchCompany(this.company.id);
      },
      error: () => this.showToast('Could not flag review.', 'error')
    });
  }

  handleVerifyReview(review: Review) {
    if (!review.id) return;
    this.companyService.verifyReview(review.id).subscribe({
      next: () => {
        this.showToast('Review verification approved!');
        if (this.company?.id) this.fetchCompany(this.company.id);
      },
      error: () => this.showToast('Could not verify review.', 'error')
    });
  }

  handleDeleteReview(review: Review) {
    if (!review.id || !confirm('Are you sure you want to delete this review?')) return;
    this.companyService.deleteReview(review.id).subscribe({
      next: () => {
        this.showToast('Review deleted successfully.');
        if (this.company?.id) this.fetchCompany(this.company.id);
      },
      error: () => this.showToast('Could not delete review.', 'error')
    });
  }

  openAdminEditReview(review: Review) {
    this.activeReviewForEdit = review;
    this.isEditReviewModalOpen = true;
  }

  closeAdminEditReview() {
    this.isEditReviewModalOpen = false;
    this.activeReviewForEdit = null;
  }

  onReviewEditSuccess() {
    if (this.company?.id) {
      this.fetchCompany(this.company.id);
    }
  }
}

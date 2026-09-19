import { Component, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { CompanyService, InteriorDesignCompany, Review } from '../services/company.service';
import { ImageCompressorService } from '../services/image-compressor.service';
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
    <div class="app-container">
      <!-- TOP NAV / NAVBAR -->
      <header class="main-navbar">
        <a class="nav-logo" (click)="goBack()">
          <div class="nav-logo-icon">
            <i class="fa-solid fa-house"></i>
          </div>
          <span class="nav-logo-text">Design My Interior</span>
        </a>

        <div class="nav-actions">
          <button class="btn-back-search" (click)="goBack()">
            <i class="fa-solid fa-arrow-left"></i> Back to Search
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

      <!-- MAIN LAYOUT -->
      <div *ngIf="loading" class="empty-state" style="margin: auto;">
        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 2.5rem; color: var(--text-primary);"></i>
        <h3>Loading Company Details...</h3>
      </div>

      <div *ngIf="!loading && !company" class="empty-state" style="margin: auto;">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <h3>Company Not Found</h3>
        <p>The company you are trying to view does not exist or has been removed.</p>
        <button class="btn btn-primary" (click)="goBack()">Go Back Home</button>
      </div>

      <main *ngIf="!loading && company" class="details-page-container" style="flex-grow: 1; padding: 3rem 4rem 4rem 4rem;">

        <!-- Showcase Media Manager (Owner Only Inline Editor) -->
        <div *ngIf="isOwner()" style="background: #ffffff; border: 1px solid var(--card-border); border-radius: 12px; padding: 2rem; margin-bottom: 2rem; box-shadow: var(--shadow-premium);">
          <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 500; color: var(--text-primary); margin: 0 0 1rem 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
            <i class="fa-solid fa-pen-to-square"></i> Edit Your Showcase Media & Links
          </h3>
          <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0 0 1.25rem 0;">
            As the owner of <strong>{{ company.name }}</strong>, you can configure your video showcase link, project reveal images, and social links directly here on your profile page.
          </p>

          <form (submit)="saveShowcaseMedia($event)" style="display: flex; flex-direction: column; gap: 1.25rem;">
            <!-- Video & Whatsapp -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem;">
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Promo Video Link (Direct MP4 URL)</label>
                <input type="text" [(ngModel)]="editMedia.promoVideo" name="promoVideo" placeholder="e.g. https://domain.com/video.mp4" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">WhatsApp Link</label>
                <input type="text" [(ngModel)]="editMedia.whatsapp" name="whatsapp" placeholder="e.g. https://wa.me/919876543210" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
            </div>

            <!-- Description / Marketing Highlights -->
            <div class="form-group" style="margin: 0;">
              <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Studio Description & Design Expertise (Marketing Highlights)</label>
              <textarea [(ngModel)]="editMedia.description" name="description" placeholder="Describe what your company does, carpentry standards, spatial planning expertise, preferred styles (modern, classical, luxury), etc..." rows="3" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary); font-family: inherit; font-size: 0.85rem; box-sizing: border-box;"></textarea>
            </div>

            <!-- Social Links -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem;">
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">YouTube Link</label>
                <input type="text" [(ngModel)]="editMedia.youtube" name="youtube" placeholder="https://youtube.com/..." style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Instagram Link</label>
                <input type="text" [(ngModel)]="editMedia.instagram" name="instagram" placeholder="https://instagram.com/..." style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Facebook Link</label>
                <input type="text" [(ngModel)]="editMedia.facebook" name="facebook" placeholder="https://facebook.com/..." style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
            </div>

            <!-- Extra Video Links -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem;">
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Extra Tour/Reel Video 1 Link</label>
                <input type="text" [(ngModel)]="editMedia.extraVideo1" name="extraVideo1" placeholder="e.g. YouTube, Instagram or Facebook URL" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Extra Tour/Reel Video 2 Link</label>
                <input type="text" [(ngModel)]="editMedia.extraVideo2" name="extraVideo2" placeholder="e.g. YouTube, Instagram or Facebook URL" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary); display: block; margin-bottom: 0.35rem;">Extra Tour/Reel Video 3 Link</label>
                <input type="text" [(ngModel)]="editMedia.extraVideo3" name="extraVideo3" placeholder="e.g. YouTube, Instagram or Facebook URL" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); color: var(--text-primary);">
              </div>
            </div>

            <!-- Showcase Images Upload -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 0.25rem;">
              <!-- Before image upload -->
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Before Renovation Showcase Image</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.85rem; border-radius: 6px; text-align: center; cursor: pointer; background: #ffffff; position: relative; min-height: 100px; display: flex; flex-direction: column; align-items: center; justify-content: center; transition: var(--transition-smooth);">
                  <i class="fa-solid fa-image" style="font-size: 1.35rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload Before Image</p>
                  <input type="file" accept="image/*" (change)="onDetailBeforeSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingDetailBefore" style="margin-top: 0.5rem; font-size: 0.74rem; color: #926017; display: flex; align-items: center; gap: 0.35rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="editMedia.beforeImage && !isCompressingDetailBefore" style="margin-top: 0.75rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; background: var(--card-bg); padding: 0.25rem 0.5rem; border-radius: 4px; border: 1px solid var(--card-border);">
                      <img [src]="editMedia.beforeImage" style="width: 44px; height: 44px; border-radius: 4px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; color: var(--success-color); font-weight: 600;">Selected</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 18px; height: 18px; font-size: 0.75rem; background: rgba(0,0,0,0.05);" (click)="removeDetailBefore(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div *ngIf="detailBeforeStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ detailBeforeStats.original }} → <strong>{{ detailBeforeStats.compressed }}</strong> (<span class="savings-highlight">{{ detailBeforeStats.savings }}% lighter</span>)</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- After image upload -->
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">After Design Showcase Image</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.85rem; border-radius: 6px; text-align: center; cursor: pointer; background: #ffffff; position: relative; min-height: 100px; display: flex; flex-direction: column; align-items: center; justify-content: center; transition: var(--transition-smooth);">
                  <i class="fa-solid fa-image" style="font-size: 1.35rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload After Image</p>
                  <input type="file" accept="image/*" (change)="onDetailAfterSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingDetailAfter" style="margin-top: 0.5rem; font-size: 0.74rem; color: #926017; display: flex; align-items: center; gap: 0.35rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="editMedia.afterImage && !isCompressingDetailAfter" style="margin-top: 0.75rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; background: var(--card-bg); padding: 0.25rem 0.5rem; border-radius: 4px; border: 1px solid var(--card-border);">
                      <img [src]="editMedia.afterImage" style="width: 44px; height: 44px; border-radius: 4px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; color: var(--success-color); font-weight: 600;">Selected</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 18px; height: 18px; font-size: 0.75rem; background: rgba(0,0,0,0.05);" (click)="removeDetailAfter(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div *ngIf="detailAfterStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ detailAfterStats.original }} → <strong>{{ detailAfterStats.compressed }}</strong> (<span class="savings-highlight">{{ detailAfterStats.savings }}% lighter</span>)</span>
                    </div>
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
        <div class="details-hero-card" style="border: 1px solid var(--card-border); background-color: #ffffff;">
          <!-- Logo -->
          <div style="width: 100px; height: 100px; border-radius: 12px; overflow: hidden; background: #ffffff; border: 1px solid var(--card-border); display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-premium); flex-shrink: 0;">
            <img *ngIf="company.logo" [src]="company.logo" style="width: 100%; height: 100%; object-fit: cover;">
            <span *ngIf="!company.logo" style="font-family: 'Cormorant Garamond', serif; font-size: 2.5rem; font-weight: 700; color: var(--text-primary);">
              {{ company.name.substring(0, 2).toUpperCase() }}
            </span>
          </div>

          <!-- Name, Location Badges, Contact Links -->
          <div style="flex-grow: 1; display: flex; flex-direction: column; gap: 0.5rem;">
            <h2 style="font-family: 'Cormorant Garamond', serif; font-size: 2.2rem; font-weight: 500; color: var(--text-primary); margin: 0; letter-spacing: -0.01em;">
              {{ company.name }}
            </h2>
            <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
              <span class="badge badge-accent">{{ company.location }}</span>
              <span class="badge">{{ company.city }}</span>
              <span class="badge">{{ company.state }}</span>
            </div>
            
            <div style="display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: 0.5rem; font-size: 0.8rem; color: var(--text-secondary);">
              <span *ngIf="company.localStreet" style="display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-map-location-dot" style="color: var(--text-primary); width: 14px;"></i> {{ company.localStreet }}
              </span>
              <span style="display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-phone" style="color: var(--text-primary); width: 14px;"></i> {{ company.contactNumber }}
              </span>
              <span *ngIf="company.email" style="display: flex; align-items: center; gap: 0.35rem;">
                <i class="fa-solid fa-envelope" style="color: var(--text-primary); width: 14px;"></i> {{ company.email }}
              </span>
            </div>

            <!-- Marketing Description / Expertise Highlight -->
            <div *ngIf="company.description" 
                 style="margin-top: 1rem; padding: 1rem; border-radius: 8px; background: rgba(197, 168, 128, 0.08); border-left: 3px solid var(--accent-gold); font-size: 0.85rem; line-height: 1.5; color: var(--text-primary);">
              <strong>About Our Studio:</strong> {{ company.description }}
            </div>
          </div>

          <!-- Portfolio CTA & Social Channels -->
          <div style="display: flex; flex-direction: column; gap: 1.25rem; min-width: 200px;">
            <button class="btn btn-primary" 
                    style="background: var(--text-primary); border-radius: 9999px; gap: 0.5rem; justify-content: center; font-size: 0.85rem; padding: 0.75rem 1.5rem; width: 100%; box-shadow: 0 4px 12px rgba(0,0,0,0.06); transition: var(--transition-smooth);"
                    (click)="goToPortfolio()">
              <i class="fa-solid fa-images"></i> View Showcase Portfolio
            </button>
            
            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
              <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); letter-spacing: 0.05em;">Social Channels</span>
              <div class="social-links-row" style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
                <a *ngIf="company.youtube" [href]="company.youtube" target="_blank" class="social-link-btn youtube" title="YouTube">
                  <i class="fa-brands fa-youtube"></i>
                </a>
                <a *ngIf="company.instagram" [href]="company.instagram" target="_blank" class="social-link-btn instagram" title="Instagram">
                  <i class="fa-brands fa-instagram"></i>
                </a>
                <a *ngIf="company.facebook" [href]="company.facebook" target="_blank" class="social-link-btn facebook" title="Facebook">
                  <i class="fa-brands fa-facebook"></i>
                </a>
                <a *ngIf="company.whatsapp" [href]="company.whatsapp" target="_blank" class="social-link-btn whatsapp" title="WhatsApp">
                  <i class="fa-brands fa-whatsapp"></i>
                </a>
                <span *ngIf="!company.youtube && !company.instagram && !company.facebook && !company.whatsapp" style="font-size: 0.8rem; color: var(--text-secondary); font-style: italic;">
                  None provided
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- SECTION: Promo Video Showcase -->
        <div *ngIf="company.promoVideo" style="display: flex; flex-direction: column; gap: 1.25rem; background: #ffffff; border: 1px solid var(--card-border); border-radius: 12px; padding: 2rem; box-shadow: var(--shadow-premium);">
          <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; font-weight: 500; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
            <i class="fa-solid fa-circle-play"></i> Video Showcase: Meet Our Design Team
          </h3>
          <div style="position: relative; width: 100%; max-width: 800px; margin: 0 auto; aspect-ratio: 16/9; border-radius: 12px; overflow: hidden; border: 1px solid var(--card-border); background: #000; box-shadow: var(--shadow-premium);">
            <video [src]="company.promoVideo" 
                   controls 
                   preload="metadata" 
                   style="width: 100%; height: 100%; object-fit: cover;" 
                   poster="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&h=450&q=80">
            </video>
          </div>

          <!-- Horizontal Scrollable Playlist -->
          <div *ngIf="company.extraVideo1 || company.extraVideo2 || company.extraVideo3" style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1rem; border-top: 1px solid var(--card-border); padding-top: 1.25rem; max-width: 800px; margin-left: auto; margin-right: auto; width: 100%;">
            <h4 style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-secondary); margin: 0; font-weight: 700;">Explore More Tours & Reels</h4>
            <div style="overflow-x: auto; display: flex; gap: 1rem; padding-bottom: 0.75rem; scrollbar-width: thin;" class="horizontal-scroll-playlist">
              
              <!-- Thumbnail 1 -->
              <a *ngIf="company.extraVideo1" [href]="company.extraVideo1" target="_blank" class="playlist-item" style="flex: 1 1 calc(33.333% - 1rem); min-width: 180px; max-width: 255px; display: flex; flex-direction: column; text-decoration: none; border-radius: 6px; overflow: hidden; border: 1px solid var(--card-border); transition: all 0.2s ease;">
                <div style="position: relative; aspect-ratio: 16/9; background: #000; overflow: hidden; display: block; line-height: 0;">
                  <img [src]="getVideoThumbnail(company.extraVideo1)" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.8; transition: opacity 0.25s ease;" class="play-thumb">
                  <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.15);">
                    <div style="width: 32px; height: 32px; border-radius: 50%; background: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.25); transition: all 0.2s ease;" class="play-icon-sm">
                      <i [class]="getVideoIcon(company.extraVideo1)" style="color: var(--text-primary); font-size: 0.85rem;"></i>
                    </div>
                  </div>
                </div>
                <div style="padding: 0.45rem 0.65rem; background: var(--bg-neutral); border-top: 1px solid var(--card-border);">
                  <span style="font-size: 0.75rem; color: var(--text-primary); font-weight: 600; display: block; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">
                    Live Tour 1
                  </span>
                </div>
              </a>

              <!-- Thumbnail 2 -->
              <a *ngIf="company.extraVideo2" [href]="company.extraVideo2" target="_blank" class="playlist-item" style="flex: 1 1 calc(33.333% - 1rem); min-width: 180px; max-width: 255px; display: flex; flex-direction: column; text-decoration: none; border-radius: 6px; overflow: hidden; border: 1px solid var(--card-border); transition: all 0.2s ease;">
                <div style="position: relative; aspect-ratio: 16/9; background: #000; overflow: hidden; display: block; line-height: 0;">
                  <img [src]="getVideoThumbnail(company.extraVideo2)" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.8; transition: opacity 0.25s ease;" class="play-thumb">
                  <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.15);">
                    <div style="width: 32px; height: 32px; border-radius: 50%; background: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.25); transition: all 0.2s ease;" class="play-icon-sm">
                      <i [class]="getVideoIcon(company.extraVideo2)" style="color: var(--text-primary); font-size: 0.85rem;"></i>
                    </div>
                  </div>
                </div>
                <div style="padding: 0.45rem 0.65rem; background: var(--bg-neutral); border-top: 1px solid var(--card-border);">
                  <span style="font-size: 0.75rem; color: var(--text-primary); font-weight: 600; display: block; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">
                    Live Tour 2
                  </span>
                </div>
              </a>

              <!-- Thumbnail 3 -->
              <a *ngIf="company.extraVideo3" [href]="company.extraVideo3" target="_blank" class="playlist-item" style="flex: 1 1 calc(33.333% - 1rem); min-width: 180px; max-width: 255px; display: flex; flex-direction: column; text-decoration: none; border-radius: 6px; overflow: hidden; border: 1px solid var(--card-border); transition: all 0.2s ease;">
                <div style="position: relative; aspect-ratio: 16/9; background: #000; overflow: hidden; display: block; line-height: 0;">
                  <img [src]="getVideoThumbnail(company.extraVideo3)" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.8; transition: opacity 0.25s ease;" class="play-thumb">
                  <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.15);">
                    <div style="width: 32px; height: 32px; border-radius: 50%; background: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.25); transition: all 0.2s ease;" class="play-icon-sm">
                      <i [class]="getVideoIcon(company.extraVideo3)" style="color: var(--text-primary); font-size: 0.85rem;"></i>
                    </div>
                  </div>
                </div>
                <div style="padding: 0.45rem 0.65rem; background: var(--bg-neutral); border-top: 1px solid var(--card-border);">
                  <span style="font-size: 0.75rem; color: var(--text-primary); font-weight: 600; display: block; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">
                    Live Tour 3
                  </span>
                </div>
              </a>

            </div>
          </div>
        </div>

        <!-- SECTION 2: Project Reveal Slider & Ratings Breakdown -->
        <div class="details-grid-two-col">
          
          <!-- Project Reveal Slider -->
          <div *ngIf="company.beforeImage && company.afterImage" style="display: flex; flex-direction: column; gap: 1rem; background: #ffffff; border: 1px solid var(--card-border); border-radius: 12px; padding: 2rem; box-shadow: var(--shadow-premium);">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; font-weight: 500; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
              <i class="fa-solid fa-wand-magic-sparkles"></i> Project Reveal: Before vs. After
            </h3>
            <div class="before-after-slider" style="border-radius: 12px;">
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
          </div>

          <!-- Ratings Summary & Breakdown -->
          <div style="display: flex; flex-direction: column; gap: 1.25rem; background: #ffffff; border: 1px solid var(--card-border); border-radius: 12px; padding: 2rem; box-shadow: var(--shadow-premium);">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; font-weight: 500; color: var(--text-primary); margin: 0; display: flex; align-items: center; gap: 0.5rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
              <i class="fa-solid fa-star-half-stroke"></i> Customer Ratings Summary
            </h3>
            
            <div style="display: flex; gap: 2rem; align-items: center; flex-wrap: wrap;">
              <!-- Overall rating card -->
              <div class="detail-rating-card" style="padding: 1.5rem; width: 130px; border-radius: 12px; flex-shrink: 0; background: #ffffff; border-color: var(--card-border);">
                <div class="large-rating-num">{{ company.averageRating || '0.0' }}</div>
                <div class="stars-container" style="font-size: 0.75rem;">
                  <ng-container *ngFor="let type of getStarsArray(company.averageRating || 0)">
                    <i class="fa-solid fa-star" *ngIf="type === 1"></i>
                    <i class="fa-solid fa-star-half-stroke" *ngIf="type === 0.5"></i>
                    <i class="fa-regular fa-star" *ngIf="type === 0"></i>
                  </ng-container>
                </div>
                <div class="rating-count-text" style="font-size: 0.75rem; margin-top: 0.25rem;">{{ company.reviewCount }} {{ company.reviewCount === 1 ? 'review' : 'reviews' }}</div>
              </div>

              <!-- Breakdown list -->
              <div class="breakdown-list" style="flex-grow: 1; min-width: 150px;">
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
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: auto; font-size: 0.75rem; color: var(--success-color); background: rgba(95,122,104,0.05); padding: 0.75rem; border-radius: 6px; border: 1px solid rgba(95,122,104,0.15);">
              <i class="fa-solid fa-circle-check"></i>
              <span>All ratings and reviews on this page are verified genuine client transactions.</span>
            </div>
          </div>

        </div>

        <!-- SECTION 3: Reviews Area (Reviews Timeline & Write Review Form) -->
        <div class="reviews-section-layout">
          
          <!-- Section 1: Reviews Timeline -->
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.75rem; font-weight: 500; color: var(--text-primary); border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              <i class="fa-solid fa-comments"></i> Reviews Timeline
            </h3>

            <div *ngIf="!company.reviews || company.reviews.length === 0" class="empty-state" style="padding: 3rem 2rem; background: #ffffff; border-radius: 12px; border: 1px dashed var(--card-border); max-width: 100%;">
              <i class="fa-regular fa-comment-dots" style="font-size: 2.25rem;"></i>
              <h4 style="margin-top: 0.5rem;">No Reviews Yet</h4>
              <p>Be the first reviewer to submit your verified invoice and feedback!</p>
            </div>

            <div class="reviews-list-container" *ngIf="company.reviews && company.reviews.length > 0">
              <div class="review-item" *ngFor="let rev of company.reviews" [class.flagged-suspicious]="rev.status === 'FLAGGED'" style="background: #ffffff; border-color: var(--card-border); border-radius: 12px; padding: 1.25rem;">
                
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
                          [style.borderColor]="rev.verified ? 'rgba(95,122,104,0.3)' : (rev.status === 'FLAGGED' ? 'rgba(153,27,27,0.3)' : 'rgba(217,119,6,0.3)')"
                          [style.background]="rev.verified ? 'rgba(95,122,104,0.03)' : (rev.status === 'FLAGGED' ? 'rgba(153,27,27,0.03)' : 'rgba(217,119,6,0.03)')">
                      <i class="fa-solid" [class.fa-shield-halved]="rev.verified" [class.fa-circle-exclamation]="!rev.verified"></i>
                      {{ rev.status }}
                    </span>
                  </div>
                </div>

                <div style="display: flex; align-items: center; gap: 0.5rem; margin-top: 0.25rem;">
                  <div class="stars-container" style="font-size: 0.75rem;">
                    <i class="fa-solid fa-star" *ngFor="let s of [1, 2, 3, 4, 5]" [style.color]="rev.rating >= s ? '#D97706' : '#e7e5e4'"></i>
                  </div>
                  <span style="font-size: 0.75rem; font-weight: 700;">{{ rev.rating }}.0 ★</span>
                </div>

                <p class="review-comment" style="margin-top: 0.5rem; color: var(--text-primary); font-style: normal; line-height: 1.45;">
                  {{ rev.status === 'FLAGGED' ? '[Warning: This review has been flagged as suspicious by moderation filters or multiple community flags]' : rev.comment }}
                </p>

                <!-- Invoice Details (Reviewer/Admin Only) -->
                <div *ngIf="rev.invoiceNumber || rev.uploadedInvoiceName" 
                     style="margin-top: 0.5rem; font-size: 0.75rem; color: var(--text-secondary); background: rgba(0,0,0,0.01); padding: 0.5rem; border-radius: 6px; border: 1px solid var(--card-border); display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;">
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
                  <button class="btn btn-secondary" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 6px; border-color: rgba(153,27,27,0.2); color: var(--error-color); background: rgba(153,27,27,0.02);" (click)="handleDeleteReview(rev)">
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
            <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.75rem; font-weight: 500; color: var(--text-primary); border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              <i class="fa-solid fa-pen-clip"></i> Write a Genuine Review
            </h3>

            <!-- Guard: Guest State -->
            <div *ngIf="!currentUser()" class="empty-state" style="padding: 2rem 1.5rem; background: #ffffff; border-radius: 12px; border: 1px solid var(--card-border); max-width: 100%;">
              <p style="font-size: 0.9rem; color: var(--text-primary); font-weight: 600; margin-bottom: 0.5rem;">
                Are you a client of {{ company.name }}?
              </p>
              <p style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 1.25rem; line-height: 1.4;">
                To submit ratings and upload invoices, you must register or log in with a Reviewer profile.
              </p>
              <button class="btn btn-primary" (click)="openAuthModal()">Login / Sign Up to Review</button>
            </div>

            <!-- Guard: Logged-in Role-based States -->
            <div *ngIf="currentUser() as user" [ngSwitch]="user.role">
              <div *ngSwitchCase="'COMPANY'" class="empty-state" style="padding: 2rem 1.5rem; background: #ffffff; border-radius: 12px; border: 1px solid var(--card-border); max-width: 100%;">
                <i class="fa-solid fa-building-circle-exclamation" style="font-size: 1.75rem; color: var(--text-secondary);"></i>
                <h4 style="margin-top: 0.5rem;">Company Account</h4>
                <p style="font-size: 0.8rem; line-height: 1.4;">Interior design company accounts cannot write ratings or reviews. Log in as a Reviewer to publish feedback.</p>
              </div>

              <div *ngSwitchCase="'ADMIN'" class="empty-state" style="padding: 2rem 1.5rem; background: #ffffff; border-radius: 12px; border: 1px solid var(--card-border); max-width: 100%;">
                <i class="fa-solid fa-user-shield" style="font-size: 1.75rem; color: var(--text-secondary);"></i>
                <h4 style="margin-top: 0.5rem;">Administrator</h4>
                <p style="font-size: 0.8rem; line-height: 1.4;">Admins do not post direct customer reviews. Please log in with a Reviewer profile to test write features.</p>
              </div>

              <!-- Active Form for Reviewer role -->
              <div *ngSwitchCase="'REVIEWER'">
                
                <!-- Monthly Review Cooldown Active -->
                <div *ngIf="hasAlreadyReviewed()" class="empty-state" style="padding: 2rem 1.5rem; background: #ffffff; border-radius: 12px; border: 1px solid var(--card-border); max-width: 100%;">
                  <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(197, 168, 128, 0.15); border: 1px solid rgba(197, 168, 128, 0.35); display: flex; align-items: center; justify-content: center; margin: 0 auto 0.75rem auto; color: #926017; font-size: 1.35rem;">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                  </div>
                  <h4 style="margin: 0; color: var(--text-primary); font-size: 1.15rem;">Review Cooldown Active</h4>
                  <p style="font-size: 0.83rem; line-height: 1.5; color: var(--text-secondary); max-width: 420px; margin: 0.5rem auto 0 auto;">
                    You have already submitted a review for this company within the last 30 days. Each registered email is permitted 1 review per company per month to ensure fair, authentic feedback.
                  </p>
                  <div style="margin-top: 1rem; padding: 0.5rem 1rem; border-radius: 20px; background: rgba(197, 168, 128, 0.12); border: 1px solid rgba(197, 168, 128, 0.3); font-size: 0.78rem; color: #855310; display: inline-flex; align-items: center; gap: 0.5rem;">
                    <i class="fa-regular fa-calendar-check"></i>
                    <span>Next review available on <strong>{{ getNextReviewEligibleDate() }}</strong> (in {{ getCooldownDaysRemaining() }} day{{ getCooldownDaysRemaining() === 1 ? '' : 's' }})</span>
                  </div>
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
                      <button type="button" class="hero-pill" (click)="addCommentTag('Premium carpentry')">+ carpentry</button>
                      <button type="button" class="hero-pill" (click)="addCommentTag('Finished on-time')">+ on-time</button>
                      <button type="button" class="hero-pill" (click)="addCommentTag('Great space utilization')">+ design</button>
                      <button type="button" class="hero-pill" (click)="addCommentTag('Transparent billing')">+ cost-effective</button>
                    </div>
                  </div>

                  <!-- Frequency & Policy Notice -->
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: var(--text-secondary); background: rgba(197, 168, 128, 0.08); border: 1px solid rgba(197, 168, 128, 0.25); padding: 0.65rem 0.85rem; border-radius: 8px;">
                    <i class="fa-solid fa-clock-rotate-left" style="color: #926017; font-size: 0.9rem; flex-shrink: 0;"></i>
                    <span>Review Frequency: One review per company permitted every 30 days per registered email address.</span>
                  </div>

                  <button type="submit" class="btn btn-primary" style="justify-content: center; padding: 0.75rem; border-radius: 9999px;">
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
      <div class="modal-content" style="max-width: 400px; border-radius: 12px;" (click)="$event.stopPropagation()">
        <div class="modal-header" style="background: #ffffff;">
          <h3>Verify Your Identity</h3>
          <button class="close-btn" (click)="isOtpModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body" style="text-align: center; gap: 1.25rem; background: #ffffff;">
          <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.5;">
            We have simulated sending a 4-digit verification code to your email. Please enter it below to complete your review.
          </p>
          <div class="form-group" style="align-items: center;">
            <input type="text" 
                   [(ngModel)]="otpInput" 
                   placeholder="e.g. 1234" 
                   maxlength="4" 
                   style="width: 150px; text-align: center; font-size: 1.5rem; letter-spacing: 0.4rem; font-weight: 700; padding: 0.5rem; border-radius: 6px;">
          </div>
          <div *ngIf="otpError" class="form-warning" style="justify-content: center; align-items: center;">
            <i class="fa-solid fa-circle-exclamation"></i> Invalid verification code. Try again.
          </div>
        </div>
        <div class="modal-footer" style="justify-content: center; width: 100%; background: #ffffff;">
          <button class="btn btn-primary" style="width: 100%; justify-content: center; border-radius: 9999px;" (click)="confirmOtp()">Verify & Submit</button>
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
    whatsapp: '',
    description: '',
    extraVideo1: '',
    extraVideo2: '',
    extraVideo3: ''
  };

  isOwner(): boolean {
    const user = this.authService.currentUser();
    return user?.role === 'COMPANY' && this.company?.email?.toLowerCase() === user?.email?.toLowerCase();
  }

  async onDetailBeforeSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.isCompressingDetailBefore = true;
      try {
        const result = await this.imageCompressor.compressFile(file, {
          maxWidth: 1280,
          maxHeight: 800,
          quality: 0.82
        });
        this.editMedia.beforeImage = result.dataUrl;
        this.detailBeforeStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading detail before image', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.editMedia.beforeImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingDetailBefore = false;
      }
    }
  }

  removeDetailBefore() {
    this.editMedia.beforeImage = '';
    this.detailBeforeStats = undefined;
  }

  async onDetailAfterSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.isCompressingDetailAfter = true;
      try {
        const result = await this.imageCompressor.compressFile(file, {
          maxWidth: 1280,
          maxHeight: 800,
          quality: 0.82
        });
        this.editMedia.afterImage = result.dataUrl;
        this.detailAfterStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading detail after image', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.editMedia.afterImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingDetailAfter = false;
      }
    }
  }

  removeDetailAfter() {
    this.editMedia.afterImage = '';
    this.detailAfterStats = undefined;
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
        whatsapp: this.company.whatsapp || '',
        description: this.company.description || '',
        extraVideo1: this.company.extraVideo1 || '',
        extraVideo2: this.company.extraVideo2 || '',
        extraVideo3: this.company.extraVideo3 || ''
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
      promoVideo: this.editMedia.promoVideo,
      description: this.editMedia.description,
      extraVideo1: this.editMedia.extraVideo1,
      extraVideo2: this.editMedia.extraVideo2,
      extraVideo3: this.editMedia.extraVideo3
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

  detailBeforeStats?: { original: string; compressed: string; savings: number };
  detailAfterStats?: { original: string; compressed: string; savings: number };
  isCompressingDetailBefore = false;
  isCompressingDetailAfter = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private companyService: CompanyService,
    private imageCompressor: ImageCompressorService
  ) {
    this.currentUser = this.authService.currentUser;

    // Reactively redirect to landing page if user becomes unauthenticated
    effect(() => {
      const user = this.authService.currentUser();
      const token = localStorage.getItem('token');
      if (!user && !token) {
        this.router.navigate(['/']);
      }
    });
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
          whatsapp: data.whatsapp || '',
          description: data.description || '',
          extraVideo1: data.extraVideo1 || '',
          extraVideo2: data.extraVideo2 || '',
          extraVideo3: data.extraVideo3 || ''
        };
      },
      error: () => {
        this.showToast('Failed to load company details.', 'error');
        this.loading = false;
      }
    });
  }

  getVideoThumbnail(url?: string): string {
    if (!url) return 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=400&h=250&q=80';
    
    // YouTube
    const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/ ]{11})/i);
    if (ytMatch && ytMatch[1]) {
      return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
    }
    
    // Instagram
    if (url.includes('instagram.com')) {
      return 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=400&h=250&q=80';
    }
    
    // Facebook
    if (url.includes('facebook.com')) {
      return 'https://images.unsplash.com/photo-1617806118233-18e1db207f62?auto=format&fit=crop&w=400&h=250&q=80';
    }
    
    // Fallback
    return 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=400&h=250&q=80';
  }

  getVideoIcon(url?: string): string {
    if (!url) return 'fa-solid fa-play';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'fa-brands fa-youtube';
    if (url.includes('instagram.com')) return 'fa-brands fa-instagram';
    if (url.includes('facebook.com')) return 'fa-brands fa-facebook';
    return 'fa-solid fa-video';
  }

  goBack() {
    this.router.navigate(['/companies']);
  }

  goToPortfolio() {
    if (this.company?.id) {
      this.router.navigate(['/company', this.company.id, 'portfolio']);
    }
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

  getRecentReviewDate(): Date | null {
    if (!this.company?.reviews || !this.currentUser()) return null;
    const email = this.currentUser()?.email?.toLowerCase().trim();
    const id = this.currentUser()?.id;

    const userReviews = this.company.reviews.filter(r => 
      (r.email && r.email.toLowerCase().trim() === email) ||
      (r.reviewerId === id)
    );
    if (userReviews.length === 0) return null;

    const latestTimestamp = Math.max(...userReviews.map(r => {
      const t = typeof r.timestamp === 'string' ? parseInt(r.timestamp, 10) : Number(r.timestamp);
      return isNaN(t) ? 0 : t;
    }));
    if (!latestTimestamp) return null;
    return new Date(latestTimestamp);
  }

  isReviewCooldownActive(): boolean {
    const lastDate = this.getRecentReviewDate();
    if (!lastDate) return false;
    const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
    return (Date.now() - lastDate.getTime()) < ONE_MONTH_MS;
  }

  getNextReviewEligibleDate(): string {
    const lastDate = this.getRecentReviewDate();
    if (!lastDate) return '';
    const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
    const nextDate = new Date(lastDate.getTime() + ONE_MONTH_MS);
    return nextDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  getCooldownDaysRemaining(): number {
    const lastDate = this.getRecentReviewDate();
    if (!lastDate) return 0;
    const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
    const remainingMs = ONE_MONTH_MS - (Date.now() - lastDate.getTime());
    return Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  }

  hasAlreadyReviewed(): boolean {
    return this.isReviewCooldownActive();
  }

  submitNewReview(event: Event) {
    event.preventDefault();
    if (!this.company) return;

    if (this.hasAlreadyReviewed()) {
      this.showToast(`You have already reviewed this company recently. You can post another review on ${this.getNextReviewEligibleDate()}.`, 'error');
      return;
    }

    this.pendingReviewPayload = {
      rating: this.newReview.rating,
      comment: this.newReview.comment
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

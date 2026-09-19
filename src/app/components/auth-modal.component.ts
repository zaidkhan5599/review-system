import { Component, EventEmitter, Output, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { ImageCompressorService } from '../services/image-compressor.service';
import { PrivacyTermsModalComponent } from './privacy-terms-modal.component';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, PrivacyTermsModalComponent],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content auth-modal-content" [class.wide]="registerRole === 'company' && activeTab === 'register'" (click)="$event.stopPropagation()">
        
        <!-- CLASSIC EDITORIAL HEADER -->
        <div class="auth-header-classic">
          <div class="auth-brand-badge">
            <div class="auth-diamond-icon"><i class="fa-solid fa-house"></i></div>
            <span class="auth-brand-title">Design My Interior • Verified Directory</span>
          </div>

          <h2 class="auth-main-title">
            <span *ngIf="activeTab === 'login'">Welcome Back</span>
            <span *ngIf="activeTab === 'register' && registerRole === 'reviewer'">Join as Homeowner</span>
            <span *ngIf="activeTab === 'register' && registerRole === 'company'">Studio Registration</span>
            <span *ngIf="activeTab === 'otp-verify'">Verify Your Identity</span>
            <span *ngIf="activeTab === 'forgot-password'">Account Recovery</span>
            <span *ngIf="activeTab === 'reset-password'">Set New Password</span>
          </h2>

          <p class="auth-sub-title">
            <span *ngIf="activeTab === 'login'">Sign in to access your verified reviews, saved moodboards & quotation requests.</span>
            <span *ngIf="activeTab === 'register' && registerRole === 'reviewer'">Share genuine interior reviews, compare verified studios, and curate design boards.</span>
            <span *ngIf="activeTab === 'register' && registerRole === 'company'">Showcase design projects, showcase your portfolio, and receive direct client RFQs.</span>
            <span *ngIf="activeTab === 'otp-verify'">A 6-digit authentication code was sent to <strong>{{ otpEmail }}</strong>.</span>
            <span *ngIf="activeTab === 'forgot-password'">Enter your registered email to receive an instant one-time recovery password code.</span>
            <span *ngIf="activeTab === 'reset-password'">Enter your 6-digit reset code and choose a secure new account password.</span>
          </p>

          <button class="auth-close-btn" (click)="closeModal()" type="button" aria-label="Close dialog">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        
        <div class="modal-body" style="padding: 1.5rem 1.75rem;">
          <!-- Global Success and Error Banners -->
          <div *ngIf="successMessage" class="form-success" style="color: var(--success-color); font-size: 0.8rem; padding: 0.75rem 1rem; border: 1px solid rgba(95, 122, 104, 0.3); border-radius: 8px; background: rgba(95, 122, 104, 0.06); margin-bottom: 1rem; display: flex; align-items: flex-start; gap: 0.6rem;">
            <i class="fa-solid fa-circle-check" style="font-size: 1rem; margin-top: 0.1rem; flex-shrink: 0;"></i>
            <span>{{ successMessage }}</span>
          </div>
          
          <div *ngIf="errorMessage" class="form-warning" style="color: var(--error-color); font-size: 0.8rem; padding: 0.75rem 1rem; border: 1px solid rgba(153, 27, 27, 0.3); border-radius: 8px; background: rgba(153, 27, 27, 0.05); margin-bottom: 1rem; display: flex; align-items: flex-start; gap: 0.6rem;">
            <i class="fa-solid fa-circle-exclamation" style="font-size: 1rem; margin-top: 0.1rem; flex-shrink: 0;"></i>
            <span>{{ errorMessage }}</span>
          </div>

          <!-- Segmented Pill Tab Switcher -->
          <div class="auth-segmented-switch" *ngIf="activeTab === 'login' || activeTab === 'register'">
            <button type="button" class="auth-segment-btn" [class.active]="activeTab === 'login'" (click)="activeTab = 'login'; errorMessage = ''; successMessage = ''">
              <i class="fa-solid fa-arrow-right-to-bracket"></i>
              <span>Log In</span>
            </button>
            <button type="button" class="auth-segment-btn" [class.active]="activeTab === 'register'" (click)="activeTab = 'register'; errorMessage = ''; successMessage = ''">
              <i class="fa-solid fa-user-plus"></i>
              <span>Sign Up</span>
            </button>
          </div>

          <!-- ================= LOGIN FORM ================= -->
          <div *ngIf="activeTab === 'login'">
            <form (submit)="onLogin($event)" style="display: flex; flex-direction: column; gap: 1.1rem;">
              <div class="classic-form-group">
                <label class="classic-label" for="login-id">
                  <span>Email Address or Mobile</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <i class="fa-regular fa-envelope input-prefix-icon"></i>
                  <input type="text" id="login-id" name="identifier" [(ngModel)]="loginData.identifier" placeholder="e.g. reviewer@test.com or 9876543210" class="classic-input" required>
                </div>
              </div>

              <div class="classic-form-group">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.2rem;">
                  <label class="classic-label" for="login-pwd" style="margin: 0;">
                    <span>Password</span>
                    <span class="req-star">*</span>
                  </label>
                  <a (click)="activeTab = 'forgot-password'; errorMessage = ''; successMessage = ''" style="font-size: 0.75rem; color: #926017; cursor: pointer; text-decoration: underline; font-weight: 600;">
                    <i class="fa-solid fa-key" style="font-size: 0.68rem; margin-right: 0.2rem;"></i> Forgot Password?
                  </a>
                </div>
                <div class="classic-input-wrap has-suffix">
                  <i class="fa-solid fa-lock input-prefix-icon"></i>
                  <input [type]="showPassword ? 'text' : 'password'" id="login-pwd" name="password" [(ngModel)]="loginData.password" placeholder="••••••••" class="classic-input" required>
                  <button type="button" class="input-suffix-btn" (click)="showPassword = !showPassword" aria-label="Toggle password visibility">
                    <i class="fa-regular" [class.fa-eye]="!showPassword" [class.fa-eye-slash]="showPassword"></i>
                  </button>
                </div>
              </div>

              <button type="submit" class="auth-submit-btn">
                <span>Sign In to Your Account</span>
                <i class="fa-solid fa-arrow-right"></i>
              </button>

              <div class="auth-bottom-switch">
                <span>Don't have an account yet?</span>
                <a (click)="activeTab = 'register'; errorMessage = ''; successMessage = ''">Create an account</a>
              </div>
            </form>
          </div>

          <!-- ================= SIGNUP FORM ================= -->
          <div *ngIf="activeTab === 'register'">
            <!-- Role Selector Cards -->
            <div class="auth-role-cards">
              <div class="auth-role-card" [class.selected]="registerRole === 'reviewer'" (click)="registerRole = 'reviewer'">
                <div class="auth-role-icon">
                  <i class="fa-solid fa-user-pen"></i>
                </div>
                <div class="auth-role-text">
                  <span class="auth-role-name">Homeowner Profile</span>
                  <span class="auth-role-desc">Review studios & save boards</span>
                </div>
              </div>

              <div class="auth-role-card" [class.selected]="registerRole === 'company'" (click)="registerRole = 'company'">
                <div class="auth-role-icon">
                  <i class="fa-solid fa-compass-drafting"></i>
                </div>
                <div class="auth-role-text">
                  <span class="auth-role-name">Design Studio Firm</span>
                  <span class="auth-role-desc">Publish portfolio & quote RFQs</span>
                </div>
              </div>
            </div>

            <!-- REVIEWER REGISTRATION -->
            <form *ngIf="registerRole === 'reviewer'" (submit)="onRegisterReviewer($event)" style="display: flex; flex-direction: column; gap: 1rem;">
              <div class="classic-form-group">
                <label class="classic-label" for="rev-name">
                  <span>Full Legal Name</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <i class="fa-regular fa-user input-prefix-icon"></i>
                  <input type="text" id="rev-name" name="name" [(ngModel)]="reviewerData.name" placeholder="e.g. John Doe" class="classic-input" required>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="rev-email">
                  <span>Email Address</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <i class="fa-regular fa-envelope input-prefix-icon"></i>
                  <input type="email" id="rev-email" name="email" [(ngModel)]="reviewerData.email" placeholder="e.g. john&#64;example.com" class="classic-input" required>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="rev-mobile">
                  <span>Mobile Number (10 Digits)</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <i class="fa-solid fa-phone input-prefix-icon"></i>
                  <input type="text" id="rev-mobile" name="mobileNumber" [(ngModel)]="reviewerData.mobileNumber" placeholder="e.g. 9876543210" class="classic-input" maxlength="10" required>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="rev-pwd">
                  <span>Choose Password (Min. 6 characters)</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap has-suffix">
                  <i class="fa-solid fa-lock input-prefix-icon"></i>
                  <input [type]="showPassword ? 'text' : 'password'" id="rev-pwd" name="password" [(ngModel)]="reviewerData.password" placeholder="••••••••" class="classic-input" required>
                  <button type="button" class="input-suffix-btn" (click)="showPassword = !showPassword" aria-label="Toggle password visibility">
                    <i class="fa-regular" [class.fa-eye]="!showPassword" [class.fa-eye-slash]="showPassword"></i>
                  </button>
                </div>
              </div>

              <!-- Consent & Acknowledgment -->
              <div class="consent-acknowledgment-box">
                <label class="consent-label">
                  <input type="checkbox" [(ngModel)]="consentAcceptedReviewer" name="consentRev" required>
                  <span>
                    I acknowledge the 
                    <a (click)="openPrivacyModal('pii'); $event.preventDefault(); $event.stopPropagation()">PII & Data Usage Policy</a> 
                    and accept the 
                    <a (click)="openPrivacyModal('terms'); $event.preventDefault(); $event.stopPropagation()">Terms of Service</a>.
                  </span>
                </label>
                <div class="consent-hint">
                  <i class="fa-solid fa-shield-halved"></i> Your email & mobile are secured via bcrypt & OTP and never sold.
                </div>
              </div>

              <button type="submit" class="auth-submit-btn">
                <span>Create Reviewer Profile</span>
                <i class="fa-solid fa-arrow-right"></i>
              </button>

              <div class="auth-bottom-switch">
                <span>Already registered with us?</span>
                <a (click)="activeTab = 'login'; errorMessage = ''; successMessage = ''">Sign In here</a>
              </div>
            </form>

            <!-- COMPANY REGISTRATION -->
            <form *ngIf="registerRole === 'company'" (submit)="onRegisterCompany($event)" style="display: flex; flex-direction: column; gap: 1rem;">
              
              <div class="classic-section-divider">
                <span>1. Studio Identity & Branding</span>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="comp-name">
                  <span>Studio / Company Name</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <i class="fa-solid fa-building input-prefix-icon"></i>
                  <input type="text" id="comp-name" name="name" [(ngModel)]="companyData.name" placeholder="e.g. Atelier Luxury Interiors" class="classic-input" required>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="comp-logo-file">Company Logo</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.85rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(28,25,23,0.01); position: relative; transition: var(--transition-smooth);">
                  <i class="fa-solid fa-cloud-arrow-up" style="font-size: 1.35rem; color: #926017; margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.76rem; color: var(--text-secondary); margin: 0;">Click or drag company logo image to upload</p>
                  <input type="file" id="comp-logo-file" accept="image/*" (change)="onLogoSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingLogo" style="margin-top: 0.5rem; font-size: 0.75rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.4rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="companyData.logo && !isCompressingLogo" style="margin-top: 0.5rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;">
                    <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                      <img [src]="companyData.logo" style="width: 40px; height: 40px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; font-weight: 600; color: var(--success-color);"><i class="fa-solid fa-check"></i> Logo Attached</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 18px; height: 18px; font-size: 0.65rem; background: rgba(0,0,0,0.06);" (click)="removeLogo(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div *ngIf="logoCompressionStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ logoCompressionStats.original }} → <strong>{{ logoCompressionStats.compressed }}</strong> (<span class="savings-highlight">{{ logoCompressionStats.savings }}% lighter</span>)</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="classic-section-divider">
                <span>2. Studio Location & Contact</span>
              </div>

              <div class="form-row">
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-street">
                    <span>Street Address</span>
                    <span class="req-star">*</span>
                  </label>
                  <div class="classic-input-wrap">
                    <i class="fa-solid fa-map-pin input-prefix-icon"></i>
                    <input type="text" id="comp-street" name="localStreet" [(ngModel)]="companyData.localStreet" placeholder="e.g. 102, High Street" class="classic-input" required>
                  </div>
                </div>
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-loc">
                    <span>Locality / Area</span>
                    <span class="req-star">*</span>
                  </label>
                  <div class="classic-input-wrap">
                    <i class="fa-solid fa-location-dot input-prefix-icon"></i>
                    <input type="text" id="comp-loc" name="location" [(ngModel)]="companyData.location" placeholder="e.g. Baner / Indiranagar" class="classic-input" required>
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-city">
                    <span>City</span>
                    <span class="req-star">*</span>
                  </label>
                  <div class="classic-input-wrap">
                    <i class="fa-solid fa-city input-prefix-icon"></i>
                    <input type="text" id="comp-city" name="city" [(ngModel)]="companyData.city" placeholder="e.g. Pune / Bengaluru" class="classic-input" required>
                  </div>
                </div>
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-state">
                    <span>State</span>
                    <span class="req-star">*</span>
                  </label>
                  <div class="classic-input-wrap">
                    <i class="fa-solid fa-landmark input-prefix-icon"></i>
                    <input type="text" id="comp-state" name="state" [(ngModel)]="companyData.state" placeholder="e.g. Maharashtra / Karnataka" class="classic-input" required>
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-phone">
                    <span>Contact Phone</span>
                    <span class="req-star">*</span>
                  </label>
                  <div class="classic-input-wrap">
                    <i class="fa-solid fa-phone input-prefix-icon"></i>
                    <input type="text" id="comp-phone" name="contactNumber" [(ngModel)]="companyData.contactNumber" placeholder="e.g. 9876543210" class="classic-input" required>
                  </div>
                </div>
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-email">
                    <span>Business Email</span>
                    <span class="req-star">*</span>
                  </label>
                  <div class="classic-input-wrap">
                    <i class="fa-regular fa-envelope input-prefix-icon"></i>
                    <input type="email" id="comp-email" name="email" [(ngModel)]="companyData.email" placeholder="e.g. design&#64;atelier.com" class="classic-input" required>
                  </div>
                </div>
              </div>

              <div class="classic-section-divider">
                <span>3. Social Channels & Media</span>
              </div>

              <div class="form-row">
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-instagram">Instagram Profile</label>
                  <div class="classic-input-wrap">
                    <i class="fa-brands fa-instagram input-prefix-icon"></i>
                    <input type="text" id="comp-instagram" name="instagram" [(ngModel)]="companyData.instagram" placeholder="e.g. instagram.com/profile" class="classic-input">
                  </div>
                </div>
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-whatsapp">WhatsApp Inquiries</label>
                  <div class="classic-input-wrap">
                    <i class="fa-brands fa-whatsapp input-prefix-icon"></i>
                    <input type="text" id="comp-whatsapp" name="whatsapp" [(ngModel)]="companyData.whatsapp" placeholder="e.g. wa.me/919876543210" class="classic-input">
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-youtube">YouTube Showcase</label>
                  <div class="classic-input-wrap">
                    <i class="fa-brands fa-youtube input-prefix-icon"></i>
                    <input type="text" id="comp-youtube" name="youtube" [(ngModel)]="companyData.youtube" placeholder="e.g. youtube.com/channel" class="classic-input">
                  </div>
                </div>
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-facebook">Facebook Page</label>
                  <div class="classic-input-wrap">
                    <i class="fa-brands fa-facebook input-prefix-icon"></i>
                    <input type="text" id="comp-facebook" name="facebook" [(ngModel)]="companyData.facebook" placeholder="e.g. facebook.com/page" class="classic-input">
                  </div>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="comp-promo-video">Promo Video Walkthrough URL (MP4 Link)</label>
                <div class="classic-input-wrap">
                  <i class="fa-solid fa-film input-prefix-icon"></i>
                  <input type="text" id="comp-promo-video" name="promoVideo" [(ngModel)]="companyData.promoVideo" placeholder="e.g. https://domain.com/walkthrough.mp4" class="classic-input">
                </div>
              </div>

              <div class="form-row">
                <div class="classic-form-group">
                  <label class="classic-label" for="comp-before-file">Before Renovation Media</label>
                  <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.75rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(28,25,23,0.01); position: relative;">
                    <i class="fa-solid fa-image" style="font-size: 1.15rem; color: #8c827a; margin-bottom: 0.15rem;"></i>
                    <p style="font-size: 0.74rem; color: var(--text-secondary); margin: 0;">Upload Before Image</p>
                    <input type="file" id="comp-before-file" accept="image/*" (change)="onBeforeImageSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                    
                    <div *ngIf="isCompressingBefore" style="margin-top: 0.4rem; font-size: 0.73rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
                      <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                    </div>

                    <div *ngIf="companyData.beforeImage && !isCompressingBefore" style="margin-top: 0.4rem; display: flex; flex-direction: column; align-items: center; gap: 0.3rem;">
                      <div style="display: flex; align-items: center; justify-content: center; gap: 0.4rem;">
                        <img [src]="companyData.beforeImage" style="width: 34px; height: 34px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                        <span style="font-size: 0.74rem; color: var(--success-color);">Loaded</span>
                        <button type="button" class="close-btn" style="display: inline-flex; width: 16px; height: 16px; font-size: 0.6rem;" (click)="removeBeforeImage(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                      </div>
                      <div *ngIf="beforeImageCompressionStats" class="compression-badge">
                        <i class="fa-solid fa-bolt"></i>
                        <span>{{ beforeImageCompressionStats.original }} → <strong>{{ beforeImageCompressionStats.compressed }}</strong> (<span class="savings-highlight">{{ beforeImageCompressionStats.savings }}%</span>)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="classic-form-group">
                  <label class="classic-label" for="comp-after-file">After Design Showcase</label>
                  <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.75rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(28,25,23,0.01); position: relative;">
                    <i class="fa-solid fa-image" style="font-size: 1.15rem; color: #8c827a; margin-bottom: 0.15rem;"></i>
                    <p style="font-size: 0.74rem; color: var(--text-secondary); margin: 0;">Upload After Image</p>
                    <input type="file" id="comp-after-file" accept="image/*" (change)="onAfterImageSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                    
                    <div *ngIf="isCompressingAfter" style="margin-top: 0.4rem; font-size: 0.73rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
                      <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                    </div>

                    <div *ngIf="companyData.afterImage && !isCompressingAfter" style="margin-top: 0.4rem; display: flex; flex-direction: column; align-items: center; gap: 0.3rem;">
                      <div style="display: flex; align-items: center; justify-content: center; gap: 0.4rem;">
                        <img [src]="companyData.afterImage" style="width: 34px; height: 34px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                        <span style="font-size: 0.74rem; color: var(--success-color);">Loaded</span>
                        <button type="button" class="close-btn" style="display: inline-flex; width: 16px; height: 16px; font-size: 0.6rem;" (click)="removeAfterImage(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                      </div>
                      <div *ngIf="afterImageCompressionStats" class="compression-badge">
                        <i class="fa-solid fa-bolt"></i>
                        <span>{{ afterImageCompressionStats.original }} → <strong>{{ afterImageCompressionStats.compressed }}</strong> (<span class="savings-highlight">{{ afterImageCompressionStats.savings }}%</span>)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="classic-section-divider">
                <span>4. Account Security</span>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="comp-pwd">
                  <span>Create Account Password (Min. 6 chars)</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap has-suffix">
                  <i class="fa-solid fa-lock input-prefix-icon"></i>
                  <input [type]="showCompanyPassword ? 'text' : 'password'" id="comp-pwd" name="password" [(ngModel)]="companyData.password" placeholder="••••••••" class="classic-input" required>
                  <button type="button" class="input-suffix-btn" (click)="showCompanyPassword = !showCompanyPassword" aria-label="Toggle password visibility">
                    <i class="fa-regular" [class.fa-eye]="!showCompanyPassword" [class.fa-eye-slash]="showCompanyPassword"></i>
                  </button>
                </div>
              </div>

              <!-- Consent & Acknowledgment -->
              <div class="consent-acknowledgment-box">
                <label class="consent-label">
                  <input type="checkbox" [(ngModel)]="consentAcceptedCompany" name="consentComp" required>
                  <span>
                    I acknowledge the 
                    <a (click)="openPrivacyModal('pii'); $event.preventDefault(); $event.stopPropagation()">Studio Directory & PII Policy</a> 
                    and accept the 
                    <a (click)="openPrivacyModal('terms'); $event.preventDefault(); $event.stopPropagation()">Terms of Service</a>.
                  </span>
                </label>
                <div class="consent-hint">
                  <i class="fa-solid fa-shield-halved"></i> Your studio credentials and portfolio media are indexed under platform terms.
                </div>
              </div>

              <button type="submit" class="auth-submit-btn">
                <span>Register Company Profile</span>
                <i class="fa-solid fa-arrow-right"></i>
              </button>

              <div class="auth-bottom-switch">
                <span>Already registered your studio?</span>
                <a (click)="activeTab = 'login'; errorMessage = ''; successMessage = ''">Sign In here</a>
              </div>
            </form>
          </div>

          <!-- ================= OTP VERIFICATION FORM ================= -->
          <div *ngIf="activeTab === 'otp-verify'">
            <form (submit)="onVerifyOtp($event)" style="display: flex; flex-direction: column; gap: 1.1rem; text-align: center;">
              <div style="width: 50px; height: 50px; border-radius: 50%; background: rgba(197, 168, 128, 0.15); border: 1px solid rgba(197, 168, 128, 0.35); display: flex; align-items: center; justify-content: center; margin: 0 auto; color: #926017; font-size: 1.35rem;">
                <i class="fa-solid fa-envelope-circle-check"></i>
              </div>

              <p style="font-size: 0.84rem; color: var(--text-secondary); line-height: 1.5; margin: 0;">
                A 6-digit verification code has been dispatched to <strong>{{ otpEmail }}</strong>. Enter it below to activate your account.
              </p>

              <div class="classic-form-group" style="max-width: 260px; margin: 0 auto; width: 100%;">
                <label class="classic-label" for="otp-code" style="justify-content: center;">
                  <span>Enter 6-Digit Code</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <input type="text" id="otp-code" name="otpCode" [(ngModel)]="otpCode" placeholder="123456" maxlength="6" class="classic-input" style="text-align: center; font-size: 1.45rem; letter-spacing: 0.35em; font-weight: 700; padding: 0;" required>
                </div>
              </div>

              <button type="submit" class="auth-submit-btn" style="max-width: 280px; margin: 0.5rem auto 0 auto;">
                <span>Verify & Continue</span>
                <i class="fa-solid fa-circle-check"></i>
              </button>

              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; font-size: 0.8rem;">
                <a (click)="onResendOtp()" style="color: #926017; cursor: pointer; text-decoration: underline; font-weight: 600;"><i class="fa-solid fa-rotate-right"></i> Resend OTP</a>
                <a (click)="activeTab = 'login'; errorMessage = ''; successMessage = ''" style="color: var(--text-secondary); cursor: pointer; text-decoration: underline;">Back to Login</a>
              </div>
            </form>
          </div>

          <!-- ================= FORGOT PASSWORD FORM ================= -->
          <div *ngIf="activeTab === 'forgot-password'">
            <form (submit)="onForgotPassword($event)" style="display: flex; flex-direction: column; gap: 1.1rem;">
              <div style="width: 50px; height: 50px; border-radius: 50%; background: rgba(197, 168, 128, 0.15); border: 1px solid rgba(197, 168, 128, 0.35); display: flex; align-items: center; justify-content: center; margin: 0 auto; color: #926017; font-size: 1.35rem;">
                <i class="fa-solid fa-key"></i>
              </div>

              <p style="font-size: 0.84rem; color: var(--text-secondary); line-height: 1.5; margin: 0; text-align: center;">
                Enter your registered email address below. We'll send you a 6-digit verification code to reset your account password.
              </p>

              <div class="classic-form-group">
                <label class="classic-label" for="forgot-email">
                  <span>Registered Email Address</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <i class="fa-regular fa-envelope input-prefix-icon"></i>
                  <input type="email" id="forgot-email" name="forgotEmail" [(ngModel)]="forgotEmail" placeholder="e.g. john&#64;example.com" class="classic-input" required>
                </div>
              </div>

              <button type="submit" class="auth-submit-btn">
                <span>Send Reset Code</span>
                <i class="fa-solid fa-arrow-right"></i>
              </button>

              <div class="auth-bottom-switch">
                <a (click)="activeTab = 'login'; errorMessage = ''; successMessage = ''">Return to Login</a>
              </div>
            </form>
          </div>

          <!-- ================= RESET PASSWORD FORM ================= -->
          <div *ngIf="activeTab === 'reset-password'">
            <form (submit)="onResetPassword($event)" style="display: flex; flex-direction: column; gap: 1.1rem;">
              <p style="font-size: 0.84rem; color: var(--text-secondary); line-height: 1.5; margin: 0; text-align: center;">
                Please enter the 6-digit OTP code sent to <strong>{{ otpEmail }}</strong> and define your new secure password.
              </p>

              <div class="classic-form-group" style="max-width: 240px; margin: 0 auto; width: 100%;">
                <label class="classic-label" for="reset-code" style="justify-content: center;">
                  <span>6-Digit Reset OTP</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap">
                  <input type="text" id="reset-code" name="resetCode" [(ngModel)]="resetCode" placeholder="123456" maxlength="6" class="classic-input" style="text-align: center; font-size: 1.45rem; letter-spacing: 0.35em; font-weight: 700; padding: 0;" required>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="new-pwd">
                  <span>New Password (Min. 6 chars)</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap has-suffix">
                  <i class="fa-solid fa-lock input-prefix-icon"></i>
                  <input [type]="showPassword ? 'text' : 'password'" id="new-pwd" name="newPassword" [(ngModel)]="newPassword" placeholder="••••••••" class="classic-input" required>
                  <button type="button" class="input-suffix-btn" (click)="showPassword = !showPassword" aria-label="Toggle password visibility">
                    <i class="fa-regular" [class.fa-eye]="!showPassword" [class.fa-eye-slash]="showPassword"></i>
                  </button>
                </div>
              </div>

              <div class="classic-form-group">
                <label class="classic-label" for="confirm-pwd">
                  <span>Confirm New Password</span>
                  <span class="req-star">*</span>
                </label>
                <div class="classic-input-wrap has-suffix">
                  <i class="fa-solid fa-lock input-prefix-icon"></i>
                  <input [type]="showConfirmPassword ? 'text' : 'password'" id="confirm-pwd" name="confirmPassword" [(ngModel)]="confirmPassword" placeholder="••••••••" class="classic-input" required>
                  <button type="button" class="input-suffix-btn" (click)="showConfirmPassword = !showConfirmPassword" aria-label="Toggle password visibility">
                    <i class="fa-regular" [class.fa-eye]="!showConfirmPassword" [class.fa-eye-slash]="showConfirmPassword"></i>
                  </button>
                </div>
              </div>

              <button type="submit" class="auth-submit-btn">
                <span>Save New Password</span>
                <i class="fa-solid fa-check"></i>
              </button>

              <div class="auth-bottom-switch">
                <a (click)="activeTab = 'login'; errorMessage = ''; successMessage = ''">Cancel and Return to Login</a>
              </div>
            </form>
          </div>

        </div>
      </div>

      <!-- PRIVACY & TERMS MODAL OVERLAY -->
      <app-privacy-terms-modal 
        *ngIf="isPrivacyModalOpen" 
        [activeTab]="privacyModalTab" 
        (close)="closePrivacyModal()">
      </app-privacy-terms-modal>
    </div>
  `
})
export class AuthModalComponent {
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<void>();

  @Input() activeTab: 'login' | 'register' | 'otp-verify' | 'forgot-password' | 'reset-password' = 'login';
  @Input() registerRole: 'reviewer' | 'company' = 'reviewer';
  errorMessage = '';
  successMessage = '';

  // Password visibility toggles
  showPassword = false;
  showCompanyPassword = false;
  showConfirmPassword = false;

  // Consent & Privacy Modal
  consentAcceptedReviewer = false;
  consentAcceptedCompany = false;
  isPrivacyModalOpen = false;
  privacyModalTab: 'pii' | 'security' | 'terms' | 'rights' = 'pii';

  openPrivacyModal(tab: 'pii' | 'security' | 'terms' | 'rights' = 'pii') {
    this.privacyModalTab = tab;
    this.isPrivacyModalOpen = true;
  }

  closePrivacyModal() {
    this.isPrivacyModalOpen = false;
  }

  loginData = {
    identifier: '',
    password: ''
  };

  reviewerData = {
    name: '',
    email: '',
    mobileNumber: '',
    password: ''
  };

  companyData = {
    name: '',
    logo: '',
    state: '',
    city: '',
    location: '',
    localStreet: '',
    youtube: '',
    instagram: '',
    facebook: '',
    whatsapp: '',
    beforeImage: '',
    afterImage: '',
    promoVideo: '',
    contactNumber: '',
    email: '',
    password: ''
  };

  // OTP & Password Reset details
  otpEmail = '';
  otpRole = '';
  otpCode = '';
  forgotEmail = '';
  resetCode = '';
  newPassword = '';
  confirmPassword = '';

  // Image compression stats & state
  logoCompressionStats?: { original: string; compressed: string; savings: number };
  beforeImageCompressionStats?: { original: string; compressed: string; savings: number };
  afterImageCompressionStats?: { original: string; compressed: string; savings: number };
  isCompressingLogo = false;
  isCompressingBefore = false;
  isCompressingAfter = false;

  constructor(
    private authService: AuthService,
    private imageCompressor: ImageCompressorService
  ) {}

  closeModal() {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  onLogin(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    this.successMessage = '';
    
    if (!this.loginData.identifier || !this.loginData.identifier.trim()) {
      this.errorMessage = 'Email or Mobile Number is required.';
      return;
    }
    if (!this.loginData.password || !this.loginData.password.trim()) {
      this.errorMessage = 'Password is required.';
      return;
    }
    
    this.authService.login(this.loginData).subscribe({
      next: (user) => {
        this.success.emit();
        this.closeModal();
      },
      error: (err) => {
        if (err.status === 403 && err.error?.unverified) {
          this.otpEmail = err.error.email;
          this.otpRole = err.error.role.toLowerCase();
          this.activeTab = 'otp-verify';
          this.successMessage = 'Your email is not verified yet. An OTP has been sent. Please verify below.';
          this.errorMessage = '';
        } else {
          this.errorMessage = err.error?.error || 'Invalid credentials or connection error.';
        }
      }
    });
  }

  onRegisterReviewer(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    this.successMessage = '';
    
    if (!this.reviewerData.name || !this.reviewerData.name.trim()) {
      this.errorMessage = 'Full Name is required.';
      return;
    }
    if (!this.reviewerData.email || !this.reviewerData.email.trim()) {
      this.errorMessage = 'Email Address is required.';
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.reviewerData.email.trim())) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }
    if (!this.reviewerData.mobileNumber || !this.reviewerData.mobileNumber.trim()) {
      this.errorMessage = 'Mobile Number is required.';
      return;
    }
    const mobileRegex = /^[0-9]{10}$/;
    if (!mobileRegex.test(this.reviewerData.mobileNumber.trim())) {
      this.errorMessage = 'Mobile Number must be exactly 10 digits.';
      return;
    }
    if (!this.reviewerData.password || this.reviewerData.password.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters.';
      return;
    }
    if (!this.consentAcceptedReviewer) {
      this.errorMessage = 'Please acknowledge and accept the PII Policy & Terms of Service to register.';
      return;
    }
    
    this.authService.registerReviewer(this.reviewerData).subscribe({
      next: (res) => {
        this.otpEmail = this.reviewerData.email.toLowerCase();
        this.otpRole = 'reviewer';
        this.activeTab = 'otp-verify';
        this.consentAcceptedReviewer = false;
        this.reviewerData = { name: '', email: '', mobileNumber: '', password: '' };
        this.successMessage = res.message || 'Registration successful! An OTP has been sent to your email.';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Error during sign up.';
      }
    });
  }

  onRegisterCompany(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    this.successMessage = '';
    
    if (!this.companyData.name || !this.companyData.name.trim()) {
      this.errorMessage = 'Company Name is required.';
      return;
    }
    if (!this.companyData.state || !this.companyData.state.trim()) {
      this.errorMessage = 'State is required.';
      return;
    }
    if (!this.companyData.city || !this.companyData.city.trim()) {
      this.errorMessage = 'City is required.';
      return;
    }
    if (!this.companyData.location || !this.companyData.location.trim()) {
      this.errorMessage = 'Location / Area is required.';
      return;
    }
    if (!this.companyData.localStreet || !this.companyData.localStreet.trim()) {
      this.errorMessage = 'Local/Street address is required.';
      return;
    }
    if (!this.companyData.contactNumber || !this.companyData.contactNumber.trim()) {
      this.errorMessage = 'Contact Number is required.';
      return;
    }
    const digitsOnly = this.companyData.contactNumber.replace(/[^0-9]/g, '');
    if (digitsOnly.length < 10) {
      this.errorMessage = 'Contact Number must be at least 10 digits.';
      return;
    }
    if (!this.companyData.email || !this.companyData.email.trim()) {
      this.errorMessage = 'Email Address is required.';
      return;
    }
    const companyEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!companyEmailRegex.test(this.companyData.email.trim())) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }
    if (!this.companyData.password || this.companyData.password.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters.';
      return;
    }
    if (!this.consentAcceptedCompany) {
      this.errorMessage = 'Please acknowledge and accept the Studio Directory & Terms of Service to register.';
      return;
    }
    
    this.authService.registerCompany(this.companyData).subscribe({
      next: (res) => {
        this.otpEmail = this.companyData.email.toLowerCase();
        this.otpRole = 'company';
        this.activeTab = 'otp-verify';
        this.consentAcceptedCompany = false;
        this.companyData = {
          name: '', logo: '', state: '', city: '', location: '', localStreet: '', youtube: '', instagram: '', facebook: '', whatsapp: '', beforeImage: '', afterImage: '', promoVideo: '', contactNumber: '', email: '', password: ''
        };
        this.successMessage = res.message || 'Company registration successful! An OTP has been sent to your email.';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Error during company registration.';
      }
    });
  }

  onVerifyOtp(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    this.successMessage = '';
    
    if (!this.otpCode || this.otpCode.trim().length !== 6) {
      this.errorMessage = 'Please enter a valid 6-digit OTP code.';
      return;
    }
    
    this.authService.verifyOtp(this.otpEmail, this.otpCode.trim(), this.otpRole).subscribe({
      next: (res) => {
        this.success.emit();
        this.closeModal();
        this.otpCode = '';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'OTP verification failed.';
      }
    });
  }

  onResendOtp() {
    this.errorMessage = '';
    this.successMessage = '';
    
    this.authService.resendOtp(this.otpEmail, this.otpRole).subscribe({
      next: (res) => {
        this.successMessage = res.message || 'A new OTP has been sent.';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to resend OTP.';
      }
    });
  }

  onForgotPassword(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    this.successMessage = '';
    
    if (!this.forgotEmail || !this.forgotEmail.trim()) {
      this.errorMessage = 'Email address is required.';
      return;
    }
    
    this.authService.forgotPassword(this.forgotEmail.trim()).subscribe({
      next: (res) => {
        this.otpEmail = this.forgotEmail.trim().toLowerCase();
        this.activeTab = 'reset-password';
        this.successMessage = res.message || 'An OTP has been sent to your email.';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to request password reset.';
      }
    });
  }

  onResetPassword(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    this.successMessage = '';
    
    if (!this.resetCode || this.resetCode.trim().length !== 6) {
      this.errorMessage = 'Please enter a valid 6-digit OTP code.';
      return;
    }
    if (!this.newPassword || this.newPassword.length < 6) {
      this.errorMessage = 'New password must be at least 6 characters.';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }
    
    this.authService.resetPassword(this.otpEmail, this.resetCode.trim(), this.newPassword).subscribe({
      next: (res) => {
        this.activeTab = 'login';
        this.loginData.identifier = this.otpEmail;
        this.loginData.password = '';
        this.successMessage = res.message || 'Password reset successfully! Please log in.';
        this.resetCode = '';
        this.newPassword = '';
        this.confirmPassword = '';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to reset password.';
      }
    });
  }

  async onLogoSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.isCompressingLogo = true;
      try {
        const result = await this.imageCompressor.compressFile(file, {
          maxWidth: 400,
          maxHeight: 400,
          quality: 0.85
        });
        this.companyData.logo = result.dataUrl;
        this.logoCompressionStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback: reading raw image after compression failure', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.companyData.logo = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingLogo = false;
      }
    }
  }

  removeLogo() {
    this.companyData.logo = '';
    this.logoCompressionStats = undefined;
  }

  async onBeforeImageSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.isCompressingBefore = true;
      try {
        const result = await this.imageCompressor.compressFile(file, {
          maxWidth: 1280,
          maxHeight: 800,
          quality: 0.82
        });
        this.companyData.beforeImage = result.dataUrl;
        this.beforeImageCompressionStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback: reading raw before image', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.companyData.beforeImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingBefore = false;
      }
    }
  }

  removeBeforeImage() {
    this.companyData.beforeImage = '';
    this.beforeImageCompressionStats = undefined;
  }

  async onAfterImageSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.isCompressingAfter = true;
      try {
        const result = await this.imageCompressor.compressFile(file, {
          maxWidth: 1280,
          maxHeight: 800,
          quality: 0.82
        });
        this.companyData.afterImage = result.dataUrl;
        this.afterImageCompressionStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback: reading raw after image', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.companyData.afterImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingAfter = false;
      }
    }
  }

  removeAfterImage() {
    this.companyData.afterImage = '';
    this.afterImageCompressionStats = undefined;
  }
}

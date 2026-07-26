import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content" style="max-width: 500px;">
        <div class="modal-header">
          <h3>Login/Sign Up</h3>
          <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        
        <div class="modal-body">
          <!-- Main Tabs -->
          <div class="auth-tabs">
            <button class="auth-tab" [class.active]="activeTab === 'login'" (click)="activeTab = 'login'">Log In</button>
            <button class="auth-tab" [class.active]="activeTab === 'register'" (click)="activeTab = 'register'">Sign Up</button>
          </div>

          <!-- LOGIN FORM -->
          <div *ngIf="activeTab === 'login'">
            <form (submit)="onLogin($event)" style="display: flex; flex-direction: column; gap: 1rem;">
              <div class="form-group">
                <label for="login-id">Email or Mobile Number *</label>
                <input type="text" id="login-id" name="identifier" [(ngModel)]="loginData.identifier" placeholder="e.g. reviewer@test.com or 9999999999" required>
              </div>
              <div class="form-group">
                <label for="login-pwd">Password *</label>
                <input type="password" id="login-pwd" name="password" [(ngModel)]="loginData.password" placeholder="••••••••" required>
              </div>
              <div *ngIf="errorMessage" class="form-warning">
                <i class="fa-solid fa-circle-exclamation"></i> {{ errorMessage }}
              </div>
              <button type="submit" class="btn btn-primary" style="margin-top: 0.5rem; justify-content: center;">Log In</button>
            </form>
          </div>

          <!-- SIGNUP FORM -->
          <div *ngIf="activeTab === 'register'">
            <!-- Register Role Selector -->
            <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
              <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <input type="radio" name="regRole" [(ngModel)]="registerRole" value="reviewer" style="width: auto;">
                <span>Reviewer Profile</span>
              </label>
              <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <input type="radio" name="regRole" [(ngModel)]="registerRole" value="company" style="width: auto;">
                <span>Company Account</span>
              </label>
            </div>

            <!-- REVIEWER REGISTRATION -->
            <form *ngIf="registerRole === 'reviewer'" (submit)="onRegisterReviewer($event)" style="display: flex; flex-direction: column; gap: 1rem;">
              <div class="form-group">
                <label for="rev-name">Full Name *</label>
                <input type="text" id="rev-name" name="name" [(ngModel)]="reviewerData.name" placeholder="e.g. John Doe" required>
              </div>
              <div class="form-group">
                <label for="rev-email">Email Address *</label>
                <input type="email" id="rev-email" name="email" [(ngModel)]="reviewerData.email" placeholder="e.g. john@example.com" required>
              </div>
              <div class="form-group">
                <label for="rev-mobile">Mobile Number *</label>
                <input type="text" id="rev-mobile" name="mobileNumber" [(ngModel)]="reviewerData.mobileNumber" placeholder="e.g. 9876543210" required>
              </div>
              <div class="form-group">
                <label for="rev-pwd">Password *</label>
                <input type="password" id="rev-pwd" name="password" [(ngModel)]="reviewerData.password" placeholder="••••••••" required>
              </div>
              <div *ngIf="errorMessage" class="form-warning">
                <i class="fa-solid fa-circle-exclamation"></i> {{ errorMessage }}
              </div>
              <button type="submit" class="btn btn-primary" style="margin-top: 0.5rem; justify-content: center;">Create Reviewer Profile</button>
            </form>

            <!-- COMPANY REGISTRATION -->
            <form *ngIf="registerRole === 'company'" (submit)="onRegisterCompany($event)" style="display: flex; flex-direction: column; gap: 1rem;">
              <div class="form-group">
                <label for="comp-name">Company Name *</label>
                <input type="text" id="comp-name" name="name" [(ngModel)]="companyData.name" placeholder="e.g. Elite Designs" required>
              </div>
              <div class="form-group">
                <label for="comp-logo-file">Company Logo</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.75rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                  <i class="fa-solid fa-image" style="font-size: 1.25rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary);">Click to upload company logo image</p>
                  <input type="file" id="comp-logo-file" accept="image/*" (change)="onLogoSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="companyData.logo" style="margin-top: 0.5rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                    <img [src]="companyData.logo" style="width: 40px; height: 40px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                    <span style="font-size: 0.75rem; font-weight: 600; color: var(--success-color);">Logo uploaded!</span>
                    <button type="button" class="close-btn" style="display: inline-flex; width: 16px; height: 16px; font-size: 0.65rem; background: rgba(255,255,255,0.1);" (click)="removeLogo(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                  </div>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="comp-street">Local / Street *</label>
                  <input type="text" id="comp-street" name="localStreet" [(ngModel)]="companyData.localStreet" placeholder="e.g. 102, High Street" required>
                </div>
                <div class="form-group">
                  <label for="comp-loc">Location / Area *</label>
                  <input type="text" id="comp-loc" name="location" [(ngModel)]="companyData.location" placeholder="e.g. Baner" required>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="comp-city">City *</label>
                  <input type="text" id="comp-city" name="city" [(ngModel)]="companyData.city" placeholder="e.g. Pune" required>
                </div>
                <div class="form-group">
                  <label for="comp-state">State *</label>
                  <input type="text" id="comp-state" name="state" [(ngModel)]="companyData.state" placeholder="e.g. Maharashtra" required>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="comp-phone">Contact Number *</label>
                  <input type="text" id="comp-phone" name="contactNumber" [(ngModel)]="companyData.contactNumber" placeholder="e.g. 9876543210" required>
                </div>
                <div class="form-group">
                  <label for="comp-email">Email Address *</label>
                  <input type="email" id="comp-email" name="email" [(ngModel)]="companyData.email" placeholder="e.g. design@elite.com" required>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="comp-youtube">YouTube Link</label>
                  <input type="text" id="comp-youtube" name="youtube" [(ngModel)]="companyData.youtube" placeholder="e.g. https://youtube.com/yourchannel">
                </div>
                <div class="form-group">
                  <label for="comp-instagram">Instagram Link</label>
                  <input type="text" id="comp-instagram" name="instagram" [(ngModel)]="companyData.instagram" placeholder="e.g. https://instagram.com/yourprofile">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="comp-facebook">Facebook Link</label>
                  <input type="text" id="comp-facebook" name="facebook" [(ngModel)]="companyData.facebook" placeholder="e.g. https://facebook.com/yourpage">
                </div>
                <div class="form-group">
                  <label for="comp-whatsapp">WhatsApp Link</label>
                  <input type="text" id="comp-whatsapp" name="whatsapp" [(ngModel)]="companyData.whatsapp" placeholder="e.g. https://wa.me/919876543210">
                </div>
              </div>
              <div class="form-group">
                <label for="comp-promo-video">Promo Advertisement Video Link (MP4 URL)</label>
                <input type="text" id="comp-promo-video" name="promoVideo" [(ngModel)]="companyData.promoVideo" placeholder="e.g. https://domain.com/ad-video.mp4">
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="comp-before-file">Before Renovation Showcase Image</label>
                  <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.65rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                    <i class="fa-solid fa-image" style="font-size: 1.1rem; color: var(--text-secondary); margin-bottom: 0.15rem;"></i>
                    <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload Before Image</p>
                    <input type="file" id="comp-before-file" accept="image/*" (change)="onBeforeImageSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                    
                    <div *ngIf="companyData.beforeImage" style="margin-top: 0.5rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                      <img [src]="companyData.beforeImage" style="width: 36px; height: 36px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; color: var(--success-color);">Loaded</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 14px; height: 14px; font-size: 0.6rem; background: rgba(255,255,255,0.1);" (click)="removeBeforeImage(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                  </div>
                </div>
                <div class="form-group">
                  <label for="comp-after-file">After Design Showcase Image</label>
                  <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.65rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                    <i class="fa-solid fa-image" style="font-size: 1.1rem; color: var(--text-secondary); margin-bottom: 0.15rem;"></i>
                    <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload After Image</p>
                    <input type="file" id="comp-after-file" accept="image/*" (change)="onAfterImageSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                    
                    <div *ngIf="companyData.afterImage" style="margin-top: 0.5rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                      <img [src]="companyData.afterImage" style="width: 36px; height: 36px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; color: var(--success-color);">Loaded</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 14px; height: 14px; font-size: 0.6rem; background: rgba(255,255,255,0.1);" (click)="removeAfterImage(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label for="comp-pwd">Password *</label>
                <input type="password" id="comp-pwd" name="password" [(ngModel)]="companyData.password" placeholder="••••••••" required>
              </div>
              <div *ngIf="errorMessage" class="form-warning">
                <i class="fa-solid fa-circle-exclamation"></i> {{ errorMessage }}
              </div>
              <button type="submit" class="btn btn-primary" style="margin-top: 0.5rem; justify-content: center;">Register Company Profile</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AuthModalComponent {
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<void>();

  activeTab: 'login' | 'register' = 'login';
  registerRole: 'reviewer' | 'company' = 'reviewer';
  errorMessage = '';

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

  constructor(private authService: AuthService) {}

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
        this.errorMessage = err.error?.error || 'Invalid credentials or connection error.';
      }
    });
  }

  onRegisterReviewer(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    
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
    
    this.authService.registerReviewer(this.reviewerData).subscribe({
      next: () => {
        // Auto-login or toggle to login tab with notice
        this.loginData.identifier = this.reviewerData.email;
        this.loginData.password = this.reviewerData.password;
        this.activeTab = 'login';
        this.reviewerData = { name: '', email: '', mobileNumber: '', password: '' };
        this.errorMessage = 'Sign up successful! Please log in.';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Error during sign up.';
      }
    });
  }

  onRegisterCompany(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    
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
    
    this.authService.registerCompany(this.companyData).subscribe({
      next: () => {
        this.loginData.identifier = this.companyData.email;
        this.loginData.password = this.companyData.password;
        this.activeTab = 'login';
        this.companyData = {
          name: '', logo: '', state: '', city: '', location: '', localStreet: '', youtube: '', instagram: '', facebook: '', whatsapp: '', beforeImage: '', afterImage: '', promoVideo: '', contactNumber: '', email: '', password: ''
        };
        this.errorMessage = 'Company registration successful! Please log in.';
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Error during company registration.';
      }
    });
  }

  onLogoSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.companyData.logo = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeLogo() {
    this.companyData.logo = '';
  }

  onBeforeImageSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.companyData.beforeImage = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeBeforeImage() {
    this.companyData.beforeImage = '';
  }

  onAfterImageSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.companyData.afterImage = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeAfterImage() {
    this.companyData.afterImage = '';
  }
}

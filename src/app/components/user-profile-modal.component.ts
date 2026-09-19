import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, User } from '../services/auth.service';
import { CompanyService } from '../services/company.service';
import { ImageCompressorService } from '../services/image-compressor.service';

@Component({
  selector: 'app-user-profile-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content" style="max-width: 540px;">
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <i class="fa-solid fa-id-card" style="color: var(--primary-accent); font-size: 1.25rem;"></i>
            <h3 style="margin: 0;">Edit My Profile</h3>
          </div>
          <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form (submit)="onSave($event)" style="display: flex; flex-direction: column; flex: 1; min-height: 0;">
          <div class="modal-body">
            
            <!-- REVIEWER PROFILE FORM -->
            <ng-container *ngIf="user?.role === 'REVIEWER'">
              <div class="form-group">
                <label for="prof-rev-name">Full Name *</label>
                <input type="text" id="prof-rev-name" name="name" [(ngModel)]="reviewerForm.name" required>
              </div>

              <div class="form-group">
                <label for="prof-rev-email">
                  Email Address <i class="fa-solid fa-lock" style="color: #ef4444; margin-left: 0.25rem;" title="Email is locked and cannot be edited"></i>
                </label>
                <div style="position: relative;">
                  <input type="email" id="prof-rev-email" name="email" [value]="reviewerForm.email" disabled style="background: rgba(255, 255, 255, 0.03); color: var(--text-secondary); cursor: not-allowed; border-color: rgba(255, 255, 255, 0.1);">
                  <span style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); font-size: 0.75rem; color: #ef4444; font-weight: 500;">
                    <i class="fa-solid fa-lock"></i> Locked
                  </span>
                </div>
                <small style="font-size: 0.7rem; color: var(--text-secondary); margin-top: 0.25rem; display: block;">
                  Email address is locked to maintain account security.
                </small>
              </div>

              <div class="form-group">
                <label for="prof-rev-mobile">Mobile Number (10 digits) *</label>
                <input type="text" id="prof-rev-mobile" name="mobileNumber" [(ngModel)]="reviewerForm.mobileNumber" required>
              </div>

              <div class="form-group">
                <label for="prof-rev-pwd">Change Password (Leave blank to keep current)</label>
                <input type="password" id="prof-rev-pwd" name="password" [(ngModel)]="reviewerForm.password" placeholder="••••••••">
              </div>
            </ng-container>

            <!-- COMPANY PROFILE FORM -->
            <ng-container *ngIf="user?.role === 'COMPANY'">
              <div class="form-group">
                <label for="prof-comp-name">Company Name *</label>
                <input type="text" id="prof-comp-name" name="name" [(ngModel)]="companyForm.name" required>
              </div>

              <div class="form-group">
                <label for="prof-comp-logo">Company Logo</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.75rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                  <i class="fa-solid fa-image" style="font-size: 1.25rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary);">Click to upload new logo image</p>
                  <input type="file" id="prof-comp-logo" accept="image/*" (change)="onLogoSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingLogo" style="margin-top: 0.5rem; font-size: 0.75rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="companyForm.logo && !isCompressingLogo" style="margin-top: 0.5rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;">
                    <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                      <img [src]="companyForm.logo" style="width: 40px; height: 40px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; font-weight: 600; color: var(--success-color);">Logo Attached</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 16px; height: 16px; font-size: 0.65rem; background: rgba(255,255,255,0.1);" (click)="removeLogo(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div *ngIf="logoStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ logoStats.original }} → <strong>{{ logoStats.compressed }}</strong> (<span class="savings-highlight">{{ logoStats.savings }}% lighter</span>)</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label for="prof-comp-email">
                  Registered Email <i class="fa-solid fa-lock" style="color: #ef4444; margin-left: 0.25rem;" title="Email is locked and cannot be edited"></i>
                </label>
                <div style="position: relative;">
                  <input type="email" id="prof-comp-email" name="email" [value]="companyForm.email" disabled style="background: rgba(255, 255, 255, 0.03); color: var(--text-secondary); cursor: not-allowed; border-color: rgba(255, 255, 255, 0.1);">
                  <span style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); font-size: 0.75rem; color: #ef4444; font-weight: 500;">
                    <i class="fa-solid fa-lock"></i> Locked
                  </span>
                </div>
                <small style="font-size: 0.7rem; color: var(--text-secondary); margin-top: 0.25rem; display: block;">
                  Email address is locked to maintain company identity.
                </small>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="prof-comp-street">Local / Street *</label>
                  <input type="text" id="prof-comp-street" name="localStreet" [(ngModel)]="companyForm.localStreet" required>
                </div>
                <div class="form-group">
                  <label for="prof-comp-loc">Location / Area *</label>
                  <input type="text" id="prof-comp-loc" name="location" [(ngModel)]="companyForm.location" required>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="prof-comp-city">City *</label>
                  <input type="text" id="prof-comp-city" name="city" [(ngModel)]="companyForm.city" required>
                </div>
                <div class="form-group">
                  <label for="prof-comp-state">State *</label>
                  <input type="text" id="prof-comp-state" name="state" [(ngModel)]="companyForm.state" required>
                </div>
              </div>
              <div class="form-group">
                <label for="prof-comp-contact">Contact Number *</label>
                <input type="text" id="prof-comp-contact" name="contactNumber" [(ngModel)]="companyForm.contactNumber" required>
              </div>

              <div class="form-group">
                <label for="prof-comp-desc">Company Description / Marketing Highlights</label>
                <textarea id="prof-comp-desc" name="description" [(ngModel)]="companyForm.description" placeholder="Describe your studio's story, cabinetry standards, spatial planning expertise, preferred styles..." rows="3" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); background: var(--input-bg); color: var(--text-primary); font-family: inherit; font-size: 0.85rem; box-sizing: border-box;"></textarea>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="prof-comp-ev1">Extra Video Reel 1</label>
                  <input type="text" id="prof-comp-ev1" name="extraVideo1" [(ngModel)]="companyForm.extraVideo1" placeholder="YouTube/Instagram URL">
                </div>
                <div class="form-group">
                  <label for="prof-comp-ev2">Extra Video Reel 2</label>
                  <input type="text" id="prof-comp-ev2" name="extraVideo2" [(ngModel)]="companyForm.extraVideo2" placeholder="YouTube/Instagram URL">
                </div>
              </div>
              <div class="form-group">
                <label for="prof-comp-ev3">Extra Video Reel 3</label>
                <input type="text" id="prof-comp-ev3" name="extraVideo3" [(ngModel)]="companyForm.extraVideo3" placeholder="YouTube/Instagram URL">
              </div>

              <div class="form-group">
                <label for="prof-comp-pwd">Change Password (Leave blank to keep current)</label>
                <input type="password" id="prof-comp-pwd" name="password" [(ngModel)]="companyForm.password" placeholder="••••••••">
              </div>
            </ng-container>

            <div *ngIf="errorMessage" class="form-warning">
              <i class="fa-solid fa-circle-exclamation"></i> {{ errorMessage }}
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="isSubmitting">
              <i class="fa-solid fa-check" *ngIf="!isSubmitting"></i>
              <i class="fa-solid fa-spinner fa-spin" *ngIf="isSubmitting"></i>
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class UserProfileModalComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<string>();

  user: User | null = null;
  isSubmitting = false;
  errorMessage = '';

  reviewerForm = {
    name: '',
    email: '',
    mobileNumber: '',
    password: ''
  };

  companyForm = {
    id: 0,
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
    password: '',
    description: '',
    extraVideo1: '',
    extraVideo2: '',
    extraVideo3: ''
  };

  logoStats?: { original: string; compressed: string; savings: number };
  beforeStats?: { original: string; compressed: string; savings: number };
  afterStats?: { original: string; compressed: string; savings: number };
  isCompressingLogo = false;
  isCompressingBefore = false;
  isCompressingAfter = false;

  constructor(
    private authService: AuthService,
    private companyService: CompanyService,
    private imageCompressor: ImageCompressorService
  ) {}

  ngOnInit() {
    this.user = this.authService.currentUser();
    if (this.user) {
      if (this.user.role === 'REVIEWER') {
        this.reviewerForm = {
          name: this.user.name || '',
          email: this.user.email || '',
          mobileNumber: this.user.mobileNumber || '',
          password: ''
        };
      } else if (this.user.role === 'COMPANY') {
        this.loadCompanyDetails();
      }
    }
  }

  loadCompanyDetails() {
    if (!this.user) return;
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        const found = companies.find(c => c.id === this.user!.id || c.email?.toLowerCase() === this.user!.email?.toLowerCase());
        if (found) {
          this.companyForm = {
            id: found.id || 0,
            name: found.name || '',
            logo: found.logo || '',
            state: found.state || '',
            city: found.city || '',
            location: found.location || '',
            localStreet: found.localStreet || '',
            youtube: found.youtube || '',
            instagram: found.instagram || '',
            facebook: found.facebook || '',
            whatsapp: found.whatsapp || '',
            beforeImage: found.beforeImage || '',
            afterImage: found.afterImage || '',
            promoVideo: found.promoVideo || '',
            contactNumber: found.contactNumber || '',
            email: found.email || this.user!.email || '',
            password: '',
            description: found.description || '',
            extraVideo1: found.extraVideo1 || '',
            extraVideo2: found.extraVideo2 || '',
            extraVideo3: found.extraVideo3 || ''
          };
        } else {
          this.companyForm.email = this.user!.email || '';
          this.companyForm.name = this.user!.name || '';
          this.companyForm.contactNumber = this.user!.mobileNumber || '';
        }
      }
    });
  }

  closeModal() {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  onSave(event: Event) {
    event.preventDefault();
    this.errorMessage = '';
    if (!this.user) return;

    this.isSubmitting = true;

    if (this.user.role === 'REVIEWER') {
      this.authService.updateProfile(this.reviewerForm).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.success.emit('Profile updated successfully!');
          this.closeModal();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMessage = err.error?.error || 'Failed to update reviewer profile.';
        }
      });
    } else if (this.user.role === 'COMPANY') {
      const payload = {
        name: this.companyForm.name,
        logo: this.companyForm.logo,
        state: this.companyForm.state,
        city: this.companyForm.city,
        location: this.companyForm.location,
        localStreet: this.companyForm.localStreet,
        youtube: this.companyForm.youtube,
        instagram: this.companyForm.instagram,
        facebook: this.companyForm.facebook,
        whatsapp: this.companyForm.whatsapp,
        beforeImage: this.companyForm.beforeImage,
        afterImage: this.companyForm.afterImage,
        promoVideo: this.companyForm.promoVideo,
        contactNumber: this.companyForm.contactNumber,
        password: this.companyForm.password,
        description: this.companyForm.description,
        extraVideo1: this.companyForm.extraVideo1,
        extraVideo2: this.companyForm.extraVideo2,
        extraVideo3: this.companyForm.extraVideo3
      };

      this.authService.updateProfile(payload).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.success.emit('Company profile updated successfully!');
          this.closeModal();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMessage = err.error?.error || 'Failed to update company profile.';
        }
      });
    }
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
        this.companyForm.logo = result.dataUrl;
        this.logoStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading logo in profile modal', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.companyForm.logo = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingLogo = false;
      }
    }
  }

  removeLogo() {
    this.companyForm.logo = '';
    this.logoStats = undefined;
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
        this.companyForm.beforeImage = result.dataUrl;
        this.beforeStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading before image in profile modal', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.companyForm.beforeImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingBefore = false;
      }
    }
  }

  removeBeforeImage() {
    this.companyForm.beforeImage = '';
    this.beforeStats = undefined;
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
        this.companyForm.afterImage = result.dataUrl;
        this.afterStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading after image in profile modal', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.companyForm.afterImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingAfter = false;
      }
    }
  }

  removeAfterImage() {
    this.companyForm.afterImage = '';
    this.afterStats = undefined;
  }
}

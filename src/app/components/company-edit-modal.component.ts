import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CompanyService, InteriorDesignCompany } from '../services/company.service';
import { ImageCompressorService } from '../services/image-compressor.service';

@Component({
  selector: 'app-company-edit-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content" style="max-width: 550px;">
        <div class="modal-header">
          <h3>Edit Design Company (Admin Mode)</h3>
          <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        
        <form (submit)="onSave($event)" style="display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;">
          <div class="modal-body">
            <div class="form-group">
              <label for="edit-name">Company Name *</label>
              <input type="text" id="edit-name" name="name" [(ngModel)]="editCompany.name" required>
            </div>
            <div class="form-group">
              <label for="edit-logo-file">Company Logo</label>
              <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.75rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                <i class="fa-solid fa-image" style="font-size: 1.25rem; color: var(--text-secondary); margin-bottom: 0.25rem;"></i>
                <p style="font-size: 0.75rem; color: var(--text-secondary);">Click to upload new logo image</p>
                <input type="file" id="edit-logo-file" accept="image/*" (change)="onLogoSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                
                <div *ngIf="isCompressingLogo" style="margin-top: 0.5rem; font-size: 0.75rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
                  <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                </div>

                <div *ngIf="editCompany.logo && !isCompressingLogo" style="margin-top: 0.5rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;">
                  <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                    <img [src]="editCompany.logo" style="width: 40px; height: 40px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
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
            
            <div class="form-row">
              <div class="form-group">
                <label for="edit-street">Local / Street *</label>
                <input type="text" id="edit-street" name="localStreet" [(ngModel)]="editCompany.localStreet" required>
              </div>
              <div class="form-group">
                <label for="edit-location">Location / Area *</label>
                <input type="text" id="edit-location" name="location" [(ngModel)]="editCompany.location" required>
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="edit-city">City *</label>
                <input type="text" id="edit-city" name="city" [(ngModel)]="editCompany.city" required>
              </div>
              <div class="form-group">
                <label for="edit-state">State *</label>
                <input type="text" id="edit-state" name="state" [(ngModel)]="editCompany.state" required>
              </div>
            </div>
            <div class="form-group">
              <label for="edit-contact">Contact Number *</label>
              <input type="text" id="edit-contact" name="contactNumber" [(ngModel)]="editCompany.contactNumber" required>
            </div>

            <div class="form-group">
              <label for="edit-email">Email Address</label>
              <input type="email" id="edit-email" name="email" [(ngModel)]="editCompany.email">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="edit-youtube">YouTube Link</label>
                <input type="text" id="edit-youtube" name="youtube" [(ngModel)]="editCompany.youtube">
              </div>
              <div class="form-group">
                <label for="edit-instagram">Instagram Link</label>
                <input type="text" id="edit-instagram" name="instagram" [(ngModel)]="editCompany.instagram">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="edit-facebook">Facebook Link</label>
                <input type="text" id="edit-facebook" name="facebook" [(ngModel)]="editCompany.facebook">
              </div>
              <div class="form-group">
                <label for="edit-whatsapp">WhatsApp Link</label>
                <input type="text" id="edit-whatsapp" name="whatsapp" [(ngModel)]="editCompany.whatsapp">
              </div>
            </div>
            <div class="form-group">
              <label for="edit-promo-video">Promo Video Link (MP4 URL)</label>
              <input type="text" id="edit-promo-video" name="promoVideo" [(ngModel)]="editCompany.promoVideo" placeholder="e.g. https://domain.com/ad-video.mp4">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="edit-before-file">Before Renovation Image</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.65rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                  <i class="fa-solid fa-image" style="font-size: 1.1rem; color: var(--text-secondary); margin-bottom: 0.15rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Upload Before Image</p>
                  <input type="file" id="edit-before-file" accept="image/*" (change)="onBeforeImageSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingBefore" style="margin-top: 0.4rem; font-size: 0.72rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="editCompany.beforeImage && !isCompressingBefore" style="margin-top: 0.5rem; display: flex; flex-direction: column; align-items: center; gap: 0.3rem;">
                    <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                      <img [src]="editCompany.beforeImage" style="width: 36px; height: 36px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; color: var(--success-color);">Loaded</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 14px; height: 14px; font-size: 0.6rem; background: rgba(255,255,255,0.1);" (click)="removeBeforeImage(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div *ngIf="beforeStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ beforeStats.original }} → <strong>{{ beforeStats.compressed }}</strong> (<span class="savings-highlight">{{ beforeStats.savings }}%</span>)</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label for="edit-after-file">After Design Image</label>
                <div class="file-upload-wrapper" style="border: 1px dashed var(--card-border); padding: 0.65rem; border-radius: 8px; text-align: center; cursor: pointer; background: rgba(255,255,255,0.01); position: relative;">
                  <i class="fa-solid fa-image" style="font-size: 1.1rem; color: var(--text-secondary); margin-bottom: 0.15rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Upload After Image</p>
                  <input type="file" id="edit-after-file" accept="image/*" (change)="onAfterImageSelected($event)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingAfter" style="margin-top: 0.4rem; font-size: 0.72rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="editCompany.afterImage && !isCompressingAfter" style="margin-top: 0.5rem; display: flex; flex-direction: column; align-items: center; gap: 0.3rem;">
                    <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                      <img [src]="editCompany.afterImage" style="width: 36px; height: 36px; border-radius: 6px; object-fit: cover; border: 1px solid var(--card-border);">
                      <span style="font-size: 0.75rem; color: var(--success-color);">Loaded</span>
                      <button type="button" class="close-btn" style="display: inline-flex; width: 14px; height: 14px; font-size: 0.6rem; background: rgba(255,255,255,0.1);" (click)="removeAfterImage(); $event.stopPropagation()"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div *ngIf="afterStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ afterStats.original }} → <strong>{{ afterStats.compressed }}</strong> (<span class="savings-highlight">{{ afterStats.savings }}%</span>)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="form-group">
              <label for="edit-desc">Company Description / Marketing Highlights</label>
              <textarea id="edit-desc" name="description" [(ngModel)]="editCompany.description" placeholder="Describe your studio's story, cabinetry standards, spatial planning expertise, preferred styles..." rows="3" style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); background: var(--input-bg); color: var(--text-primary); font-family: inherit; font-size: 0.85rem; box-sizing: border-box;"></textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="edit-ev1">Extra Video Reel 1</label>
                <input type="text" id="edit-ev1" name="extraVideo1" [(ngModel)]="editCompany.extraVideo1" placeholder="YouTube/Instagram URL">
              </div>
              <div class="form-group">
                <label for="edit-ev2">Extra Video Reel 2</label>
                <input type="text" id="edit-ev2" name="extraVideo2" [(ngModel)]="editCompany.extraVideo2" placeholder="YouTube/Instagram URL">
              </div>
            </div>
            <div class="form-group">
              <label for="edit-ev3">Extra Video Reel 3</label>
              <input type="text" id="edit-ev3" name="extraVideo3" [(ngModel)]="editCompany.extraVideo3" placeholder="YouTube/Instagram URL">
            </div>

            <div class="form-group">
              <label for="edit-pwd">Change Password (Leave blank to keep current)</label>
              <input type="password" id="edit-pwd" name="password" [(ngModel)]="editCompany.password" placeholder="••••••••">
            </div>

            <div *ngIf="errorMessage" class="form-warning">
              <i class="fa-solid fa-circle-exclamation"></i> {{ errorMessage }}
            </div>
          </div>
          
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class CompanyEditModalComponent implements OnInit {
  @Input() company!: InteriorDesignCompany;
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<void>();

  editCompany: InteriorDesignCompany = {
    name: '', logo: '', state: '', city: '', location: '', localStreet: '', youtube: '', instagram: '', facebook: '', whatsapp: '', beforeImage: '', afterImage: '', promoVideo: '', contactNumber: '', email: '', password: '', description: '', extraVideo1: '', extraVideo2: '', extraVideo3: ''
  };
  errorMessage = '';

  logoStats?: { original: string; compressed: string; savings: number };
  beforeStats?: { original: string; compressed: string; savings: number };
  afterStats?: { original: string; compressed: string; savings: number };
  isCompressingLogo = false;
  isCompressingBefore = false;
  isCompressingAfter = false;

  constructor(
    private companyService: CompanyService,
    private imageCompressor: ImageCompressorService
  ) {}

  ngOnInit() {
    // Clone properties to avoid direct mutations
    this.editCompany = {
      id: this.company.id,
      name: this.company.name,
      logo: this.company.logo,
      state: this.company.state,
      city: this.company.city,
      location: this.company.location,
      localStreet: this.company.localStreet || '',
      youtube: this.company.youtube || '',
      instagram: this.company.instagram || '',
      facebook: this.company.facebook || '',
      whatsapp: this.company.whatsapp || '',
      beforeImage: this.company.beforeImage || '',
      afterImage: this.company.afterImage || '',
      promoVideo: this.company.promoVideo || '',
      contactNumber: this.company.contactNumber,
      email: this.company.email,
      password: '', // Keep password empty unless changing
      description: this.company.description || '',
      extraVideo1: this.company.extraVideo1 || '',
      extraVideo2: this.company.extraVideo2 || '',
      extraVideo3: this.company.extraVideo3 || ''
    };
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

    if (!this.editCompany.id) return;

    this.companyService.updateCompany(this.editCompany.id, this.editCompany).subscribe({
      next: () => {
        this.success.emit();
        this.closeModal();
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to update company details.';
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
        this.editCompany.logo = result.dataUrl;
        this.logoStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading logo in company edit modal', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.editCompany.logo = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingLogo = false;
      }
    }
  }

  removeLogo() {
    this.editCompany.logo = '';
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
        this.editCompany.beforeImage = result.dataUrl;
        this.beforeStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading before image in company edit modal', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.editCompany.beforeImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingBefore = false;
      }
    }
  }

  removeBeforeImage() {
    this.editCompany.beforeImage = '';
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
        this.editCompany.afterImage = result.dataUrl;
        this.afterStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading after image in company edit modal', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.editCompany.afterImage = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingAfter = false;
      }
    }
  }

  removeAfterImage() {
    this.editCompany.afterImage = '';
    this.afterStats = undefined;
  }
}

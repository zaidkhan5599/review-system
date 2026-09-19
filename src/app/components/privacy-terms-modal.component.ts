import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-privacy-terms-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content modal-content-wide" (click)="$event.stopPropagation()" style="max-width: 820px; max-height: 90vh;">
        
        <!-- MODAL HEADER -->
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 38px; height: 38px; border-radius: 8px; background: rgba(201, 147, 59, 0.12); display: flex; align-items: center; justify-content: center; color: #c9933b; font-size: 1.15rem;">
              <i class="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <h3 style="margin: 0; font-size: 1.35rem;">Privacy Policy, Terms & PII Consent</h3>
              <p style="margin: 0; font-size: 0.75rem; color: var(--text-secondary);">Compliance with DPDP Act 2023, IT Act 2000 & Platform Ethics Standards</p>
            </div>
          </div>
          <button class="close-btn" (click)="closeModal()" aria-label="Close dialog"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <!-- TAB NAVIGATION -->
        <div class="policy-tabs-nav">
          <button class="policy-tab-item" [class.active]="activeTab === 'pii'" (click)="activeTab = 'pii'">
            <i class="fa-solid fa-id-card"></i> 1. PII & Data Held
          </button>
          <button class="policy-tab-item" [class.active]="activeTab === 'security'" (click)="activeTab = 'security'">
            <i class="fa-solid fa-lock"></i> 2. Purpose & Safeguards
          </button>
          <button class="policy-tab-item" [class.active]="activeTab === 'terms'" (click)="activeTab = 'terms'">
            <i class="fa-solid fa-file-contract"></i> 3. Terms of Service
          </button>
          <button class="policy-tab-item" [class.active]="activeTab === 'rights'" (click)="activeTab = 'rights'">
            <i class="fa-solid fa-user-shield"></i> 4. Your Rights & Grievance
          </button>
        </div>

        <!-- MODAL BODY -->
        <div class="modal-body" style="gap: 1.25rem; font-size: 0.88rem; line-height: 1.6; color: var(--text-primary);">
          
          <!-- TAB 1: PII & DATA HELD -->
          <div *ngIf="activeTab === 'pii'" class="policy-content-pane">
            <div class="policy-highlight-box">
              <i class="fa-solid fa-circle-info"></i>
              <div>
                <strong>Transparency in Data Collection:</strong> We collect only the minimum necessary Personally Identifiable Information (PII) to authenticate accounts, prevent fake reviews, and connect homeowners with verified interior designers.
              </div>
            </div>

            <h4 class="policy-section-title"><i class="fa-solid fa-table-list"></i> Categories of Data Processed</h4>
            
            <div class="policy-grid-2col">
              <div class="policy-card-block">
                <h5><i class="fa-solid fa-user"></i> Full Name & Display Alias</h5>
                <p>Used to address you on official communications and attribute authored customer reviews on company profiles.</p>
                <span class="policy-badge-public">Publicly Visible on Reviews</span>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-envelope"></i> Verified Email Address</h5>
                <p>Used strictly for 2FA/OTP login authentication, critical account notices, and password resets.</p>
                <span class="policy-badge-private">Strictly Private & Encrypted</span>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-phone"></i> 10-Digit Mobile Number</h5>
                <p>Prevents sybil account generation, duplicate registration, and enables authorized direct communication.</p>
                <span class="policy-badge-private">Strictly Private & Encrypted</span>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-clock-rotate-left"></i> Review History & Monthly Rate Limiting</h5>
                <p>Review timestamps per email address are tracked to enforce a 1-review per company per month policy.</p>
                <span class="policy-badge-admin">Audit & Anti-Fraud Security Only</span>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-location-dot"></i> Studio Physical Address & Location</h5>
                <p>City, state, local street, and area coordinates used to index design studios in local search directories.</p>
                <span class="policy-badge-public">Public Studio Directory</span>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-clipboard-list"></i> BoQ Estimations & Consultation Briefs</h5>
                <p>Project room specifications, apartment layouts, and budget ranges submitted in consultation requests.</p>
                <span class="policy-badge-scoped">Shared Exclusively with Selected Studios</span>
              </div>
            </div>
          </div>

          <!-- TAB 2: PURPOSE & SECURITY SAFEGUARDS -->
          <div *ngIf="activeTab === 'security'" class="policy-content-pane">
            <h4 class="policy-section-title"><i class="fa-solid fa-bullseye"></i> Why This Data Is Required</h4>
            
            <ul class="policy-bullet-list">
              <li>
                <strong>Identity Binding & Sybil Defense:</strong> By validating email and mobile ownership via one-time passwords (OTP), we eliminate automated bot accounts, review farm syndicates, and competitor sabotage.
              </li>
              <li>
                <strong>Verified Review Integrity:</strong> Invoices and transaction identifiers authenticate that a review reflects a real, executed interior design contract.
              </li>
              <li>
                <strong>Two-Sided Marketplace Facilitation:</strong> In the Quotes & RFQ system, interior studios need verified project briefs and client contact channels to return turnkey commercial bids.
              </li>
              <li>
                <strong>Statutory Compliance:</strong> Compliance with the Indian <em>Digital Personal Data Protection Act, 2023 (DPDP Act)</em> and <em>Information Technology Act, 2000</em>.
              </li>
            </ul>

            <h4 class="policy-section-title" style="margin-top: 1.25rem;"><i class="fa-solid fa-lock"></i> Technical Security Architecture</h4>
            
            <div class="policy-security-banner">
              <div class="security-pillar">
                <i class="fa-solid fa-key"></i>
                <h6>Bcrypt Cryptographic Hashing</h6>
                <p>Passwords are salted and hashed using 10 rounds of bcrypt. Plaintext passwords are never logged or stored.</p>
              </div>
              <div class="security-pillar">
                <i class="fa-solid fa-shield-virus"></i>
                <h6>Zero Third-Party Data Selling</h6>
                <p>We do not monetize personal data, license user profiles to data brokers, or deliver targeted ads.</p>
              </div>
              <div class="security-pillar">
                <i class="fa-solid fa-fingerprint"></i>
                <h6>Stateless JWT Security</h6>
                <p>Session authentication uses tamper-proof signed JSON Web Tokens with automatic cryptographic expiration.</p>
              </div>
            </div>
          </div>

          <!-- TAB 3: TERMS OF SERVICE -->
          <div *ngIf="activeTab === 'terms'" class="policy-content-pane">
            <h4 class="policy-section-title"><i class="fa-solid fa-scale-balanced"></i> Code of Conduct & Review Integrity</h4>
            
            <div class="policy-card-block" style="margin-bottom: 0.85rem;">
              <h5 style="color: var(--text-primary);"><i class="fa-solid fa-check-double"></i> 1. Review Authenticity Commitment</h5>
              <p>You agree that all submitted reviews reflect genuine, first-hand experiences with the design studio. Fabricating reviews, accepting compensation for reviews, or reviewing your own company or competitor is strictly prohibited and subject to account termination.</p>
            </div>

            <div class="policy-card-block" style="margin-bottom: 0.85rem;">
              <h5 style="color: var(--text-primary);"><i class="fa-solid fa-ban"></i> 2. Prohibited Content</h5>
              <p>Users shall not post defamatory, abusive, obscene, or racially offensive language, or infringe upon the copyright or intellectual property rights of any interior designer or third party.</p>
            </div>

            <div class="policy-card-block">
              <h5 style="color: var(--text-primary);"><i class="fa-solid fa-gavel"></i> 3. Moderation & Platform Discretion</h5>
              <p>The platform employs automated spam keyword filters, Jaccard text similarity algorithms, and community moderation flags. Platform administrators reserve the right to moderate, unverify, or remove content that violates integrity standards.</p>
            </div>
          </div>

          <!-- TAB 4: DATA PRINCIPAL RIGHTS & GRIEVANCE -->
          <div *ngIf="activeTab === 'rights'" class="policy-content-pane">
            <h4 class="policy-section-title"><i class="fa-solid fa-hand-holding-heart"></i> Your Rights as a Data Principal</h4>
            <p>Under the DPDP Act 2023 and global privacy frameworks, you retain complete sovereignty over your personal data:</p>

            <div class="policy-grid-2col" style="margin-top: 0.75rem;">
              <div class="policy-card-block">
                <h5><i class="fa-solid fa-eye"></i> Right to Access</h5>
                <p>You can inspect all personal details, authored reviews, saved idea boards, and submitted quotation requests at any time via your user profile.</p>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-pen-to-square"></i> Right to Rectification</h5>
                <p>You have the right to update or correct inaccurate personal information, business addresses, or studio media files through profile settings.</p>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-trash-can"></i> Right to Erasure / Deletion</h5>
                <p>You may request the permanent deletion of your account and associated PII by contacting our Grievance Officer.</p>
              </div>

              <div class="policy-card-block">
                <h5><i class="fa-solid fa-arrow-rotate-left"></i> Right to Withdraw Consent</h5>
                <p>You may withdraw your consent for quotation sharing or promotional notifications at any time.</p>
              </div>
            </div>

            <div class="grievance-contact-box" style="margin-top: 1.25rem;">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <i class="fa-solid fa-envelope-open-text" style="font-size: 1.5rem; color: #c9933b;"></i>
                <div>
                  <h6 style="margin: 0; font-size: 0.88rem; font-weight: 700;">Designated Grievance & Data Protection Officer</h6>
                  <p style="margin: 0; font-size: 0.78rem; color: var(--text-secondary);">Office of Privacy & Legal Compliance • Design My Interior Platform</p>
                </div>
              </div>
              <div style="margin-top: 0.75rem; font-size: 0.8rem; display: flex; flex-wrap: wrap; gap: 1rem;">
                <span><strong>Email:</strong> <a href="mailto:privacy@genuinereviews.com" style="color: var(--text-primary);">privacy&#64;genuinereviews.com</a></span>
                <span><strong>Response Window:</strong> Within 48 business hours</span>
              </div>
            </div>
          </div>

        </div>

        <!-- MODAL FOOTER -->
        <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; color: var(--text-secondary);">
            <i class="fa-solid fa-shield-check" style="color: var(--success-color);"></i>
            <span>Policy Version: 2026.1 (Effective September 2026)</span>
          </div>
          <button type="button" class="btn btn-primary" (click)="closeModal()">
            <i class="fa-solid fa-check"></i> I Understand & Acknowledge
          </button>
        </div>

      </div>
    </div>
  `
})
export class PrivacyTermsModalComponent {
  @Input() activeTab: 'pii' | 'security' | 'terms' | 'rights' = 'pii';
  @Output() close = new EventEmitter<void>();

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('modal-backdrop')) {
      this.closeModal();
    }
  }

  closeModal() {
    this.close.emit();
  }
}

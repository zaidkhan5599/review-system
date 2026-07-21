import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewerService, Reviewer } from '../services/reviewer.service';

@Component({
  selector: 'app-admin-reviewers-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content" style="max-width: 680px; max-height: 85vh; display: flex; flex-direction: column;">
        <div class="modal-header">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <i class="fa-solid fa-users-gear" style="color: var(--primary-accent); font-size: 1.25rem;"></i>
            <h3 style="margin: 0;">Manage Registered Reviewers (Admin Mode)</h3>
          </div>
          <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div class="modal-body" style="overflow-y: auto; flex: 1; padding: 1.25rem;">
          
          <!-- EDIT FORM VIEW -->
          <div *ngIf="selectedReviewer" style="background: rgba(255, 255, 255, 0.02); border: 1px solid var(--card-border); border-radius: 10px; padding: 1rem; margin-bottom: 1.25rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; border-bottom: 1px solid var(--card-border); padding-bottom: 0.5rem;">
              <h4 style="margin: 0; font-size: 0.95rem; color: var(--primary-accent);">
                <i class="fa-solid fa-user-pen"></i> Editing Reviewer ID #{{ selectedReviewer.id }}
              </h4>
              <button type="button" class="btn btn-secondary" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" (click)="cancelEdit()">
                <i class="fa-solid fa-xmark"></i> Cancel Edit
              </button>
            </div>

            <form (submit)="onSaveReviewer($event)">
              <div class="form-row">
                <div class="form-group">
                  <label for="rev-name">Full Name *</label>
                  <input type="text" id="rev-name" name="name" [(ngModel)]="editForm.name" required>
                </div>
                <div class="form-group">
                  <label for="rev-email">Email Address *</label>
                  <input type="email" id="rev-email" name="email" [(ngModel)]="editForm.email" required>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="rev-mobile">Mobile Number (10 digits) *</label>
                  <input type="text" id="rev-mobile" name="mobileNumber" [(ngModel)]="editForm.mobileNumber" required>
                </div>
                <div class="form-group">
                  <label for="rev-pwd">Reset Password (Optional)</label>
                  <input type="password" id="rev-pwd" name="password" [(ngModel)]="editForm.password" placeholder="Leave blank to keep current">
                </div>
              </div>

              <div *ngIf="errorMessage" class="form-warning" style="margin-top: 0.5rem;">
                <i class="fa-solid fa-circle-exclamation"></i> {{ errorMessage }}
              </div>

              <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.75rem;">
                <button type="button" class="btn btn-secondary" (click)="cancelEdit()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Reviewer Changes</button>
              </div>
            </form>
          </div>

          <!-- SEARCH & TABLE LIST VIEW -->
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem;">
            <div style="position: relative; flex: 1;">
              <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-secondary); font-size: 0.85rem;"></i>
              <input 
                type="text" 
                placeholder="Search reviewers by name, email, or mobile..." 
                [(ngModel)]="searchQuery" 
                (ngModelChange)="applyFilter()"
                style="padding-left: 2.25rem; font-size: 0.85rem; width: 100%; border-radius: 6px;"
              >
            </div>
            <span style="font-size: 0.8rem; color: var(--text-secondary); white-space: nowrap;">
              Total: <strong>{{ filteredReviewers.length }}</strong> reviewers
            </span>
          </div>

          <div *ngIf="isLoading" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
            <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
            <p>Loading reviewers list...</p>
          </div>

          <div *ngIf="!isLoading && filteredReviewers.length === 0" style="text-align: center; padding: 2rem; border: 1px dashed var(--card-border); border-radius: 8px; color: var(--text-secondary);">
            <i class="fa-solid fa-users-slash" style="font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
            <p>No registered reviewers found matching your search query.</p>
          </div>

          <div *ngIf="!isLoading && filteredReviewers.length > 0" class="table-responsive" style="border: 1px solid var(--card-border); border-radius: 8px; overflow: hidden;">
            <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem; text-align: left;">
              <thead>
                <tr style="background: rgba(255, 255, 255, 0.05); border-bottom: 1px solid var(--card-border);">
                  <th style="padding: 0.65rem 0.75rem;">ID</th>
                  <th style="padding: 0.65rem 0.75rem;">Name</th>
                  <th style="padding: 0.65rem 0.75rem;">Email</th>
                  <th style="padding: 0.65rem 0.75rem;">Mobile</th>
                  <th style="padding: 0.65rem 0.75rem; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let rev of filteredReviewers" style="border-bottom: 1px solid rgba(255, 255, 255, 0.04);">
                  <td style="padding: 0.65rem 0.75rem; font-weight: 600; color: var(--primary-accent);">#{{ rev.id }}</td>
                  <td style="padding: 0.65rem 0.75rem; font-weight: 500;">{{ rev.name }}</td>
                  <td style="padding: 0.65rem 0.75rem; color: var(--text-secondary);">{{ rev.email }}</td>
                  <td style="padding: 0.65rem 0.75rem; color: var(--text-secondary);">{{ rev.mobileNumber }}</td>
                  <td style="padding: 0.65rem 0.75rem; text-align: right;">
                    <div style="display: flex; gap: 0.35rem; justify-content: flex-end;">
                      <button 
                        type="button" 
                        class="btn btn-primary" 
                        style="padding: 0.25rem 0.5rem; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 0.25rem;"
                        (click)="editReviewer(rev)"
                      >
                        <i class="fa-solid fa-pen"></i> Edit
                      </button>
                      <button 
                        type="button" 
                        class="btn btn-secondary" 
                        style="padding: 0.25rem 0.5rem; font-size: 0.75rem; color: #ef4444; border-color: rgba(239, 68, 68, 0.3);"
                        (click)="deleteReviewer(rev)"
                      >
                        <i class="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>

        <div class="modal-footer" style="padding: 0.75rem 1.25rem;">
          <button type="button" class="btn btn-secondary" (click)="closeModal()">Close</button>
        </div>
      </div>
    </div>
  `
})
export class AdminReviewersModalComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<string>();

  reviewers: Reviewer[] = [];
  filteredReviewers: Reviewer[] = [];
  searchQuery = '';
  isLoading = true;
  errorMessage = '';

  selectedReviewer: Reviewer | null = null;
  editForm = {
    name: '',
    email: '',
    mobileNumber: '',
    password: ''
  };

  constructor(private reviewerService: ReviewerService) {}

  ngOnInit() {
    this.fetchReviewers();
  }

  fetchReviewers() {
    this.isLoading = true;
    this.reviewerService.getAllReviewers().subscribe({
      next: (data) => {
        this.reviewers = data;
        this.applyFilter();
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to fetch reviewers.';
        this.isLoading = false;
      }
    });
  }

  applyFilter() {
    if (!this.searchQuery.trim()) {
      this.filteredReviewers = [...this.reviewers];
    } else {
      const query = this.searchQuery.toLowerCase().trim();
      this.filteredReviewers = this.reviewers.filter(r =>
        r.name.toLowerCase().includes(query) ||
        r.email.toLowerCase().includes(query) ||
        r.mobileNumber.includes(query)
      );
    }
  }

  editReviewer(rev: Reviewer) {
    this.selectedReviewer = rev;
    this.editForm = {
      name: rev.name,
      email: rev.email,
      mobileNumber: rev.mobileNumber,
      password: ''
    };
    this.errorMessage = '';
  }

  cancelEdit() {
    this.selectedReviewer = null;
    this.errorMessage = '';
  }

  onSaveReviewer(event: Event) {
    event.preventDefault();
    this.errorMessage = '';

    if (!this.selectedReviewer) return;

    this.reviewerService.updateReviewer(this.selectedReviewer.id, this.editForm).subscribe({
      next: () => {
        this.updated.emit(`Updated profile for reviewer: ${this.editForm.name}`);
        this.selectedReviewer = null;
        this.fetchReviewers();
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to update reviewer profile.';
      }
    });
  }

  deleteReviewer(rev: Reviewer) {
    if (!confirm(`Are you sure you want to delete reviewer "${rev.name}" (${rev.email})?`)) return;

    this.reviewerService.deleteReviewer(rev.id).subscribe({
      next: () => {
        this.updated.emit(`Deleted reviewer: ${rev.name}`);
        if (this.selectedReviewer?.id === rev.id) {
          this.selectedReviewer = null;
        }
        this.fetchReviewers();
      },
      error: (err) => {
        alert(err.error?.error || 'Failed to delete reviewer.');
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
}

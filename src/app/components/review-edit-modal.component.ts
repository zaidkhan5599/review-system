import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CompanyService, Review } from '../services/company.service';

@Component({
  selector: 'app-review-edit-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="onBackdropClick($event)">
      <div class="modal-content" style="max-width: 500px;">
        <div class="modal-header">
          <h3>Edit Review (Admin Mode)</h3>
          <button class="close-btn" (click)="closeModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        
        <form (submit)="onSave($event)" style="display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;">
          <div class="modal-body">
            <div class="form-group">
              <label>Reviewer Name</label>
              <input type="text" [value]="review.reviewerName" disabled style="background: rgba(255,255,255,0.03);">
            </div>
            
            <div class="form-group">
              <label for="edit-rating">Rating (1 to 5 Stars) *</label>
              <select id="edit-rating" name="rating" [(ngModel)]="editData.rating" required>
                <option [value]="1">1 Star</option>
                <option [value]="2">2 Stars</option>
                <option [value]="3">3 Stars</option>
                <option [value]="4">4 Stars</option>
                <option [value]="5">5 Stars</option>
              </select>
            </div>

            <div class="form-group">
              <label for="edit-comment">Comment Details *</label>
              <textarea id="edit-comment" name="comment" [(ngModel)]="editData.comment" rows="3" required></textarea>
            </div>

            <div class="form-row">
              <div class="form-group" style="flex-direction: row; align-items: center; gap: 0.5rem; padding-top: 0.5rem;">
                <input type="checkbox" id="edit-verified" name="verified" [(ngModel)]="editData.verified" style="width: auto;">
                <label for="edit-verified" style="cursor: pointer;">Verified Purchase Client</label>
              </div>
              <div class="form-group">
                <label for="edit-status">Status *</label>
                <select id="edit-status" name="status" [(ngModel)]="editData.status" required>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="UNVERIFIED">UNVERIFIED</option>
                  <option value="FLAGGED">FLAGGED</option>
                </select>
              </div>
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
export class ReviewEditModalComponent implements OnInit {
  @Input() review!: Review;
  @Output() close = new EventEmitter<void>();
  @Output() success = new EventEmitter<void>();

  editData = {
    rating: 5,
    comment: '',
    verified: false,
    status: 'UNVERIFIED'
  };
  errorMessage = '';

  constructor(private companyService: CompanyService) {}

  ngOnInit() {
    this.editData = {
      rating: this.review.rating,
      comment: this.review.comment,
      verified: this.review.verified || false,
      status: this.review.status || 'UNVERIFIED'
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

    if (!this.review.id) return;

    this.companyService.updateReview(this.review.id, this.editData).subscribe({
      next: () => {
        this.success.emit();
        this.closeModal();
      },
      error: (err) => {
        this.errorMessage = err.error?.error || 'Failed to update review details.';
      }
    });
  }
}

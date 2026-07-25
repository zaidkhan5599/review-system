import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, User } from './services/auth.service';
import { CompanyService, InteriorDesignCompany, Review } from './services/company.service';
import { AuthModalComponent } from './components/auth-modal.component';
import { CompanyEditModalComponent } from './components/company-edit-modal.component';
import { ReviewEditModalComponent } from './components/review-edit-modal.component';
import { AdminReviewersModalComponent } from './components/admin-reviewers-modal.component';
import { UserProfileModalComponent } from './components/user-profile-modal.component';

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
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AuthModalComponent,
    CompanyEditModalComponent,
    ReviewEditModalComponent,
    AdminReviewersModalComponent,
    UserProfileModalComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  // State
  allCompanies: InteriorDesignCompany[] = [];
  filteredCompanies: InteriorDesignCompany[] = [];
  locationTree: StateNode[] = [];
  toasts: Toast[] = [];
  toastIdCounter = 0;
  sliderValue = 50;

  // Filters
  locationFilter = { state: null as string | null, city: null as string | null, location: null as string | null };
  searchFilter = '';
  ratingFilter = 0; // 0 = All, 4 = 4+, 5 = 5 only

  // Modals state
  isAuthModalOpen = false;
  isDetailsModalOpen = false;
  isOtpModalOpen = false;
  isEditCompanyModalOpen = false;
  isEditReviewModalOpen = false;
  isAdminReviewersModalOpen = false;
  isProfileModalOpen = false;
  isSidebarCollapsed = false;

  // Active items in modal
  activeCompany: InteriorDesignCompany | null = null;
  activeReviewForEdit: Review | null = null;
  activeCompanyForEdit: InteriorDesignCompany | null = null;

  // Review submission form state
  newReview = {
    rating: 5,
    comment: '',
    invoiceNumber: '',
    uploadedInvoiceName: ''
  };
  selectedInvoiceFile: string | null = null;
  reviewerDuplicateWarning = false;

  // OTP Validation state
  simulatedOtpCode = '';
  pendingReviewPayload: any = null;
  otpInput = '';
  otpError = false;


  // Signals/Properties from Auth
  currentUser: any;

  constructor(
    private authService: AuthService,
    private companyService: CompanyService
  ) {
    this.currentUser = this.authService.currentUser;
  }

  ngOnInit() {
    this.fetchCompanies();
    this.checkSession();
  }

  checkSession() {
    this.authService.checkSession().subscribe({
      next: () => {},
      error: () => {}
    });
  }

  fetchCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (data) => {
        this.allCompanies = data;
        this.buildLocationTree();
        this.applyFilters();
        
        // Refresh active company in details modal if it's currently open
        if (this.isDetailsModalOpen && this.activeCompany) {
          const fresh = this.allCompanies.find(c => c.id === this.activeCompany!.id);
          if (fresh) {
            this.activeCompany = fresh;
          }
        }
      },
      error: () => {
        this.showToast('Failed to load design companies.', 'error');
      }
    });
  }

  // Location Tree builder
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

    // Build the sorted nodes list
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
    
    // Auto expand the tree node that was selected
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
    this.applyFilters();
  }

  applyFilters() {
    this.filteredCompanies = this.allCompanies.filter(company => {
      // 1. Location match
      if (this.locationFilter.state && company.state.trim().toLowerCase() !== this.locationFilter.state.toLowerCase()) return false;
      if (this.locationFilter.city && company.city.trim().toLowerCase() !== this.locationFilter.city.toLowerCase()) return false;
      if (this.locationFilter.location && company.location.trim().toLowerCase() !== this.locationFilter.location.toLowerCase()) return false;

      // 2. Search match
      if (this.searchFilter && !company.name.toLowerCase().includes(this.searchFilter.toLowerCase())) return false;

      // 3. Rating match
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
    this.applyFilters();
  }

  // Toasts
  showToast(message: string, type: 'success' | 'error' = 'success') {
    const id = this.toastIdCounter++;
    this.toasts.push({ id, message, type });
    
    // Auto dismiss after 4s
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 4000);
  }

  // Modals controls
  openDetailsModal(company: InteriorDesignCompany) {
    this.activeCompany = company;
    this.resetReviewForm();
    this.isDetailsModalOpen = true;
  }

  closeDetailsModal() {
    this.isDetailsModalOpen = false;
    this.activeCompany = null;
  }

  openWriteReviewFromCard(company: InteriorDesignCompany) {
    this.openDetailsModal(company);
  }


  // Authentication triggers
  openAuthModal() {
    this.isAuthModalOpen = true;
  }

  closeAuthModal() {
    this.isAuthModalOpen = false;
    this.fetchCompanies();
  }

  onAuthSuccess() {
    this.showToast('Successfully logged in!');
    this.fetchCompanies(); // Refresh data to see user checks
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => {
        this.showToast('Successfully logged out.');
        this.fetchCompanies();
        this.closeDetailsModal();
      }
    });
  }

  // Review Form Controls
  resetReviewForm() {
    this.newReview = {
      rating: 5,
      comment: '',
      invoiceNumber: '',
      uploadedInvoiceName: ''
    };
    this.selectedInvoiceFile = null;
    this.reviewerDuplicateWarning = false;
  }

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

  validateReviewerName(name: string) {
    if (!this.activeCompany || !this.currentUser()) return;
    
    // Since names are locked to the user profile, check if this user already reviewed this company
    this.reviewerDuplicateWarning = (this.activeCompany.reviews || []).some(
      r => r.reviewerName.trim().toLowerCase() === name.trim().toLowerCase()
    );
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

  submitNewReview(event: Event) {
    event.preventDefault();
    if (!this.activeCompany) return;

    // Check duplicate
    const reviews = this.activeCompany.reviews || [];
    const isDuplicate = reviews.some(r => r.reviewerName.toLowerCase().trim() === this.currentUser()?.name.toLowerCase().trim());
    if (isDuplicate) {
      this.showToast('You have already submitted a review for this company.', 'error');
      return;
    }

    // OTP Identity verification
    this.pendingReviewPayload = {
      reviewerName: this.currentUser()?.name,
      email: this.currentUser()?.email,
      rating: this.newReview.rating,
      comment: this.newReview.comment,
      invoiceNumber: this.newReview.invoiceNumber,
      uploadedInvoiceName: this.selectedInvoiceFile
    };

    // Generate 4 digit OTP code
    this.simulatedOtpCode = Math.floor(1000 + Math.random() * 9000).toString();
    this.otpInput = '';
    this.otpError = false;
    
    // Display OTP Toast for easy developer/reviewer simulation testing
    this.showToast(`[Security Code] Check your inbox: OTP is ${this.simulatedOtpCode}`);
    this.isOtpModalOpen = true;
  }

  confirmOtp() {
    if (this.otpInput.trim() !== this.simulatedOtpCode) {
      this.otpError = true;
      return;
    }

    if (!this.activeCompany?.id) return;

    this.companyService.addReview(this.activeCompany.id, this.pendingReviewPayload).subscribe({
      next: (savedReview) => {
        this.showToast('Review submitted successfully!');
        this.isOtpModalOpen = false;
        this.resetReviewForm();
        this.fetchCompanies(); // Reload grid and current company modal reviews
      },
      error: (err) => {
        const errorMsg = err.error?.error || 'Failed to submit review.';
        this.showToast(errorMsg, 'error');
        this.isOtpModalOpen = false;
      }
    });
  }

  // Admin and Moderation Controls
  handleFlagReview(review: Review) {
    if (!review.id) return;
    this.companyService.flagReview(review.id).subscribe({
      next: () => {
        this.showToast('Review flagged.');
        this.fetchCompanies();
      },
      error: () => this.showToast('Could not flag review.', 'error')
    });
  }

  handleVerifyReview(review: Review) {
    if (!review.id) return;
    this.companyService.verifyReview(review.id).subscribe({
      next: () => {
        this.showToast('Review verification approved!');
        this.fetchCompanies();
      },
      error: () => this.showToast('Could not verify review.', 'error')
    });
  }

  handleDeleteReview(review: Review) {
    if (!review.id || !confirm('Are you sure you want to delete this review?')) return;
    this.companyService.deleteReview(review.id).subscribe({
      next: () => {
        this.showToast('Review deleted successfully.');
        this.fetchCompanies();
      },
      error: () => this.showToast('Could not delete review.', 'error')
    });
  }

  // Admin edit modals triggers
  openAdminEditCompany(company: InteriorDesignCompany) {
    if (this.currentUser()?.role !== 'ADMIN') {
      this.showToast('Access denied. Admin role required.', 'error');
      return;
    }
    this.activeCompanyForEdit = company;
    this.isEditCompanyModalOpen = true;
  }

  closeAdminEditCompany() {
    this.isEditCompanyModalOpen = false;
    this.activeCompanyForEdit = null;
  }

  openAdminEditReview(review: Review) {
    if (this.currentUser()?.role !== 'ADMIN') {
      this.showToast('Access denied. Admin role required.', 'error');
      return;
    }
    this.activeReviewForEdit = review;
    this.isEditReviewModalOpen = true;
  }

  closeAdminEditReview() {
    this.isEditReviewModalOpen = false;
    this.activeReviewForEdit = null;
  }

  openAdminReviewersModal() {
    if (this.currentUser()?.role !== 'ADMIN') {
      this.showToast('Access denied. Admin role required.', 'error');
      return;
    }
    this.isAdminReviewersModalOpen = true;
  }

  closeAdminReviewersModal() {
    this.isAdminReviewersModalOpen = false;
  }

  onReviewersUpdated(message: string) {
    this.showToast(message, 'success');
  }

  openProfileModal() {
    if (!this.currentUser()) {
      this.showToast('Please log in first.', 'error');
      return;
    }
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


  // Helpers
  getStarsArray(rating: number): number[] {
    const fullStars = Math.floor(rating);
    const half = rating % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - fullStars - half;
    
    const arr = [];
    for (let i = 0; i < fullStars; i++) arr.push(1); // 1 = full
    if (half) arr.push(0.5); // 0.5 = half
    for (let i = 0; i < empty; i++) arr.push(0); // 0 = empty
    return arr;
  }

  getBreakdownPercentage(rating: number): number {
    if (!this.activeCompany || !this.activeCompany.reviews || this.activeCompany.reviews.length === 0) return 0;
    const count = this.activeCompany.reviews.filter(r => r.rating === rating).length;
    return Math.round((count / this.activeCompany.reviews.length) * 100);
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
}

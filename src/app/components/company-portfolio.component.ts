import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AuthService } from '../services/auth.service';
import { CompanyService, InteriorDesignCompany, PortfolioItem } from '../services/company.service';
import { MarketplaceService, IdeaBoard } from '../services/marketplace.service';
import { ImageCompressorService } from '../services/image-compressor.service';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

@Component({
  selector: 'app-company-portfolio',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
            <i class="fa-solid fa-arrow-left"></i> Back to Profile
          </button>
        </div>
      </header>

      <!-- MAIN PORTFOLIO BODY -->
      <div *ngIf="loading" class="empty-state" style="margin: auto; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 50vh;">
        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 2.5rem; color: var(--text-primary); margin-bottom: 1rem;"></i>
        <h3>Loading Portfolio Showcase...</h3>
      </div>

      <main *ngIf="!loading && company" class="portfolio-container">
        
        <!-- HEADER BLOCK -->
        <div class="portfolio-header">
          <div class="company-brand-row">
            <div class="company-logo-frame">
              <img *ngIf="company.logo" [src]="company.logo" alt="{{ company.name }} logo">
              <span *ngIf="!company.logo" class="logo-placeholder">
                {{ company.name.substring(0, 2).toUpperCase() }}
              </span>
            </div>
            <div class="brand-text">
              <h1 class="brand-title">{{ company.name }}</h1>
              <p class="brand-subtitle">Studio Portfolio & Premium Design Case Studies</p>
            </div>
          </div>

          <!-- Add Project CTA (Visible to Owner only) -->
          <div *ngIf="isOwner()" class="owner-controls">
            <button class="btn-add-project" (click)="openAddModal()">
              <i class="fa-solid fa-circle-plus"></i> Publish New Work
            </button>
          </div>
        </div>

        <!-- CATEGORY TABS -->
        <div class="tabs-row">
          <button 
            *ngFor="let tab of categories" 
            class="tab-btn" 
            [class.active]="selectedCategory === tab"
            (click)="selectCategory(tab)">
            {{ tab }}
          </button>
        </div>

        <!-- PORTFOLIO GRID -->
        <div *ngIf="filteredItems.length === 0" class="empty-portfolio">
          <i class="fa-regular fa-folder-open"></i>
          <h3>No projects published in this category</h3>
          <p *ngIf="isOwner()">Tell your brand story by publishing your first interior project reveal!</p>
          <p *ngIf="!isOwner()">This studio has not published any projects under this category yet.</p>
        </div>

        <div *ngIf="filteredItems.length > 0" class="portfolio-grid">
          <div 
            *ngFor="let item of filteredItems" 
            class="portfolio-card"
            (click)="openLightbox(item)">
            
            <div class="card-image-box">
              <img [src]="item.image" [alt]="item.title" loading="lazy">
              
              <!-- Behance style overlay: shows on hover -->
              <div class="card-overlay">
                <span class="category-tag">{{ item.category }}</span>
                <h4 class="card-title">{{ item.title }}</h4>
                <p class="card-description-summary">{{ truncate(item.description, 60) }}</p>
                
                <div class="card-footer-stats">
                  <div class="stats-group">
                    <span class="stat-pill"><i class="fa-solid fa-thumbs-up"></i> {{ item.appreciations || 0 }}</span>
                    <span class="stat-pill"><i class="fa-solid fa-eye"></i> {{ item.views || 0 }}</span>
                  </div>
                  <div class="view-prompt">
                    <span>View Project</span> <i class="fa-solid fa-arrow-right"></i>
                  </div>
                </div>
              </div>

              <!-- Owner Delete Button -->
              <button 
                *ngIf="isOwner()" 
                class="owner-delete-btn" 
                (click)="deleteItem(item.id, $event)"
                title="Delete Project">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
            
            <!-- Behance style card footer (always visible below image) -->
            <div class="card-info-footer">
              <span class="card-info-title">{{ item.title }}</span>
              <span class="card-info-category">{{ item.category }}</span>
            </div>
          </div>
        </div>

      </main>

      <!-- BEHANCE-STYLE CASE STUDY LIGHTBOX -->
      <div *ngIf="selectedItem" class="modal-backdrop" (click)="closeLightbox()">
        <div class="modal-content modal-content-wide lightbox-content" (click)="$event.stopPropagation()">
          <button class="close-btn lightbox-close" (click)="closeLightbox()"><i class="fa-solid fa-xmark"></i></button>
          
          <div class="lightbox-layout">
            <!-- Left Side: Immersive Case Study Visual flow -->
            <div class="lightbox-image-pane">
              <div class="case-study-hero">
                <img [src]="selectedItem.image" [alt]="selectedItem.title">
              </div>
              
              <div class="case-study-body">
                <h2 class="case-study-heading">Project Design Brief</h2>
                <div class="heading-line"></div>
                <p class="case-study-description">{{ selectedItem.description || 'No description available for this project.' }}</p>

                <!-- 3D Walkthrough Embed (If available) -->
                <div class="case-study-walkthrough" *ngIf="selectedItem.walkthrough_3d || selectedItem.walkthrough3d" style="margin-top: 2rem;">
                  <h2 class="case-study-heading"><i class="fa-solid fa-cube"></i> Interactive 3D Walkthrough</h2>
                  <div class="heading-line"></div>
                  <div class="iframe-container" style="position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; border-radius: 8px; border: 1px solid var(--card-border); margin-top: 1rem;">
                    <iframe [src]="getSafe3dUrl(selectedItem.walkthrough_3d || selectedItem.walkthrough3d)" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" allowfullscreen></iframe>
                  </div>
                </div>
                
                <!-- Sub project imagery / detail layout -->
                <div class="details-spec-badge-row" *ngIf="selectedItem.tags">
                  <h3 class="specs-title">Creative Fields / Tags</h3>
                  <div class="tags-container">
                    <span *ngFor="let tag of getTagsArray(selectedItem.tags)" class="tag-badge">
                      {{ tag.trim() }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Right Side: Sticky Project Metadata & Spec Sheet Panel -->
            <div class="lightbox-details-pane">
              <!-- Quick Stats Summary -->
              <div class="stats-summary-box">
                <div class="stat-box-item">
                  <span class="stat-val">{{ selectedItem.appreciations || 0 }}</span>
                  <span class="stat-lbl">Appreciations</span>
                </div>
                <div class="stat-box-item">
                  <span class="stat-val">{{ selectedItem.views || 0 }}</span>
                  <span class="stat-lbl">Project Views</span>
                </div>
              </div>

              <!-- Main Behance Action: Appreciate Button -->
              <button 
                class="btn-appreciate-cta" 
                [class.appreciated]="hasAppreciated(selectedItem.id!)"
                (click)="appreciateItem(selectedItem.id!)">
                <i class="fa-solid fa-thumbs-up"></i> 
                {{ hasAppreciated(selectedItem.id!) ? 'Project Appreciated' : 'Appreciate Project' }}
              </button>

              <!-- Save to Board CTA (Visible to Reviewers only) -->
              <div *ngIf="currentUser() && currentUser().role === 'REVIEWER'" class="save-to-board-container" style="margin-top: 0.75rem; position: relative;">
                <button class="btn-save-to-board" (click)="toggleBoardDropdown()" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.75rem; border-radius: 6px; border: 1px solid var(--card-border); background: #ffffff; color: var(--text-primary); font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: var(--transition-smooth);">
                  <i class="fa-solid fa-folder-plus"></i> Collect in Idea Board
                </button>
                <div class="board-dropdown" *ngIf="showBoardDropdown" style="position: absolute; top: 100%; left: 0; width: 100%; background: #ffffff; border: 1px solid var(--card-border); border-radius: 6px; box-shadow: var(--shadow-hover); z-index: 10; padding: 0.5rem; margin-top: 0.25rem; max-height: 200px; overflow-y: auto;">
                  <p style="font-size: 0.7rem; font-weight: 700; margin: 0 0 0.35rem 0; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em;">Select Board:</p>
                  <div class="board-dropdown-item" *ngFor="let board of myBoards" (click)="saveToBoard(board, selectedItem)" style="padding: 0.45rem 0.5rem; font-size: 0.8rem; border-radius: 4px; cursor: pointer; color: var(--text-primary); transition: var(--transition-smooth); display: flex; justify-content: space-between; align-items: center;">
                    {{ board.title }}
                  </div>
                  <div *ngIf="myBoards.length === 0" style="font-size:0.75rem; color:var(--text-secondary); padding:0.25rem;">
                    No boards yet. Create one on the homepage first!
                  </div>
                </div>
              </div>

              <div class="spec-section">
                <h3 class="section-title">Project Specifications</h3>
                <div class="spec-grid">
                  <div class="spec-row" *ngIf="selectedItem.year">
                    <span class="spec-key"><i class="fa-regular fa-calendar-check"></i> Project Year</span>
                    <span class="spec-value">{{ selectedItem.year }}</span>
                  </div>
                  <div class="spec-row" *ngIf="selectedItem.area">
                    <span class="spec-key"><i class="fa-solid fa-maximize"></i> Floor Area</span>
                    <span class="spec-value">{{ selectedItem.area }}</span>
                  </div>
                  <div class="spec-row" *ngIf="selectedItem.budget">
                    <span class="spec-key"><i class="fa-solid fa-receipt"></i> Est. Budget</span>
                    <span class="spec-value">{{ selectedItem.budget }}</span>
                  </div>
                  <div class="spec-row">
                    <span class="spec-key"><i class="fa-solid fa-compass"></i> Category</span>
                    <span class="spec-value">{{ selectedItem.category }}</span>
                  </div>
                </div>
              </div>

              <!-- Studio Card Widget -->
              <div class="studio-card-widget">
                <h3 class="section-title">Design Studio</h3>
                <div class="widget-profile-row">
                  <div class="widget-avatar">
                    <img *ngIf="company?.logo" [src]="company?.logo" alt="logo">
                    <span *ngIf="!company?.logo">
                      {{ company?.name?.substring(0, 2)?.toUpperCase() }}
                    </span>
                  </div>
                  <div class="widget-name-box">
                    <span class="widget-name">{{ company?.name }}</span>
                    <span class="widget-loc"><i class="fa-solid fa-location-dot"></i> {{ company?.location }}, {{ company?.city }}</span>
                  </div>
                </div>

                <a class="btn-whatsapp-cta" [href]="getWhatsAppLink()" target="_blank">
                  <i class="fa-brands fa-whatsapp"></i> Inquiry about this design
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ADD PROJECT MODAL (OWNER ONLY) -->
      <div *ngIf="showAddModal" class="modal-backdrop" (click)="closeAddModal()">
        <div class="modal-content" (click)="$event.stopPropagation()" style="max-width: 580px;">
          <div class="modal-header">
            <h3>Publish Portfolio Project</h3>
            <button class="close-btn" (click)="closeAddModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <form (submit)="saveNewProject($event)" style="display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;">
            <div class="modal-body" style="gap: 1.15rem; overflow-y: auto; flex: 1; min-height: 0;">
              
              <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 1rem;">
                <div class="form-group">
                  <label for="proj-title" style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Project Title *</label>
                  <input 
                    type="text" 
                    id="proj-title" 
                    [(ngModel)]="newItem.title" 
                    name="title" 
                    placeholder="e.g. Scandinavian living room" 
                    required 
                    style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border);">
                </div>

                <div class="form-group">
                  <label for="proj-category" style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Category *</label>
                  <select 
                    id="proj-category" 
                    [(ngModel)]="newItem.category" 
                    name="category" 
                    required 
                    style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); background-color: white;">
                    <option value="" disabled selected>Select Category</option>
                    <option value="Living Room">Living Room</option>
                    <option value="Kitchen">Kitchen</option>
                    <option value="Bedroom">Bedroom</option>
                    <option value="Office">Office</option>
                    <option value="Dining Room">Dining Room</option>
                    <option value="Commercial">Commercial</option>
                  </select>
                </div>
              </div>

              <!-- Specs fields: Year, Area, Budget -->
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
                <div class="form-group">
                  <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Project Year</label>
                  <input 
                    type="text" 
                    [(ngModel)]="newItem.year" 
                    name="year" 
                    placeholder="e.g. 2026" 
                    style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border);">
                </div>
                <div class="form-group">
                  <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Floor Area (sq ft)</label>
                  <input 
                    type="text" 
                    [(ngModel)]="newItem.area" 
                    name="area" 
                    placeholder="e.g. 1,450 sq ft" 
                    style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border);">
                </div>
                <div class="form-group">
                  <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Est. Budget</label>
                  <input 
                    type="text" 
                    [(ngModel)]="newItem.budget" 
                    name="budget" 
                    placeholder="e.g. ₹8 - ₹12 L" 
                    style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border);">
                </div>
              </div>

              <div class="form-group">
                <label style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Creative Tags (comma separated)</label>
                <input 
                  type="text" 
                  [(ngModel)]="newItem.tags" 
                  name="tags" 
                  placeholder="e.g. Minimalist, Oak Wood, False Ceiling" 
                  style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border);">
              </div>

              <div class="form-group">
                <label for="proj-desc" style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">Project Description (Design Brief)</label>
                <textarea 
                  id="proj-desc" 
                  [(ngModel)]="newItem.description" 
                  name="description" 
                  placeholder="Describe your design inspirations, layouts, and carpentry standards..." 
                  rows="3" 
                  style="width: 100%; padding: 0.65rem; border-radius: 6px; border: 1px solid var(--card-border); font-family: inherit; box-sizing: border-box; resize: vertical;"></textarea>
              </div>

              <div class="form-group">
                <label style="font-weight: 600; font-size: 0.8rem; display: block; margin-bottom: 0.35rem; color: var(--text-primary);">Project Showcase Photo *</label>
                <div class="image-uploader" style="border: 2px dashed var(--card-border); padding: 1rem; border-radius: 8px; text-align: center; cursor: pointer; position: relative; background: #faf9f6; transition: var(--transition-smooth);">
                  <i class="fa-solid fa-cloud-arrow-up" style="font-size: 1.5rem; color: var(--text-secondary); margin-bottom: 0.35rem;"></i>
                  <p style="font-size: 0.75rem; color: var(--text-secondary); margin: 0;">Click to upload project photo</p>
                  <input type="file" accept="image/*" (change)="onFileSelected($event)" required style="position: absolute; inset: 0; opacity: 0; cursor: pointer;">
                  
                  <div *ngIf="isCompressingProjectImage" style="margin-top: 0.75rem; font-size: 0.75rem; color: #926017; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
                    <i class="fa-solid fa-spinner fa-spin"></i> <span>Optimizing to WebP...</span>
                  </div>

                  <div *ngIf="newItem.image && !isCompressingProjectImage" style="margin-top: 0.75rem; display: flex; flex-direction: column; align-items: center; gap: 0.35rem;">
                    <img [src]="newItem.image" style="max-height: 80px; border-radius: 4px; border: 1px solid var(--card-border); object-fit: cover;">
                    <span style="font-size: 0.7rem; color: var(--success-color); font-weight: 600;">Image Attached</span>
                    <div *ngIf="projectImageStats" class="compression-badge">
                      <i class="fa-solid fa-bolt"></i>
                      <span>{{ projectImageStats.original }} → <strong>{{ projectImageStats.compressed }}</strong> (<span class="savings-highlight">{{ projectImageStats.savings }}% lighter</span>)</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div class="modal-footer" style="flex-shrink: 0;">
              <button type="button" class="btn btn-secondary" (click)="closeAddModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="savingProject">
                <i class="fa-solid fa-circle-notch fa-spin" *ngIf="savingProject"></i>
                <span *ngIf="!savingProject">Publish Project</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- TOAST NOTIFICATIONS -->
      <div class="toast-wrapper">
        <div *ngFor="let toast of toasts" 
             class="toast-box" 
             [class.toast-success]="toast.type === 'success'" 
             [class.toast-error]="toast.type === 'error'">
          <i class="fa-solid" [class.fa-circle-check]="toast.type === 'success'" [class.fa-circle-xmark]="toast.type === 'error'"></i>
          <span>{{ toast.message }}</span>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .portfolio-container {
      max-width: 1360px;
      margin: 0 auto;
      width: 100%;
      padding: 3rem 4rem 5rem 4rem;
      flex-grow: 1;
    }

    .portfolio-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--card-border);
      padding-bottom: 2rem;
      margin-bottom: 2.5rem;
      flex-wrap: wrap;
      gap: 1.5rem;
    }

    .company-brand-row {
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }

    .company-logo-frame {
      width: 70px;
      height: 70px;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid var(--card-border);
      display: flex;
      align-items: center;
      justify-content: center;
      background: white;
      box-shadow: var(--shadow-premium);
      flex-shrink: 0;
    }

    .company-logo-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .logo-placeholder {
      font-family: 'Cormorant Garamond', serif;
      font-size: 1.6rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .brand-title {
      font-family: 'Cormorant Garamond', serif;
      font-size: 2.2rem;
      font-weight: 500;
      color: var(--text-primary);
      margin: 0;
      line-height: 1;
    }

    .brand-subtitle {
      font-size: 0.8rem;
      color: var(--text-secondary);
      margin: 0;
      font-weight: 500;
      letter-spacing: 0.03em;
    }

    .btn-add-project {
      background-color: var(--text-primary);
      color: white;
      border: none;
      padding: 0.7rem 1.4rem;
      border-radius: 9999px;
      font-weight: 600;
      font-size: 0.82rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      box-shadow: 0 4px 12px rgba(0,0,0,0.06);
      transition: var(--transition-smooth);
    }

    .btn-add-project:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(0,0,0,0.1);
      opacity: 0.95;
    }

    .tabs-row {
      display: flex;
      gap: 0.4rem;
      overflow-x: auto;
      padding-bottom: 0.5rem;
      margin-bottom: 2.5rem;
      border-bottom: 1px solid rgba(234, 229, 223, 0.4);
      scrollbar-width: none;
    }

    .tabs-row::-webkit-scrollbar {
      display: none;
    }

    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      padding: 0.45rem 1.15rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-secondary);
      border-radius: 9999px;
      cursor: pointer;
      white-space: nowrap;
      transition: var(--transition-smooth);
    }

    .tab-btn:hover {
      color: var(--text-primary);
      background-color: rgba(0,0,0,0.02);
    }

    .tab-btn.active {
      background-color: var(--text-primary);
      color: white;
      border-color: var(--text-primary);
    }

    .portfolio-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      gap: 2rem;
    }

    .portfolio-card {
      display: flex;
      flex-direction: column;
      background: white;
      border-radius: 8px;
      overflow: hidden;
      cursor: pointer;
      transition: var(--transition-smooth);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
      border: 1px solid var(--card-border);
    }

    .portfolio-card:hover {
      box-shadow: 0 16px 32px rgba(44, 40, 37, 0.08);
      transform: translateY(-4px);
    }

    .card-image-box {
      position: relative;
      width: 100%;
      aspect-ratio: 1.5;
      background-color: #f7f6f4;
      overflow: hidden;
      border-bottom: 1px solid var(--card-border);
    }

    .card-image-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.6s cubic-bezier(0.25, 1, 0.5, 1);
    }

    .portfolio-card:hover img {
      transform: scale(1.03);
    }

    .card-overlay {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 1.25rem;
      opacity: 0;
      transition: var(--transition-smooth);
      color: white;
    }

    .portfolio-card:hover .card-overlay {
      opacity: 1;
    }

    .category-tag {
      font-size: 0.65rem;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--accent-gold);
      margin-bottom: 0.2rem;
    }

    .card-title {
      font-family: 'Cormorant Garamond', serif;
      font-size: 1.35rem;
      font-weight: 600;
      margin: 0 0 0.35rem 0;
      line-height: 1.2;
    }

    .card-description-summary {
      font-size: 0.75rem;
      color: rgba(255, 255, 255, 0.75);
      margin: 0 0 1.25rem 0;
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-footer-stats {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: auto;
    }

    .stats-group {
      display: flex;
      gap: 0.75rem;
    }

    .stat-pill {
      font-size: 0.7rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 0.25rem;
      background: rgba(255,255,255,0.15);
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
    }

    .view-prompt {
      font-size: 0.75rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 0.25rem;
      opacity: 0.9;
      transform: translateX(-5px);
      transition: var(--transition-smooth);
    }

    .portfolio-card:hover .view-prompt {
      transform: translateX(0);
    }

    .owner-delete-btn {
      position: absolute;
      top: 0.75rem;
      right: 0.75rem;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: rgba(153, 27, 27, 0.9);
      border: none;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      cursor: pointer;
      z-index: 10;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      transition: var(--transition-smooth);
    }

    .owner-delete-btn:hover {
      background: rgba(153, 27, 27, 1);
      transform: scale(1.1);
    }

    .card-info-footer {
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .card-info-title {
      font-weight: 600;
      font-size: 0.88rem;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .card-info-category {
      font-size: 0.72rem;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .empty-portfolio {
      text-align: center;
      padding: 5rem 2rem;
      background: white;
      border-radius: 8px;
      border: 1px dashed var(--card-border);
    }

    .empty-portfolio i {
      font-size: 3rem;
      color: var(--text-secondary);
      margin-bottom: 1rem;
    }

    .lightbox-content {
      background: white;
      border: none;
      border-radius: 16px;
      padding: 0;
      overflow: hidden;
      width: 92vw;
      max-width: 1220px;
      height: 90vh;
      max-height: 850px;
    }

    .lightbox-close {
      position: absolute;
      top: 1rem;
      right: 1.5rem;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(4px);
      z-index: 110;
      border: 1px solid var(--card-border);
    }

    .lightbox-layout {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      height: 100%;
    }

    .lightbox-image-pane {
      background: #faf9f6;
      overflow-y: auto;
      height: 100%;
      padding: 0;
      border-right: 1px solid var(--card-border);
    }

    .case-study-hero {
      width: 100%;
      line-height: 0;
      background: #000;
    }

    .case-study-hero img {
      width: 100%;
      height: auto;
      max-height: 550px;
      object-fit: cover;
      display: block;
    }

    .case-study-body {
      padding: 3rem;
    }

    .case-study-heading {
      font-family: 'Cormorant Garamond', serif;
      font-size: 1.8rem;
      font-weight: 500;
      color: var(--text-primary);
      margin: 0 0 0.5rem 0;
    }

    .heading-line {
      width: 50px;
      height: 2px;
      background-color: var(--accent-gold);
      margin-bottom: 1.5rem;
    }

    .case-study-description {
      font-size: 0.9rem;
      line-height: 1.7;
      color: #333333;
      margin-bottom: 2.5rem;
      white-space: pre-line;
    }

    .details-spec-badge-row {
      border-top: 1px solid var(--card-border);
      padding-top: 1.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .specs-title {
      font-size: 0.8rem;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.05em;
      color: var(--text-secondary);
      margin: 0;
    }

    .tags-container {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .tag-badge {
      font-size: 0.75rem;
      font-weight: 600;
      background-color: white;
      border: 1px solid var(--card-border);
      color: var(--text-secondary);
      padding: 0.35rem 0.85rem;
      border-radius: 6px;
      transition: var(--transition-smooth);
    }

    .tag-badge:hover {
      border-color: var(--text-primary);
      color: var(--text-primary);
    }

    .lightbox-details-pane {
      padding: 3rem;
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      height: 100%;
      background-color: #ffffff;
    }

    .stats-summary-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
      border: 1px solid var(--card-border);
      border-radius: 8px;
      padding: 1.25rem;
      margin-bottom: 1.5rem;
      background-color: #faf9f6;
    }

    .stat-box-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .stat-val {
      font-size: 1.4rem;
      font-weight: 700;
      color: var(--text-primary);
      font-family: 'Outfit', sans-serif;
    }

    .stat-lbl {
      font-size: 0.7rem;
      color: var(--text-secondary);
      font-weight: 600;
      text-transform: uppercase;
      margin-top: 0.15rem;
      letter-spacing: 0.02em;
    }

    .btn-appreciate-cta {
      width: 100%;
      background-color: #0057ff; /* Behance blue */
      color: white;
      border: none;
      padding: 0.9rem;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.9rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      box-shadow: 0 4px 14px rgba(0, 87, 255, 0.15);
      transition: var(--transition-smooth);
      margin-bottom: 2rem;
    }

    .btn-appreciate-cta:hover {
      background-color: #004fe6;
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(0, 87, 255, 0.25);
    }

    .btn-appreciate-cta.appreciated {
      background-color: var(--success-color);
      box-shadow: 0 4px 14px rgba(95, 122, 104, 0.15);
      cursor: default;
      transform: none;
    }

    .spec-section {
      margin-bottom: 2rem;
      border-bottom: 1px solid var(--card-border);
      padding-bottom: 1.5rem;
    }

    .section-title {
      font-size: 0.78rem;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.05em;
      color: var(--text-secondary);
      margin-bottom: 1rem;
    }

    .spec-grid {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .spec-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.82rem;
    }

    .spec-key {
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .spec-key i {
      width: 14px;
    }

    .spec-value {
      font-weight: 600;
      color: var(--text-primary);
    }

    .studio-card-widget {
      margin-top: auto;
      border-top: 1px solid var(--card-border);
      padding-top: 1.5rem;
    }

    .widget-profile-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1.25rem;
    }

    .widget-avatar {
      width: 44px;
      height: 44px;
      border-radius: 8px;
      border: 1px solid var(--card-border);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #faf9f6;
      flex-shrink: 0;
    }

    .widget-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .widget-name-box {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .widget-name {
      font-weight: 600;
      font-size: 0.88rem;
      color: var(--text-primary);
    }

    .widget-loc {
      font-size: 0.75rem;
      color: var(--text-secondary);
    }

    .btn-whatsapp-cta {
      width: 100%;
      background-color: #25D366;
      color: white;
      text-decoration: none;
      padding: 0.75rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      transition: var(--transition-smooth);
      box-shadow: 0 4px 12px rgba(37, 211, 102, 0.1);
    }

    .btn-whatsapp-cta:hover {
      background-color: #20BA5A;
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(37, 211, 102, 0.2);
    }

    .image-uploader:hover {
      border-color: var(--text-primary);
      background-color: white;
    }

    .toast-wrapper {
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .toast-box {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      background: white;
      border: 1px solid var(--card-border);
      box-shadow: 0 10px 30px rgba(0,0,0,0.06);
      animation: slideInLeft 0.35s cubic-bezier(0.25, 1, 0.5, 1);
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .toast-success {
      border-left: 4px solid var(--success-color);
    }

    .toast-success i {
      color: var(--success-color);
    }

    .toast-error {
      border-left: 4px solid var(--error-color);
    }

    .toast-error i {
      color: var(--error-color);
    }

    @keyframes slideInLeft {
      from {
        transform: translateX(100px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    @media (max-width: 950px) {
      .portfolio-container {
        padding: 2rem;
      }
      .lightbox-content {
        height: 95vh;
      }
      .lightbox-layout {
        grid-template-columns: 1fr;
      }
      .lightbox-image-pane {
        border-right: none;
        border-bottom: 1px solid var(--card-border);
        height: 60%;
      }
      .lightbox-details-pane {
        height: 40%;
        padding: 1.5rem;
      }
      .stats-summary-box {
        gap: 0.5rem;
        padding: 0.75rem;
        margin-bottom: 1rem;
      }
      .btn-appreciate-cta {
        padding: 0.6rem;
        margin-bottom: 1rem;
      }
      .spec-section {
        display: none; /* Hide specifications on small devices details pane to fit height */
      }
    }
  `]
})
export class CompanyPortfolioComponent implements OnInit {
  companyId!: number;
  company: InteriorDesignCompany | null = null;
  portfolioItems: PortfolioItem[] = [];
  filteredItems: PortfolioItem[] = [];
  loading = true;
  selectedCategory = 'All';

  // Modal view states
  selectedItem: PortfolioItem | null = null;
  showAddModal = false;
  savingProject = false;

  // New item form template (with Behance specs)
  newItem: PortfolioItem = {
    companyId: 0,
    title: '',
    description: '',
    image: '',
    category: '',
    year: '',
    area: '',
    budget: '',
    tags: ''
  };

  categories = ['All', 'Living Room', 'Kitchen', 'Bedroom', 'Office', 'Dining Room', 'Commercial'];

  toasts: Toast[] = [];
  private toastIdCounter = 0;
  
  // Track appreciated item IDs in current session
  private appreciatedItems = new Set<number>();

  // Marketplace Integrations
  myBoards: IdeaBoard[] = [];
  showBoardDropdown = false;
  currentUser: any;

  // Project Image Compression State
  projectImageStats?: { original: string; compressed: string; savings: number };
  isCompressingProjectImage = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private companyService: CompanyService,
    private authService: AuthService,
    private marketplaceService: MarketplaceService,
    private sanitizer: DomSanitizer,
    private imageCompressor: ImageCompressorService
  ) {
    this.currentUser = this.authService.currentUser;
  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.companyId = +params['id'];
      this.newItem.companyId = this.companyId;
      this.loadCompanyDetails();
      this.loadPortfolio();
      
      // Load idea boards for reviewer
      if (this.currentUser() && this.currentUser().role === 'REVIEWER') {
        this.marketplaceService.getIdeaBoards().subscribe({
          next: (boards) => {
            this.myBoards = boards;
          }
        });
      }
    });
  }

  loadCompanyDetails() {
    this.companyService.getCompanyById(this.companyId).subscribe({
      next: (data) => {
        this.company = data;
      },
      error: (err) => {
        console.error('Failed to load company details', err);
        this.showToast('Failed to load studio details.', 'error');
      }
    });
  }

  loadPortfolio() {
    this.loading = true;
    this.companyService.getCompanyPortfolio(this.companyId).subscribe({
      next: (items) => {
        this.portfolioItems = items;
        this.applyFilter();
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load portfolio items', err);
        this.showToast('Failed to load portfolio projects.', 'error');
        this.loading = false;
      }
    });
  }

  applyFilter() {
    if (this.selectedCategory === 'All') {
      this.filteredItems = this.portfolioItems;
    } else {
      this.filteredItems = this.portfolioItems.filter(
        item => item.category.toLowerCase() === this.selectedCategory.toLowerCase()
      );
    }
  }

  selectCategory(category: string) {
    this.selectedCategory = category;
    this.applyFilter();
  }

  isOwner(): boolean {
    const user = this.authService.currentUser();
    return user?.role === 'COMPANY' && this.company?.email?.toLowerCase() === user?.email?.toLowerCase();
  }

  goBack() {
    this.router.navigate(['/company', this.companyId]);
  }

  // Behance Case Study Interactions
  openLightbox(item: PortfolioItem) {
    this.selectedItem = item;
    
    // Trigger view counter increment in backend
    if (item.id) {
      this.companyService.viewPortfolioItem(item.id).subscribe({
        next: (res) => {
          if (res.success && this.selectedItem) {
            this.selectedItem.views = res.views;
            // Update in primary list
            const found = this.portfolioItems.find(p => p.id === item.id);
            if (found) found.views = res.views;
          }
        }
      });
    }
  }

  closeLightbox() {
    this.selectedItem = null;
  }

  hasAppreciated(itemId: number): boolean {
    return this.appreciatedItems.has(itemId);
  }

  appreciateItem(itemId: number) {
    if (this.hasAppreciated(itemId)) return;

    this.companyService.appreciatePortfolioItem(itemId).subscribe({
      next: (res) => {
        if (res.success) {
          this.appreciatedItems.add(itemId);
          if (this.selectedItem && this.selectedItem.id === itemId) {
            this.selectedItem.appreciations = res.appreciations;
          }
          // Update in primary list
          const found = this.portfolioItems.find(p => p.id === itemId);
          if (found) found.appreciations = res.appreciations;
          
          this.showToast('Thank you! Project appreciation recorded.', 'success');
        }
      },
      error: (err) => {
        console.error('Failed to appreciate item', err);
        this.showToast('Could not register appreciation.', 'error');
      }
    });
  }

  getWhatsAppLink(): string {
    if (this.company?.whatsapp) {
      return this.company.whatsapp;
    }
    const message = encodeURIComponent(`Hi ${this.company?.name || 'Design Studio'}, I saw your project "${this.selectedItem?.title}" on Design My Interior and would love to get a quote!`);
    return `https://wa.me/${this.company?.contactNumber || ''}?text=${message}`;
  }

  getTagsArray(tagsStr: string): string[] {
    if (!tagsStr) return [];
    return tagsStr.split(',').filter(Boolean);
  }

  // Owner Operations
  openAddModal() {
    this.newItem = {
      companyId: this.companyId,
      title: '',
      description: '',
      image: '',
      category: '',
      year: '',
      area: '',
      budget: '',
      tags: ''
    };
    this.projectImageStats = undefined;
    this.isCompressingProjectImage = false;
    this.showAddModal = true;
  }

  closeAddModal() {
    this.showAddModal = false;
    this.projectImageStats = undefined;
    this.isCompressingProjectImage = false;
  }

  async onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.isCompressingProjectImage = true;
      try {
        const result = await this.imageCompressor.compressFile(file, {
          maxWidth: 1280,
          maxHeight: 800,
          quality: 0.82
        });
        this.newItem.image = result.dataUrl;
        this.projectImageStats = {
          original: result.formattedOriginalSize,
          compressed: result.formattedCompressedSize,
          savings: result.savingsPercent
        };
      } catch (err) {
        console.warn('Fallback reading portfolio project image', err);
        const reader = new FileReader();
        reader.onload = () => {
          this.newItem.image = reader.result as string;
        };
        reader.readAsDataURL(file);
      } finally {
        this.isCompressingProjectImage = false;
      }
    }
  }

  saveNewProject(event: Event) {
    event.preventDefault();
    if (!this.newItem.title || !this.newItem.category || !this.newItem.image) {
      this.showToast('Please fill out all required fields and select an image.', 'error');
      return;
    }

    this.savingProject = true;
    this.companyService.addPortfolioItem(this.companyId, this.newItem).subscribe({
      next: (createdItem) => {
        this.showToast('Portfolio project published successfully!', 'success');
        this.portfolioItems.unshift(createdItem);
        this.applyFilter();
        this.savingProject = false;
        this.closeAddModal();
      },
      error: (err) => {
        console.error('Failed to add portfolio item', err);
        this.showToast('Error uploading portfolio project.', 'error');
        this.savingProject = false;
      }
    });
  }

  deleteItem(itemId: number | undefined, event: Event) {
    if (itemId === undefined) return;
    event.stopPropagation(); // Avoid triggering lightbox
    
    if (!confirm('Are you sure you want to delete this project from your portfolio? This action cannot be undone.')) {
      return;
    }

    this.companyService.deletePortfolioItem(itemId).subscribe({
      next: () => {
        this.showToast('Project deleted successfully.', 'success');
        this.portfolioItems = this.portfolioItems.filter(item => item.id !== itemId);
        this.applyFilter();
        if (this.selectedItem?.id === itemId) {
          this.closeLightbox();
        }
      },
      error: (err) => {
        console.error('Failed to delete portfolio item', err);
        this.showToast('Failed to delete project.', 'error');
      }
    });
  }

  // Toasts
  showToast(message: string, type: 'success' | 'error') {
    const id = this.toastIdCounter++;
    const toast: Toast = { id, message, type };
    this.toasts.push(toast);

    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== id);
    }, 4000);
  }

  truncate(str: string, num: number): string {
    if (!str) return '';
    if (str.length <= num) return str;
    return str.slice(0, num) + '...';
  }

  toggleBoardDropdown() {
    this.showBoardDropdown = !this.showBoardDropdown;
  }

  saveToBoard(board: IdeaBoard, item: PortfolioItem) {
    if (board.id === undefined || item.id === undefined) return;
    this.marketplaceService.addBoardItem(board.id, item.id).subscribe({
      next: () => {
        this.showToast(`Saved to "${board.title}" board successfully!`, 'success');
        this.showBoardDropdown = false;
      },
      error: (err: any) => {
        if (err.status === 400) {
          this.showToast('This item is already saved in this board.', 'error');
        } else {
          this.showToast('Failed to save design to board.', 'error');
        }
        this.showBoardDropdown = false;
      }
    });
  }

  getSafe3dUrl(url: string | undefined): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url || '');
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="landing-container">
      <div class="landing-background-overlay"></div>
      
      <div class="landing-content">
        <!-- Brand Header -->
        <header class="landing-header">
          <div class="brand-logo">
            <div class="brand-logo-icon">
              <i class="fa-solid fa-house"></i>
            </div>
            <span class="brand-logo-text">Design My Interior</span>
          </div>
          <p class="brand-tagline">Genuine reviews. Verified portfolios. Premium design.</p>
        </header>



        <!-- Role Cards Grid -->
        <div class="role-grid">
          <!-- Customer / Homeowner Card -->
          <div class="role-card customer-card" (click)="selectCustomer()">
            <div class="card-icon-circle">
              <i class="fa-solid fa-user-tie"></i>
            </div>
            <h2 class="card-title">I am a Customer</h2>
            <p class="card-subtitle">Looking for design inspiration & reviews</p>
            <p class="card-description">
              Find verified design studios in your city, compare real project case studies, watch promo walk-throughs, and read genuine reviews backed by uploaded invoices.
            </p>
            <button class="role-btn btn-customer">Explore Designers & Reviews &rarr;</button>
          </div>

          <!-- Interior Designer / Studio Card -->
          <div class="role-card designer-card" (click)="selectDesigner()">
            <div class="card-icon-circle designer-icon">
              <i class="fa-solid fa-compass-drafting"></i>
            </div>
            <h2 class="card-title text-gold">I am a Designer</h2>
            <p class="card-subtitle text-sage">Looking to showcase my design studio</p>
            <p class="card-description text-linen">
              Create a premium business profile, showcase before/after project transformations, upload your studio walk-throughs, and build customer trust through verified reviews.
            </p>
            <button class="role-btn btn-designer">Join or Log In as Designer &rarr;</button>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .landing-container {
      position: relative;
      width: 100vw;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #FAF9F6; /* Warm sand/linen background */
      padding: 3rem 1.5rem;
      overflow-x: hidden;
      font-family: 'Inter', sans-serif;
    }

    .landing-background-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: radial-gradient(circle at 80% 20%, rgba(197, 168, 128, 0.05) 0%, transparent 50%),
                  radial-gradient(circle at 10% 80%, rgba(95, 111, 94, 0.04) 0%, transparent 50%);
      pointer-events: none;
      z-index: 1;
    }

    .landing-content {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 1100px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3.5rem;
    }

    /* Brand Header */
    .landing-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      text-align: center;
    }

    .brand-logo {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .brand-logo-icon {
      width: 36px;
      height: 36px;
      border: 2px solid #111111;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      transform: rotate(45deg);
      background-color: #ffffff;
    }

    .brand-logo-icon i {
      transform: rotate(-45deg);
    }

    .brand-logo-text {
      font-family: 'Outfit', sans-serif;
      font-size: 1.4rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #111111;
    }

    .brand-tagline {
      font-size: 0.85rem;
      font-weight: 500;
      color: #706B64;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin: 0;
    }

    /* Main Headings */
    .main-heading-group {
      text-align: center;
      max-width: 700px;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .main-title {
      font-family: 'Cormorant Garamond', serif;
      font-size: 3.5rem;
      font-weight: 500;
      line-height: 1.1;
      color: #111111;
      margin: 0;
      letter-spacing: -0.01em;
    }

    .main-subtitle {
      font-size: 1rem;
      line-height: 1.6;
      color: #706B64;
      margin: 0;
    }

    /* Grid layout */
    .role-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 2.5rem;
      width: 100%;
    }

    .role-card {
      background-color: #ffffff;
      border: 1px solid #EAE5DF;
      border-radius: 20px;
      padding: 3.5rem 3rem;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 1.25rem;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.01), 0 2px 8px rgba(0, 0, 0, 0.01);
      transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
      position: relative;
      overflow: hidden;
    }

    .role-card::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 4px;
      background: transparent;
      transition: background-color 0.3s ease;
    }

    .role-card:hover {
      transform: translateY(-8px);
      box-shadow: 0 20px 40px rgba(44, 40, 37, 0.06), 0 4px 16px rgba(44, 40, 37, 0.02);
    }

    /* Customer Card Specifics */
    .customer-card:hover {
      border-color: #111111;
    }
    
    .customer-card:hover::after {
      background-color: #111111;
    }

    .card-icon-circle {
      width: 56px;
      height: 56px;
      background-color: #FAF8F5;
      border: 1px solid #EAE5DF;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      color: #111111;
      margin-bottom: 0.5rem;
    }

    .card-title {
      font-family: 'Cormorant Garamond', serif;
      font-size: 2rem;
      font-weight: 600;
      color: #111111;
      margin: 0;
    }

    .card-subtitle {
      font-size: 0.85rem;
      font-weight: 600;
      color: #706B64;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin: 0;
    }

    .card-description {
      font-size: 0.9rem;
      line-height: 1.6;
      color: #706B64;
      margin: 0 0 1rem 0;
      min-height: 72px;
    }

    .role-btn {
      width: 100%;
      padding: 1rem 1.5rem;
      font-size: 0.9rem;
      font-weight: 600;
      border-radius: 8px;
      cursor: pointer;
      border: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
    }

    .btn-customer {
      background-color: #111111;
      color: #ffffff;
    }

    .customer-card:hover .btn-customer {
      background-color: #C5A880; /* Changes to editorial gold on card hover */
      color: #111111;
    }

    /* Designer Card Specifics - Dark Luxury Glassmorphism card */
    .designer-card {
      background: linear-gradient(135deg, #1C1917, #332F2B); /* Luxury charcoal gradient */
      border-color: #44403C;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.15);
    }

    .designer-card:hover {
      border-color: #C5A880; /* Gold border */
    }

    .designer-card:hover::after {
      background-color: #C5A880;
    }

    .designer-icon {
      background-color: rgba(255, 255, 255, 0.05);
      border-color: rgba(255, 255, 255, 0.1);
      color: #C5A880; /* Editorial gold icon */
    }

    .text-gold {
      color: #C5A880 !important;
    }

    .text-sage {
      color: #5F7A68 !important; /* Sage green */
    }

    .text-linen {
      color: #EAE5DF !important; /* Linen color description */
    }

    .btn-designer {
      background-color: #C5A880;
      color: #111111;
    }

    .designer-card:hover .btn-designer {
      background-color: #ffffff;
      color: #111111;
    }

    /* Bottom Footer */
    .landing-footer {
      margin-top: 1rem;
      text-align: center;
    }

    .browse-bypass-link {
      font-size: 0.85rem;
      font-weight: 600;
      color: #706B64;
      text-decoration: none;
      cursor: pointer;
      transition: color 0.2s ease;
      display: inline-block;
      padding: 0.5rem 1rem;
    }

    .browse-bypass-link:hover {
      color: #111111;
      text-decoration: underline;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .role-grid {
        grid-template-columns: 1fr;
        gap: 2rem;
      }
      .main-title {
        font-size: 2.75rem;
      }
      .role-card {
        padding: 2.5rem 2rem;
      }
    }
  `]
})
export class LandingComponent implements OnInit {
  constructor(private router: Router, private authService: AuthService) {}

  ngOnInit() {
    if (localStorage.getItem('token') || this.authService.currentUser()) {
      this.router.navigate(['/companies']);
    }
  }

  selectCustomer() {
    this.router.navigate(['/companies'], {
      queryParams: { auth: 'register', role: 'reviewer' }
    });
  }

  selectDesigner() {
    this.router.navigate(['/companies'], {
      queryParams: { auth: 'register', role: 'company' }
    });
  }
}

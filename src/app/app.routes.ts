import { Routes, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';
import { LandingComponent } from './components/landing.component';
import { CompaniesListComponent } from './components/companies-list.component';
import { CompanyDetailsComponent } from './components/company-details.component';
import { CompanyPortfolioComponent } from './components/company-portfolio.component';

const authGuard = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  if (localStorage.getItem('token') || authService.currentUser()) {
    return true;
  }
  if (state.url && state.url.includes('auth=')) {
    return true;
  }
  return router.parseUrl('/');
};

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'companies', component: CompaniesListComponent, canActivate: [authGuard] },
  { path: 'company/:id', component: CompanyDetailsComponent, canActivate: [authGuard] },
  { path: 'company/:id/portfolio', component: CompanyPortfolioComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];

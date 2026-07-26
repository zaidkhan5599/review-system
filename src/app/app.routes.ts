import { Routes } from '@angular/router';
import { CompaniesListComponent } from './components/companies-list.component';
import { CompanyDetailsComponent } from './components/company-details.component';

export const routes: Routes = [
  { path: '', component: CompaniesListComponent },
  { path: 'company/:id', component: CompanyDetailsComponent },
  { path: '**', redirectTo: '' }
];

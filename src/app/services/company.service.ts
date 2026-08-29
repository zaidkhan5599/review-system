import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Review {
  id?: number;
  reviewerName: string;
  rating: number;
  comment: string;
  timestamp?: number;
  email?: string;
  uploadedInvoiceName?: string;
  invoiceNumber?: string;
  flagCount?: number;
  verified?: boolean;
  status?: string;
  reviewerId?: number;
}

export interface InteriorDesignCompany {
  id?: number;
  name: string;
  logo: string;
  state: string;
  city: string;
  location: string;
  localStreet?: string;
  youtube?: string;
  instagram?: string;
  facebook?: string;
  whatsapp?: string;
  beforeImage?: string;
  afterImage?: string;
  promoVideo?: string;
  contactNumber: string;
  reviews?: Review[];
  averageRating?: number;
  reviewCount?: number;
  email?: string;
  password?: string;
  description?: string;
  extraVideo1?: string;
  extraVideo2?: string;
  extraVideo3?: string;
}

export interface PortfolioItem {
  id?: number;
  companyId: number;
  title: string;
  description: string;
  image: string;
  category: string;
  createdAt?: number;
  appreciations?: number;
  views?: number;
  budget?: string;
  area?: string;
  year?: string;
  tags?: string;
  societyName?: string;
  layoutType?: string;
  walkthrough3d?: string;
  walkthrough_3d?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  private companiesApiUrl = '/api/companies';
  private managementApiUrl = '/api/management/companies';

  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  getAllCompanies(): Observable<InteriorDesignCompany[]> {
    // We use the management endpoint which returns all companies
    return this.http.get<InteriorDesignCompany[]>(this.managementApiUrl);
  }

  getCompanyById(id: number): Observable<InteriorDesignCompany> {
    return this.http.get<InteriorDesignCompany>(`${this.companiesApiUrl}/${id}`);
  }

  addCompany(company: InteriorDesignCompany): Observable<any> {
    return this.http.post(this.managementApiUrl, company, this.options);
  }

  updateCompany(id: number, company: InteriorDesignCompany): Observable<InteriorDesignCompany> {
    return this.http.put<InteriorDesignCompany>(`${this.companiesApiUrl}/${id}`, company, this.options);
  }

  addReview(companyId: number, review: Review): Observable<Review> {
    return this.http.post<Review>(`${this.companiesApiUrl}/${companyId}/reviews`, review, this.options);
  }

  flagReview(reviewId: number): Observable<Review> {
    return this.http.post<Review>(`${this.companiesApiUrl}/reviews/${reviewId}/flag`, {}, this.options);
  }

  verifyReview(reviewId: number): Observable<Review> {
    return this.http.post<Review>(`${this.companiesApiUrl}/reviews/${reviewId}/verify`, {}, this.options);
  }

  deleteReview(reviewId: number): Observable<any> {
    return this.http.delete(`${this.companiesApiUrl}/reviews/${reviewId}`, this.options);
  }

  updateReview(reviewId: number, payload: { rating: number; comment: string; verified: boolean; status: string }): Observable<Review> {
    return this.http.put<Review>(`${this.companiesApiUrl}/reviews/${reviewId}`, payload, this.options);
  }

  getCompanyPortfolio(companyId: number): Observable<PortfolioItem[]> {
    return this.http.get<PortfolioItem[]>(`${this.companiesApiUrl}/${companyId}/portfolio`);
  }

  addPortfolioItem(companyId: number, item: PortfolioItem): Observable<PortfolioItem> {
    return this.http.post<PortfolioItem>(`${this.companiesApiUrl}/${companyId}/portfolio`, item, this.options);
  }

  deletePortfolioItem(itemId: number): Observable<any> {
    return this.http.delete(`${this.companiesApiUrl}/portfolio/${itemId}`, this.options);
  }

  appreciatePortfolioItem(itemId: number): Observable<any> {
    return this.http.post(`${this.companiesApiUrl}/portfolio/${itemId}/appreciate`, {}, this.options);
  }

  viewPortfolioItem(itemId: number): Observable<any> {
    return this.http.post(`${this.companiesApiUrl}/portfolio/${itemId}/view`, {}, this.options);
  }
}

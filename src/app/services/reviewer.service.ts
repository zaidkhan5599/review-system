import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Reviewer {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReviewerService {
  private apiUrl = '/api/reviewers';

  constructor(private http: HttpClient) {}

  getAllReviewers(): Observable<Reviewer[]> {
    return this.http.get<Reviewer[]>(this.apiUrl);
  }

  getReviewerById(id: number): Observable<Reviewer> {
    return this.http.get<Reviewer>(`${this.apiUrl}/${id}`);
  }

  updateReviewer(id: number, data: { name: string; email: string; mobileNumber: string; password?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  deleteReviewer(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}

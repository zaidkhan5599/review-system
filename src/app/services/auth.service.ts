import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError } from 'rxjs';

export interface User {
  role: 'ADMIN' | 'COMPANY' | 'REVIEWER';
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  token?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = '/api/auth';
  
  // Stores the current user state
  currentUser = signal<User | null>(null);

  constructor(private http: HttpClient) {}

  // Standard request options
  private options = { withCredentials: true };

  registerReviewer(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register/reviewer`, data);
  }

  registerCompany(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register/company`, data);
  }

  login(credentials: any): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/login`, credentials, this.options).pipe(
      tap(user => {
        if (user && user.token) {
          localStorage.setItem('token', user.token);
        }
        this.currentUser.set(user);
      })
    );
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {}, this.options).pipe(
      tap(() => {
        localStorage.removeItem('token');
        this.currentUser.set(null);
      })
    );
  }

  checkSession(): Observable<User> {
    const token = localStorage.getItem('token');
    if (!token) {
      this.currentUser.set(null);
      return throwError(() => new Error('No token found'));
    }
    return this.http.get<User>(`${this.apiUrl}/me`, this.options).pipe(
      tap(user => this.currentUser.set(user)),
      catchError(err => {
        localStorage.removeItem('token');
        this.currentUser.set(null);
        return throwError(() => err);
      })
    );
  }

  updateProfile(data: any): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/profile`, data, this.options).pipe(
      tap(user => {
        if (user && user.token) {
          localStorage.setItem('token', user.token);
        }
        this.currentUser.set(user);
      })
    );
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PortfolioItem } from './company.service';

export interface IdeaBoard {
  id?: number;
  reviewerId: number;
  title: string;
  createdAt: number;
}

export interface BoardItem extends PortfolioItem {
  boardItemId: number;
  companyName: string;
  companyLogo?: string;
}

export interface RFQ {
  id?: number;
  reviewerId: number;
  reviewerName?: string;
  reviewerEmail?: string;
  reviewerMobile?: string;
  companyId: number;
  companyName?: string;
  companyLogo?: string;
  ideaBoardId?: number;
  boardTitle?: string;
  message: string;
  status: 'PENDING' | 'RESPONDED';
  reply?: string;
  createdAt: number;
}

export interface EstimateBreakdown {
  kitchen: number;
  wardrobes: number;
  livingDining: number;
  ceilings: number;
  walls: number;
  flooring: number;
  bathrooms: number;
}

export interface EstimateResult {
  companyId: number;
  name: string;
  logo?: string;
  estimatedCost: number;
  breakdown?: EstimateBreakdown;
}

export interface EstimateOptions {
  kitchen?: string;
  kitchenCountertop?: boolean;
  wardrobe?: string;
  wardrobeCount?: number;
  livingTv?: boolean;
  crockeryUnit?: boolean;
  foyerCabinet?: boolean;
  poojaUnit?: boolean;
  falseCeiling?: string;
  painting?: string;
  accentWall?: boolean;
  woodenFlooring?: boolean;
  bathroomVanityCount?: number;
}

@Injectable({
  providedIn: 'root'
})
export class MarketplaceService {
  private apiUrl = '/api/marketplace';
  private options = { withCredentials: true };

  constructor(private http: HttpClient) {}

  getFloorPlans(): Observable<BoardItem[]> {
    return this.http.get<BoardItem[]>(`${this.apiUrl}/floor-plans`);
  }

  getIdeaBoards(): Observable<IdeaBoard[]> {
    return this.http.get<IdeaBoard[]>(`${this.apiUrl}/boards`, this.options);
  }

  createIdeaBoard(title: string): Observable<IdeaBoard> {
    return this.http.post<IdeaBoard>(`${this.apiUrl}/boards`, { title }, this.options);
  }

  deleteIdeaBoard(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/boards/${id}`, this.options);
  }

  getBoardItems(id: number): Observable<BoardItem[]> {
    return this.http.get<BoardItem[]>(`${this.apiUrl}/boards/${id}/items`);
  }

  addBoardItem(boardId: number, portfolioItemId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/boards/${boardId}/items`, { portfolioItemId }, this.options);
  }

  removeBoardItem(boardId: number, itemId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/boards/${boardId}/items/${itemId}`, this.options);
  }

  getRFQs(): Observable<RFQ[]> {
    return this.http.get<RFQ[]>(`${this.apiUrl}/rfqs`, this.options);
  }

  createRFQ(companyIds: number[], ideaBoardId: number | null, message: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/rfqs`, { companyIds, ideaBoardId, message }, this.options);
  }

  respondRFQ(rfqId: number, reply: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/rfqs/${rfqId}`, { reply }, this.options);
  }

  calculateEstimate(
    optionsOrKitchen: EstimateOptions | string,
    wardrobe?: string,
    wardrobeCount?: number,
    livingTv?: boolean
  ): Observable<EstimateResult[]> {
    const payload = typeof optionsOrKitchen === 'object'
      ? optionsOrKitchen
      : {
          kitchen: optionsOrKitchen,
          wardrobe,
          wardrobeCount,
          livingTv
        };
    return this.http.post<EstimateResult[]>(`${this.apiUrl}/estimate`, payload, this.options);
  }
}

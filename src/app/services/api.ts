import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Formation, GenerateResponse, SearchResponse } from '../models/formation';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://localhost:3001/api/formations';

  constructor(private http: HttpClient) { }

  embed(coords: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/embed`, { coords });
  }

  // search and generate now match the updated backend signature (coords wrapped in object)
  search(coords: any[]): Observable<SearchResponse> {
    return this.http.post<SearchResponse>(`${this.apiUrl}/search`, { coords });
  }

  generate(coords: any[]): Observable<GenerateResponse> {
    return this.http.post<GenerateResponse>(`${this.apiUrl}/generate`, { coords });
  }

  ingest(formation: Formation): Observable<any> {
    return this.http.post(`${this.apiUrl}/ingest`, formation);
  }
}

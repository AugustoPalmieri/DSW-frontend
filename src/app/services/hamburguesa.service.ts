import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Hamburguesa } from '../interfaces/hamburguesa';

@Injectable({
  providedIn: 'root'
})
export class HamburguesaService {
  private myAppUrl: string;
  private myApiUrl: string;

  constructor(private http: HttpClient) {
    this.myAppUrl = environment.endpoint;
    this.myApiUrl = 'api/hamburguesas/';
  }

  getListHamburguesa(): Observable<{ data: Hamburguesa[] }> {
    return this.http.get<{ data: Hamburguesa[] }>(this.myAppUrl + this.myApiUrl);
  }

  deleteHamburguesa(idHamburguesa: number): Observable<void> {
    return this.http.delete<void>(this.myAppUrl + this.myApiUrl + idHamburguesa);
  }

  saveHamburguesa(hamburguesa: Hamburguesa, ingredientes: { codIngrediente: number; cantidad: number }[]): Observable<void> {
    const formData: FormData = new FormData();
    formData.append('nombre', hamburguesa.nombre);
    formData.append('descripcion', hamburguesa.descripcion);
    formData.append('precio', hamburguesa.precio !== undefined && hamburguesa.precio !== null ? hamburguesa.precio.toString() : '');
    formData.append('ingredientes', JSON.stringify(ingredientes));
    if (hamburguesa.imagen instanceof File) {
      formData.append('imagen', hamburguesa.imagen, hamburguesa.imagen.name);
    }
    return this.http.post<void>(this.myAppUrl + this.myApiUrl, formData);
  }

  getHamburguesa(idHamburguesa: number): Observable<Hamburguesa> {
    return this.http.get<Hamburguesa>(this.myAppUrl + this.myApiUrl + idHamburguesa);
  }

  getIngredientesHamburguesa(idHamburguesa: number): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.myAppUrl}${this.myApiUrl}${idHamburguesa}/ingredientes`);
  }

  updateHamburguesa(idHamburguesa: number, hamburguesa: Hamburguesa, ingredientes: { codIngrediente: number; cantidad: number }[]): Observable<void> {
    const formData: FormData = new FormData();
    formData.append('nombre', hamburguesa.nombre);
    formData.append('descripcion', hamburguesa.descripcion);
    formData.append('precio', hamburguesa.precio !== undefined && hamburguesa.precio !== null ? hamburguesa.precio.toString() : '');
    formData.append('ingredientes', JSON.stringify(ingredientes));
    if (hamburguesa.imagen instanceof File) {
      formData.append('imagen', hamburguesa.imagen, hamburguesa.imagen.name);
    }
    return this.http.put<void>(this.myAppUrl + this.myApiUrl + idHamburguesa, formData);
  }
}

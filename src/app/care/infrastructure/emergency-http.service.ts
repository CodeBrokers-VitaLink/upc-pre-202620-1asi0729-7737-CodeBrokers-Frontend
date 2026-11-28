import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EmergencyPort } from '../application/emergency.port';
import { EmergencySimulation } from '../domain/model/emergency-simulation.entity';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class EmergencyHttpService implements EmergencyPort {
  private readonly http = inject(HttpClient);

  private url(patientId: string): string {
    return environment.apiUrl + '/patients/' + encodeURIComponent(patientId) + '/emergencies';
  }

  list(patientId: string) { return this.http.get<EmergencySimulation[]>(this.url(patientId)); }
  activate(patientId: string) { return this.http.post<EmergencySimulation>(this.url(patientId), {}); }
}

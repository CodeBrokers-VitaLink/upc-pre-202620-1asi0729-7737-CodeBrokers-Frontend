import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { EmergencySimulation } from '../domain/model/emergency-simulation.entity';

export interface EmergencyPort {
  list(patientId: string): Observable<EmergencySimulation[]>;
  activate(patientId: string): Observable<EmergencySimulation>;
}

export const EMERGENCY_PORT = new InjectionToken<EmergencyPort>('EMERGENCY_PORT');

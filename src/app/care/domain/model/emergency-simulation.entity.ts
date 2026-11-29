import { AlertStatus } from './alert.entity';

export interface EmergencySimulation {
  id: string;
  patientId: string;
  address: string;
  raisedAt: string;
  status: AlertStatus;
  simulation: boolean;
  dispatchStatus?: 'REGISTERED';
}

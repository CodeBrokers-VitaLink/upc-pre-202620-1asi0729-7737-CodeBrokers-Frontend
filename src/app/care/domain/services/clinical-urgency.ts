import { CareAlert } from '../model/alert.entity';
import { CareRecord } from '../model/record.entity';
import { MeasurementRange } from '../model/measurement-range.entity';
import { Patient } from '../model/patient.entity';
import { MeasurementAssessment } from './measurement-assessment';

export class ClinicalUrgency {
  static requiresImmediateReview(
    patient: Patient | undefined, records: CareRecord[],
    ranges: MeasurementRange[], alerts: CareAlert[],
  ): boolean {
    if (!patient) return false;
    if (alerts.some(alert => alert.patientId === patient.id && alert.open &&
      alert.severity === 'HIGH' && alert.type !== 'ambulanceRequest')) return true;
    if (patient.age < 18) return false;
    const ordered = records.filter(record => record.patientId === patient.id)
      .slice().sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));
    return ['heartRate', 'oxygen', 'glucose', 'bloodPressure'].some(type => {
      const latest = ordered.find(record => record.type === type);
      return !!latest && MeasurementAssessment.level(latest, ranges) === 'danger';
    });
  }
}

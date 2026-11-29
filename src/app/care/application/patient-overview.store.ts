import { Injectable, computed, inject } from '@angular/core';
import { CareStore } from './care.store';
import { MeasurementAssessment } from '../domain/services/measurement-assessment';

@Injectable({ providedIn: 'root' })
export class PatientOverviewStore {
  private readonly store = inject(CareStore);
  readonly cards = computed(() => this.store.professionalPatients().map(patient => {
    const open = this.store.alertsFor(patient.id).filter(alert => alert.open);
    const priority = Math.max(0, ...open.map(alert => alert.priority));
    const records = this.store.recordsFor(patient.id);
    const measurements = ['heartRate', 'oxygen', 'glucose', 'bloodPressure'].map(type => {
      const record = records.find(record => record.type === type);
      const level = record && patient.age >= 18 ? MeasurementAssessment.level(record, this.store.data().measurementRanges) : 'unknown';
      const range = this.store.data().measurementRanges.find(range => range.id === type && range.unit === record?.unit);
      const bound = (value: number) => Number(value.toFixed(2));
      const reference = range?.systolic && range.diastolic
        ? bound(range.systolic.normalMin) + '–' + bound(range.systolic.normalMax) + ' / ' + bound(range.diastolic.normalMin) + '–' + bound(range.diastolic.normalMax)
        : range?.normalMin != null && range.normalMax != null ? range.normalMin + '–' + range.normalMax : null;
      return {type, record, level, reference};
    });
    const levels = measurements.map(measurement => measurement.level);
    const level = priority === 3 || levels.includes('danger') ? 'danger'
      : priority >= 1 || levels.includes('warning') ? 'warning'
      : levels.includes('unknown') ? 'unknown' : 'normal';
    const label = level === 'danger' ? 'patientStatusDanger' : level === 'warning' ? 'patientStatusWarning'
      : level === 'unknown' ? 'patientStatusUnknown' : 'patientStatusNormal';
    const rank = { danger: 3, warning: 2, unknown: 1, normal: 0 }[level];
    const status = open.some(alert => alert.status === 'PENDING') ? 'PENDING'
      : open.length ? 'IN_REVIEW'
      : this.store.alertsFor(patient.id).length ? 'ATTENDED' : 'NO_ALERTS';
    return {patient, priority: rank, level, label, measurements, status,
      openCount: open.length, lastRecordAt: records[0]?.recordedAt ?? patient.lastRecordAt};
  }).sort((a,b) => b.priority - a.priority));
}

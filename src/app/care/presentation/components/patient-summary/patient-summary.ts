import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PatientOverviewStore } from '../../../application/patient-overview.store';
import { LocalizedDateService } from '../../../../shared/i18n/localized-date.service';
@Component({
  selector: 'app-patient-summary',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './patient-summary.html',
  styleUrl: './patient-summary.css',
})
export class PatientSummary {
  readonly dates = inject(LocalizedDateService);
  readonly cards = inject(PatientOverviewStore).cards;
}

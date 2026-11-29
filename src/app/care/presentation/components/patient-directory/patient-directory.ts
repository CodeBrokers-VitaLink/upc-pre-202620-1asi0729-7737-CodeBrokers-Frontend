import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PatientOverviewStore } from '../../../application/patient-overview.store';
import { LocalizedDateService } from '../../../../shared/i18n/localized-date.service';

@Component({
  selector: 'app-patient-directory',
  imports: [RouterLink, TranslatePipe],
  template: `
  <section class="directory" aria-labelledby="patient-directory-title">
    <div class="heading"><div><h2 id="patient-directory-title">{{ 'directory.title' | translate }}</h2><p>{{ 'directory.description' | translate }}</p></div><span class="count">{{ filtered().length }} / {{ overview.cards().length }}</span></div>
    <div class="filters">
      <label class="search">{{ 'app.search' | translate }}<input type="search" [value]="query()" (input)="setQuery($any($event.target).value)" [placeholder]="'directory.search' | translate" /></label>
      <label>{{ 'directory.priority' | translate }}<select [value]="priority()" (change)="setPriority($any($event.target).value)">
        @for (level of ['all','danger','warning','normal','unknown']; track level) { <option [value]="level">{{ 'directory.' + level | translate }}</option> }
      </select></label>
      <label>{{ 'app.status' | translate }}<select [value]="status()" (change)="setStatus($any($event.target).value)">
        @for (state of ['ALL','PENDING','IN_REVIEW','ATTENDED','NO_ALERTS']; track state) { <option [value]="state">{{ 'directory.' + state | translate }}</option> }
      </select></label>
      <button type="button" class="clear" (click)="clear()">{{ 'app.clear' | translate }}</button>
    </div>
    <p class="context">{{ 'directory.context' | translate }}</p>
    <div class="cards">
      @for (card of visible(); track card.patient.id) {
        <a class="patient" [attr.data-level]="card.level" [routerLink]="['/doctor/patients', card.patient.id]">
          <div class="identity"><span class="avatar">{{ card.patient.initials }}</span><div><h3>{{ card.patient.name }}</h3><small>{{ card.patient.age }} {{ 'app.years' | translate }}</small></div><span class="arrow" aria-hidden="true">↗</span></div>
          <div class="badges"><span class="priority">{{ 'directory.' + card.level | translate }}</span><span class="status">{{ 'directory.' + card.status | translate }}</span></div>
          <div class="meta"><span>{{ 'app.openAlerts' | translate }} <strong>{{ card.openCount }}</strong></span><small>{{ 'app.lastRecord' | translate }}: {{ dates.format(card.lastRecordAt) }}</small></div>
          <span class="detail">{{ 'directory.detail' | translate }} →</span>
        </a>
      } @empty { <p class="empty" role="status">{{ 'directory.empty' | translate }}</p> }
    </div>
    @if (visible().length < filtered().length) { <button class="more" type="button" (click)="limit.update(more)">{{ 'directory.more' | translate }}</button> }
  </section>`,
  styles: [`
    :host{display:block;margin-top:28px}.directory{background:#fff;padding:24px;border:1px solid var(--line,#dbe4e8);border-radius:16px}.heading{display:flex;justify-content:space-between;align-items:center;gap:16px}h2{font-size:23px;margin:0 0 6px}p{line-height:1.5;color:var(--muted,#52636b)}.heading p{margin:0;font-size:14px}.count{padding:7px 12px;background:#edf5f1;border-radius:20px;white-space:nowrap;font-size:14px}
    .filters{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:22px 0 12px}label{display:flex;flex-direction:column;gap:7px;font-size:13px;font-weight:600;min-width:160px}.search{flex:1}input,select,button{font:inherit;box-sizing:border-box;border:1px solid #cad9d3;border-radius:9px;min-height:44px;padding:10px 12px;background:white;color:#21463d}input{width:100%}button{cursor:pointer;font-weight:600}button:hover{background:#edf6f1}input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #087b63;outline-offset:3px}
    .context{font-size:12px;margin:12px 0 18px}.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:14px}.patient{text-decoration:none;color:inherit;border:1px solid #dbe4df;border-left:4px solid #879b94;border-radius:12px;padding:17px;transition:border-color .15s,box-shadow .15s}.patient:hover{box-shadow:0 4px 14px #174b5610;border-color:#8fb6a7}.identity{display:flex;align-items:center;gap:10px}.avatar{display:grid;place-items:center;width:40px;height:40px;flex-shrink:0;background:#edf5f1;border-radius:50%;font-size:14px;font-weight:700;color:#087b63}h3{font-size:16px;margin:0 0 4px;overflow-wrap:anywhere}small{font-size:12px;color:#52636b}.arrow{margin-left:auto;color:#087b63}.badges{display:flex;gap:6px;flex-wrap:wrap;margin:15px 0}.badges span{font-size:11px;border-radius:20px;padding:5px 8px;background:#f0f4f2}.priority{font-weight:700}.patient[data-level=danger]{border-left-color:#b8444b}.patient[data-level=danger] .priority{background:#fcebec;color:#9e3039}.patient[data-level=warning]{border-left-color:#ad7c15}.patient[data-level=warning] .priority{background:#fff3d8;color:#825b0f}.patient[data-level=normal]{border-left-color:#21815c}.patient[data-level=normal] .priority{background:#e9f6ed;color:#196345}.meta{display:flex;flex-direction:column;gap:8px;font-size:12px}.meta strong{float:right}.detail{display:block;margin-top:14px;padding-top:12px;border-top:1px solid #edf1ef;font-size:12px;color:#087b63;font-weight:600}.more{display:block;margin:20px auto 0}.empty{padding:20px 0}.clear{font-size:13px}@media(max-width:600px){.directory{padding:18px}.filters label,.clear{width:100%}}
  `]
})
export class PatientDirectory {
  readonly overview = inject(PatientOverviewStore);
  readonly dates = inject(LocalizedDateService);
  readonly query = signal('');
  readonly priority = signal('all');
  readonly status = signal('ALL');
  readonly limit = signal(6);
  readonly more = (value: number) => value + 6;
  private normalize(value: string) {
    return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }
  readonly filtered = computed(() => {
    const search = this.normalize(this.query());
    return this.overview.cards().filter(card =>
      this.normalize(card.patient.name + ' ' + card.patient.id).includes(search) &&
      (this.priority() === 'all' || card.level === this.priority()) &&
      (this.status() === 'ALL' || card.status === this.status()));
  });
  readonly visible = computed(() => this.filtered().slice(0, this.limit()));
  setQuery(value: string) { this.query.set(value); this.limit.set(6); }
  setPriority(value: string) { this.priority.set(value); this.limit.set(6); }
  setStatus(value: string) { this.status.set(value); this.limit.set(6); }
  clear() { this.setQuery(''); this.setPriority('all'); this.setStatus('ALL'); }
}

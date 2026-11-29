import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, timer } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { EMERGENCY_PORT } from '../../../application/emergency.port';
import { EmergencySimulation } from '../../../domain/model/emergency-simulation.entity';
import { CareStore } from '../../../application/care.store';
import { AuthenticationStore } from '../../../../iam/application/authentication.store';
import { ClinicalUrgency } from '../../../domain/services/clinical-urgency';
import { LocalizedDateService } from '../../../../shared/i18n/localized-date.service';

@Component({
  selector: 'app-emergency',
  imports: [TranslatePipe],
  template: `
  @if (showPanel()) {
  <article class="emergency-panel" aria-label="{{ 'emergency.title' | translate }}">
    <div class="heading">
      <span class="heart" aria-hidden="true">♥<sup>+</sup></span>
      <div class="grow"><h2>{{ 'emergency.title' | translate }}</h2></div>
      @if (canRequest()) {
      <button class="activate" type="button" (click)="confirming.set(true)"
        [disabled]="loading() || busy() || !!active() || !address().trim()">
        <span aria-hidden="true">+</span> {{ 'emergency.action' | translate }}
      </button>
      }
    </div>
    @if (!address().trim()) { <p class="error">{{ 'emergency.noAddress' | translate }}</p> }
    @if (confirming() && canRequest()) {
      <section class="confirmation" aria-label="{{ 'emergency.confirmTitle' | translate }}">
        <h3>{{ 'emergency.confirmTitle' | translate }}</h3>
        <p>{{ 'emergency.confirmDescription' | translate }}</p>
        <p><strong>{{ 'emergency.address' | translate }}:</strong> {{ address() }}</p>
        <div class="actions">
          <button type="button" class="confirm" (click)="activate()" [disabled]="busy()">{{ 'emergency.confirm' | translate }}</button>
          <button type="button" (click)="confirming.set(false)" [disabled]="busy()">{{ 'emergency.cancel' | translate }}</button>
        </div>
      </section>
    }
    @if (error()) { <p class="error" role="alert">{{ error() | translate }}</p> }
    @if (loading()) { <p role="status">{{ 'emergency.loading' | translate }}</p> }
    @if (active(); as emergency) {
      <section class="dispatch" role="status">
        <span class="request-badge">{{ 'emergency.registered' | translate }}</span>
        <h3>{{ 'emergency.onWay' | translate }}</h3>
        <p>{{ 'emergency.toAddress' | translate }} <strong>{{ emergency.address }}</strong></p>
        <small>{{ dates.dateTime(emergency.raisedAt) }}</small>
        <p class="dispatch-status">{{ 'emergency.pendingDispatch' | translate }}</p>
      </section>
    } @else if (latest(); as previous) {
      <p class="finished" role="status">{{ 'emergency.finished' | translate }} · {{ dates.dateTime(previous.raisedAt) }}</p>
    }
  </article>
  }`,
  styles: [`
    :host{display:block}.emergency-panel{margin:20px 0;background:#fff;border:1px solid #dbe4e8;border-radius:16px;padding:24px;color:#174b56}
    .heading{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.grow{flex:1;min-width:160px}h2{font-size:20px;margin:0 0 6px}p{line-height:1.55;margin:8px 0}h3{margin:10px 0;font-size:19px}
    .heading p,small{color:#52636b;font-size:14px}.heart{position:relative;display:grid;place-items:center;background:#e7f5ee;border-radius:14px;width:48px;height:48px;color:#087b63;font-size:30px}.heart sup{position:absolute;top:5px;right:5px;font-size:17px}
    button{font:inherit;font-size:14px;font-weight:600;min-height:44px;padding:10px 16px;border:1px solid #cadbd6;border-radius:9px;background:#fff;color:#174b56;cursor:pointer}button:disabled{opacity:.5;cursor:default}button:focus-visible{outline:3px solid #087b63;outline-offset:3px}
    .activate{color:#a3313c;border-color:#e7b7bd;background:#fff6f6}.activate:hover:not(:disabled){background:#ffe9eb}.activate span{font-size:20px;margin-right:5px}
    .confirmation{margin-top:18px;padding:18px;border:1px solid #e1ce9e;background:#fffaf0;border-radius:12px}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}.confirm{background:#087b63;border-color:#087b63;color:white}
    .dispatch{margin-top:20px;padding:20px;border:1px solid #9ecbb9;background:#edf8f2;border-radius:12px}.request-badge{display:inline-block;background:#fff2d2;color:#71541a;padding:5px 10px;border-radius:20px;font-size:12px;font-weight:700;letter-spacing:.04em}
    .dispatch-status{font-size:14px;font-weight:600}.error{color:#a3313c;font-size:14px}.finished{color:#087b63;font-size:14px}strong{overflow-wrap:anywhere}
    @media(max-width:600px){.emergency-panel{padding:18px}.activate{width:100%}}
  `]
})
export class Emergency {
  readonly patientId = input.required<string>();
  readonly address = input.required<string>();
  private readonly service = inject(EMERGENCY_PORT);
  private readonly care = inject(CareStore);
  private readonly auth = inject(AuthenticationStore);
  readonly doctor = computed(() => this.auth.role() === 'doctor');
  readonly critical = computed(() => ClinicalUrgency.requiresImmediateReview(
    this.care.data().patients.find(value => value.id === this.patientId()),
    this.care.recordsFor(this.patientId()), this.care.data().measurementRanges,
    this.care.alertsFor(this.patientId()),
  ));
  private readonly destroy = inject(DestroyRef);
  readonly dates = inject(LocalizedDateService);
  readonly rows = signal<EmergencySimulation[]>([]);
  readonly latest = computed(() => this.rows().find(row => row.dispatchStatus === 'REGISTERED'));
  readonly active = computed(() => this.rows().find(row =>
    row.dispatchStatus === 'REGISTERED' && row.status !== 'ATTENDED'));
  readonly canRequest = computed(() => this.doctor() && this.critical() && !this.active());
  readonly showPanel = computed(() => this.canRequest() || !!this.active() || !!this.latest());
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly confirming = signal(false);
  readonly error = signal('');
  private generation = 0;

  constructor() {
    effect(cleanup => {
      const id = this.patientId(), generation = ++this.generation;
      this.rows.set([]); this.confirming.set(false); this.error.set(''); this.loading.set(true);
      const subscription = timer(0, 15000).pipe(
        switchMap(() => this.service.list(id).pipe(catchError(() => {
          if (generation === this.generation) this.error.set('emergency.loadError');
          return of(null);
        }))),
      ).subscribe(rows => {
        if (generation !== this.generation) return;
        this.loading.set(false);
        if (rows) { this.rows.set(rows); this.error.set(''); }
      });
      cleanup(() => { subscription.unsubscribe(); this.generation++; });
    });
  }

  activate() {
    if (this.busy() || !this.canRequest() || !this.confirming() || !this.address().trim()) return;
    const generation = this.generation;
    this.busy.set(true); this.error.set('');
    this.service.activate(this.patientId()).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: emergency => {
        this.busy.set(false);
        if (generation !== this.generation) return;
        this.rows.update(rows => [emergency, ...rows]);
        this.confirming.set(false); this.care.load();
      },
      error: error => {
        this.busy.set(false);
        if (generation !== this.generation) return;
        this.error.set(error.status === 409 ? 'emergency.duplicate' :
          error.status === 403 ? 'emergency.doctorOnly' : error.status === 400 ? 'emergency.noAddress' : 'emergency.sendError');
      },
    });
  }
}

import { Component, inject } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { UI } from "../shared/ui";
import { HallEaseService } from "../core/data.service";
import { localDate, monthEnd, valueOf } from "../core/models";
import { reporting, collectionPoints, downloadCsv } from "../core/analytics";
import { CollectionChart } from "../shared/charts";
import { DateRange } from "../shared/date-range";
import { BookingDetails } from "../shared/dialogs";
@Component({
  selector: "app-reports",
  imports: [...UI, DateRange, CollectionChart],
  template: ` <section class="page-heading">
      <div>
        <span class="eyebrow">TURN NUMBERS INTO CLARITY</span>
        <h1>Reports</h1>
        <p>Understand your venues. Plan your next chapter with confidence.</p>
      </div>
      <button mat-flat-button (click)="download()" [disabled]="!valid">
        <app-icon name="download" /> Download CSV
      </button>
    </section>
    <section class="panel report-filters">
      <div><app-icon name="filter" /><strong>Report filters</strong></div>
      <app-date-range [(from)]="from" [(to)]="to" /><mat-form-field
        subscriptSizing="dynamic"
        ><mat-label>Hall</mat-label
        ><mat-select [(ngModel)]="hallId"
          ><mat-option value="">All halls</mat-option>
          @for (h of api.halls(); track h.id) {
            <mat-option [value]="h.id">{{ h.name }}</mat-option>
          }
        </mat-select></mat-form-field
      >
    </section>
    @if (!valid) {
      <p class="alert error">Select a valid start and end date.</p>
    }
    <div class="stat-grid">
      <article class="stat-card">
        <div class="stat-top">
          <span>Payment Collections</span
          ><span class="stat-icon green"><app-icon name="wallet" /></span>
        </div>
        <strong>{{ report.collection | inr: true }}</strong>
        <p class="stat-caption">Actual receipts · by payment date</p>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Booking Value</span
          ><span class="stat-icon indigo"><app-icon name="calendar" /></span>
        </div>
        <strong>{{ report.bookingValue | inr: true }}</strong>
        <p class="stat-caption">
          {{ report.active.length }} non-cancelled events · by event date
        </p>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Hall Occupancy</span
          ><span class="stat-icon indigo"><app-icon name="building" /></span>
        </div>
        <strong
          >{{ report.occupancy | number: "1.1-1" }}<small>%</small></strong
        >
        <p class="stat-caption">Reserved hours / active hall opening hours</p>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Outstanding Balance</span
          ><span class="stat-icon amber"><app-icon name="clock" /></span>
        </div>
        <strong>{{ report.outstanding | inr: true }}</strong>
        <p class="stat-caption">Current balance for events in period</p>
      </article>
    </div>
    <div class="dashboard-charts">
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Monthly payment collections</h2>
            <p>Money received, grouped by receipt month</p>
          </div>
          <span class="chart-key"><i></i> Collections</span>
        </div>
        <div class="chart-headline">
          <strong>{{ report.collection | inr }}</strong
          ><span class="muted small">Actual collections</span>
        </div>
        <app-collection-chart [points]="points" />
      </section>
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Bookings by hall</h2>
            <p>Non-cancelled bookings by event date</p>
          </div>
        </div>
        <div class="hall-bars">
          @for (h of hallCounts; track h.id) {
            <div class="hall-bar-row">
              <div>
                <span>{{ h.name }}</span
                ><strong>{{ h.count }}</strong>
              </div>
              <div class="bar-track">
                <span [style.width.%]="(h.count / maxCount) * 100"></span>
              </div>
            </div>
          } @empty {
            <p class="empty">No halls match your filters.</p>
          }
        </div>
      </section>
    </div>
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>Outstanding payment summary</h2>
          <p>Events in the selected period with a remaining balance</p>
        </div>
        <span class="count-chip amber">{{ due.length }} bookings</span>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Customer / Booking</th>
              <th>Hall</th>
              <th>Event date</th>
              <th>Booking value</th>
              <th>Payments received</th>
              <th>Outstanding</th>
            </tr>
          </thead>
          <tbody>
            @for (b of due; track b.id) {
              <tr>
                <td>
                  <button class="id-link" (click)="view(b.id)">
                    {{ api.customer(b.customerId).name }}</button
                  ><small>{{ b.id }}</small>
                </td>
                <td>{{ api.hall(b.hallId).name }}</td>
                <td>{{ b.date | date: "dd MMM yyyy" }}</td>
                <td>{{ value(b) | inr }}</td>
                <td>{{ api.paid(b) | inr }}</td>
                <td class="amber-text">{{ api.balance(b) | inr }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="empty">
                  No outstanding balances for these filters.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
    <p class="report-explainer">
      <app-icon name="help" /> Collections use payment dates; booking value and
      balances use event dates. Cancelled bookings are excluded from booking
      value and receivables. Their historical receipts remain in collections.
    </p>`,
})
export class Reports {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  snack = inject(MatSnackBar);
  from = this.initialFrom();
  to = monthEnd();
  hallId = "";
  value = valueOf;
  initialFrom() {
    const d = new Date();
    d.setMonth(d.getMonth() - 5, 1);
    return localDate(d);
  }
  get valid() {
    return !!this.from && !!this.to && this.from <= this.to;
  }
  get report() {
    return reporting(this.api.state(), this.from, this.to, this.hallId);
  }
  get points() {
    return collectionPoints(this.report.payments, this.from, this.to);
  }
  get hallCounts() {
    return this.api
      .halls()
      .filter((h) => !this.hallId || h.id === this.hallId)
      .map((h) => ({
        ...h,
        count: this.report.active.filter((b) => b.hallId === h.id).length,
      }));
  }
  get maxCount() {
    return Math.max(1, ...this.hallCounts.map((h) => h.count));
  }
  get due() {
    return this.report.active
      .filter((b) => this.api.balance(b) > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  view(id: string) {
    this.dialogs.open(BookingDetails, {
      data: id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
  download() {
    if (!this.valid) return;
    const r = this.report;
    const rows: unknown[][] = [
      [
        "HallEase report",
        this.from,
        this.to,
        this.hallId ? this.api.hall(this.hallId).name : "All halls",
      ],
      ["Metric", "Amount (INR)"],
      ["Payment collections", r.collection / 100],
      ["Booking value (non-cancelled)", r.bookingValue / 100],
      ["Current outstanding balance", r.outstanding / 100],
      ["Occupancy (%)", r.occupancy.toFixed(2)],
      [],
      ["PAYMENT COLLECTIONS — by payment date"],
      [
        "Receipt",
        "Booking",
        "Customer",
        "Hall",
        "Payment date",
        "Method",
        "Amount (INR)",
        "Receipt status",
      ],
    ];
    for (const p of r.payments) {
      const b = this.api.bookings().find((b) => b.id === p.bookingId)!;
      rows.push([
        p.id,
        b.id,
        this.api.customer(b.customerId).name,
        this.api.hall(b.hallId).name,
        p.date,
        p.method,
        p.amount / 100,
        p.status,
      ]);
    }
    rows.push(
      [],
      ["BOOKINGS — by event date"],
      [
        "Booking",
        "Customer",
        "Hall",
        "Event date",
        "Start",
        "End",
        "Booking status",
        "Booking value (INR)",
        "Payments received to date (INR)",
        "Outstanding receivable (INR)",
      ],
    );
    for (const b of r.bookings)
      rows.push([
        b.id,
        this.api.customer(b.customerId).name,
        this.api.hall(b.hallId).name,
        b.date,
        b.start,
        b.end,
        b.status,
        valueOf(b) / 100,
        this.api.paid(b) / 100,
        b.status === "Cancelled" ? 0 : this.api.balance(b) / 100,
      ]);
    downloadCsv(`hallease-report-${this.from}-to-${this.to}.csv`, rows);
    this.snack.open("Filtered report downloaded", "Dismiss", {
      duration: 3000,
    });
  }
}

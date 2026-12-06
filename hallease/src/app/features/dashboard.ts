import { Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { HallEaseService } from "../core/data.service";
import { Booking, STATUSES, dateAt, localDate, monthEnd } from "../core/models";
import { reporting, collectionPoints } from "../core/analytics";
import { UI } from "../shared/ui";
import { DateRange } from "../shared/date-range";
import { CollectionChart, StatusChart } from "../shared/charts";
import { BookingDetails, BookingForm, PaymentForm } from "../shared/dialogs";
@Component({
  selector: "app-dashboard",
  imports: [...UI, RouterLink, DateRange, CollectionChart, StatusChart],
  template: ` <section class="page-heading">
      <div>
        <div class="eyebrow">YOUR VENUE, AT A GLANCE</div>
        <h1>Dashboard</h1>
        <p>Welcome back, Admin. Here’s what’s happening at your venues.</p>
      </div>
      <div class="heading-actions">
        <app-date-range [(from)]="from" [(to)]="to" /><button
          mat-flat-button
          (click)="newBooking()"
        >
          <app-icon name="plus" /> New Booking
        </button>
      </div>
    </section>
    @if (!from || !to || from > to) {
      <div class="alert error">Choose a valid start and end date.</div>
    }
    <div class="stat-grid">
      <article class="stat-card">
        <div class="stat-top">
          <span>Total Bookings</span
          ><span class="stat-icon indigo"><app-icon name="calendar" /></span>
        </div>
        <strong>{{ report.bookings.length }}</strong>
        <div class="stat-foot">
          <span class="indigo-text"
            >{{ report.active.length }} non-cancelled</span
          ><span>in selected period</span>
        </div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Available Halls Today</span
          ><span class="stat-icon green"><app-icon name="building" /></span>
        </div>
        <strong
          >{{ available }}<small> / {{ activeHalls }}</small></strong
        >
        <div class="stat-foot">
          <span class="green-text">No reservations</span
          ><span>{{ today | date: "dd MMM yyyy" }}</span>
        </div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Payments Collected</span
          ><span class="stat-icon green"><app-icon name="wallet" /></span>
        </div>
        <strong>{{ report.collection | inr: true }}</strong>
        <div class="stat-foot">
          <span class="green-text">{{ report.payments.length }} receipts</span
          ><span>by payment date</span>
        </div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Outstanding Balance</span
          ><span class="stat-icon amber"><app-icon name="clock" /></span>
        </div>
        <strong>{{ report.outstanding | inr: true }}</strong>
        <div class="stat-foot">
          <span class="amber-text">{{ pending.length }} bookings</span
          ><span>by event date</span>
        </div>
      </article>
    </div>
    <div class="dashboard-charts">
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Payment collections</h2>
            <p>Actual payments received in the selected period</p>
          </div>
          <span class="chart-key"><i></i> Collections</span>
        </div>
        <div class="chart-headline">
          <strong>{{ report.collection | inr }}</strong><span
            class="muted small"
            >Total collected</span
          >
        </div>
        <app-collection-chart [points]="points" />
      </section>
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Booking overview</h2>
            <p>A breakdown by booking status</p>
          </div>
        </div>
        <app-status-chart [points]="statusPoints" />
      </section>
    </div>
    <div class="dashboard-lower">
      <section class="panel table-panel">
        <div class="panel-heading">
          <div>
            <h2>
              Upcoming events
              <span class="count-chip">{{ upcoming.length }}</span>
            </h2>
            <p>Your next celebrations in the selected period</p>
          </div>
          <a mat-button routerLink="/bookings">View all bookings</a>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer / Event</th>
                <th>Hall</th>
                <th>Event date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (b of upcoming.slice(0, 5); track b.id) {
                <tr>
                  <td>
                    <button
                      class="customer-cell text-button"
                      (click)="details(b)"
                    >
                      <span class="initials">{{
                        initials(api.customer(b.customerId).name)
                      }}</span><span
                        ><strong>{{ api.customer(b.customerId).name }}</strong
                        ><small>{{ b.eventType }}</small></span
                      >
                    </button>
                  </td>
                  <td>{{ api.hall(b.hallId).name }}</td>
                  <td>
                    <strong>{{ b.date | date: "dd MMM yyyy" }}</strong><small
                      >{{ b.start }}–{{ b.end }}</small
                    >
                  </td>
                  <td class="numeric">
                    {{ b.rent + extra(b) - b.discount | inr }}
                  </td>
                  <td><app-status [value]="b.status" /></td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="empty">
                    No upcoming events in this period. Try a wider date range.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="table-footer">
          <span
            >Showing {{ upcoming.length > 5 ? 5 : upcoming.length }} of
            {{ upcoming.length }} upcoming events</span
          ><span>Sorted by event date</span>
        </div>
      </section>
      <section class="panel pending-panel">
        <div class="panel-heading">
          <div>
            <h2>Pending payments</h2>
            <p>A little follow-up goes a long way</p>
          </div>
          <span class="count-chip amber">{{ pending.length }}</span>
        </div>
        @for (b of pending.slice(0, 4); track b.id) {
          <button class="pending-item" (click)="pay(b)">
            <span class="initials">{{
              initials(api.customer(b.customerId).name)
            }}</span><span class="pending-name"
              ><strong>{{ api.customer(b.customerId).name }}</strong
              ><small>{{ b.id }} · {{ b.date | date: "dd MMM" }}</small></span
            ><span class="pending-amount"
              ><strong>{{ api.balance(b) | inr }}</strong
              ><small [class.red-text]="api.overdue(b)">{{
                api.overdue(b) ? "Overdue" : "Pending"
              }}</small></span
            >
          </button>
        } @empty {
          <div class="empty">
            <app-icon name="check" />
            <p>All payments in this period are settled.</p>
          </div>
        }
        <a mat-button routerLink="/payments" class="pending-link"
          >Manage payments</a
        >
      </section>
    </div>
    <div class="dashboard-note">
      <app-icon name="shield" /><span
        >Everything in sync. Booking values, receipts, and balances come from
        the same records.</span
      ><a routerLink="/reports">Explore reports</a>
    </div>`,
})
export class Dashboard {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  today = dateAt(0);
  from = this.initialFrom();
  to = monthEnd();
  initialFrom() {
    const d = new Date();
    d.setMonth(d.getMonth() - 5, 1);
    return localDate(d);
  }
  get report() {
    return reporting(this.api.state(), this.from, this.to);
  }
  get points() {
    return collectionPoints(this.report.payments, this.from, this.to);
  }
  get statusPoints() {
    return ["Confirmed", "Held", "Completed", "Cancelled"].map((label) => ({
      label,
      value: this.report.bookings.filter((b) => b.status === label).length,
    }));
  }
  get activeHalls() {
    return this.api.halls().filter((h) => h.active).length;
  }
  get available() {
    return this.api
      .halls()
      .filter(
        (h) =>
          h.active &&
          !this.api
            .bookings()
            .some(
              (b) =>
                b.hallId === h.id &&
                b.date === this.today &&
                b.status !== "Cancelled",
            ),
      ).length;
  }
  get upcoming() {
    return this.report.bookings
      .filter((b) => b.date >= this.today && b.status !== "Cancelled")
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
      );
  }
  get pending() {
    return this.report.active
      .filter((b) => this.api.balance(b) > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  initials(name: string) {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("");
  }
  extra(b: Booking) {
    return b.extras.reduce((s, e) => s + e.amount, 0);
  }
  newBooking() {
    this.dialogs.open(BookingForm, {
      data: {},
      width: "800px",
      maxWidth: "96vw",
    });
  }
  details(b: Booking) {
    this.dialogs.open(BookingDetails, {
      data: b.id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
  pay(b: Booking) {
    this.dialogs.open(PaymentForm, {
      data: { bookingId: b.id },
      width: "520px",
      maxWidth: "96vw",
    });
  }
}

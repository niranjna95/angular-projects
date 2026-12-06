import { Component, inject } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { UI } from "../shared/ui";
import { HallEaseService } from "../core/data.service";
import { Payment, METHODS, inRange, paymentStatus } from "../core/models";
import { PaymentForm, ReceiptDialog, BookingDetails } from "../shared/dialogs";
@Component({
  selector: "app-payments",
  imports: [...UI],
  template: ` <section class="page-heading">
      <div>
        <span class="eyebrow">EVERY RUPEE, ACCOUNTED FOR</span>
        <h1>Payments</h1>
        <p>A clear picture of what’s collected and what’s still due.</p>
      </div>
      <button mat-flat-button (click)="record()">
        <app-icon name="plus" /> Record Payment
      </button>
    </section>
    <div class="stat-grid three">
      <article class="stat-card">
        <div class="stat-top">
          <span>Payments Collected</span
          ><span class="stat-icon green"><app-icon name="wallet" /></span>
        </div>
        <strong>{{ collected | inr: true }}</strong>
        <p class="stat-caption">
          {{ filtered.length }} receipts matching filters
        </p>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Outstanding Balance</span
          ><span class="stat-icon amber"><app-icon name="clock" /></span>
        </div>
        <strong>{{ outstanding | inr: true }}</strong>
        <p class="stat-caption">All non-cancelled bookings · current balance</p>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span>Overdue Balance</span
          ><span class="stat-icon red"><app-icon name="calendar" /></span>
        </div>
        <strong>{{ overdue | inr: true }}</strong>
        <p class="stat-caption">All past events with an unpaid balance</p>
      </article>
    </div>
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>Payment history</h2>
          <p>
            Receipts show money collected; settlement shows the booking’s
            current payment status.
          </p>
        </div>
      </div>
      <div class="filter-bar">
        <div class="table-search">
          <app-icon name="search" /><input
            aria-label="Search payments"
            placeholder="Receipt, customer or booking…"
            [(ngModel)]="search"
            (ngModelChange)="page = 0"
          />
        </div>
        <mat-form-field subscriptSizing="dynamic"
          ><mat-label>Payment method</mat-label
          ><mat-select [(ngModel)]="method" (selectionChange)="page = 0"
            ><mat-option value="">All methods</mat-option>
            @for (m of methods; track m) {
              <mat-option [value]="m">{{ m }}</mat-option>
            }
          </mat-select></mat-form-field
        ><mat-form-field subscriptSizing="dynamic"
          ><mat-label>Payment status</mat-label
          ><mat-select [(ngModel)]="status" (selectionChange)="page = 0"
            ><mat-option value="">All receipts</mat-option
            ><mat-option value="Paid">Paid bookings</mat-option
            ><mat-option value="Partially Paid"
              >Partially paid bookings</mat-option
            ><mat-option value="Overdue">Overdue bookings</mat-option
            ><mat-option value="Collected"
              >Collected receipts</mat-option
            ></mat-select
          ></mat-form-field
        ><mat-form-field subscriptSizing="dynamic"
          ><mat-label>From payment date</mat-label
          ><input
            matInput
            type="date"
            [(ngModel)]="from"
            (ngModelChange)="page = 0" /></mat-form-field
        ><mat-form-field subscriptSizing="dynamic"
          ><mat-label>To payment date</mat-label
          ><input
            matInput
            type="date"
            [(ngModel)]="to"
            (ngModelChange)="page = 0"
            [min]="from" /></mat-form-field
        ><button mat-button (click)="clear()">Clear</button>
      </div>
      @if (from && to && from > to) {
        <p class="alert error">End date must be on or after start date.</p>
      }
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Receipt number</th>
              <th>Customer / Booking</th>
              <th>Payment date</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Status / Settlement</th>
              <th>Receipt</th>
            </tr>
          </thead>
          <tbody>
            @for (p of rows; track p.id) {
              <tr>
                <td>
                  <button class="id-link" (click)="receipt(p)">
                    {{ p.id }}
                  </button>
                </td>
                <td>
                  <strong>{{ customer(p) }}</strong
                  ><small>{{ p.bookingId }}</small>
                </td>
                <td>{{ p.date | date: "dd MMM yyyy" }}</td>
                <td>{{ p.method }}</td>
                <td class="numeric">{{ p.amount | inr }}</td>
                <td>
                  <app-status [value]="p.status" /><small
                    [class.red-text]="settlement(p) === 'Overdue'"
                    >{{ settlement(p) }}</small
                  >
                </td>
                <td>
                  <button
                    mat-icon-button
                    (click)="receipt(p)"
                    [attr.aria-label]="'Preview receipt ' + p.id"
                    matTooltip="Preview and print receipt"
                  >
                    <app-icon name="print" />
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="empty">
                  <h3>No matching payments</h3>
                  <p>Adjust your filters or record a payment.</p>
                  <button mat-button (click)="clear()">Clear filters</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <div class="table-footer">
        <span
          >{{ filtered.length ? page * 8 + 1 : 0 }}–{{
            page * 8 + rows.length
          }}
          of {{ filtered.length }} receipts</span
        >
        <div class="pager">
          <button
            mat-icon-button
            [disabled]="page === 0"
            (click)="page = page - 1"
            aria-label="Previous payments page"
          >
            <app-icon name="chevron" class="rotate" /></button
          ><button
            mat-icon-button
            [disabled]="(page + 1) * 8 >= filtered.length"
            (click)="page = page + 1"
            aria-label="Next payments page"
          >
            <app-icon name="chevron" />
          </button>
        </div>
      </div>
    </section>
    <section class="panel due-panel">
      <div class="panel-heading">
        <div>
          <h2>Outstanding bookings</h2>
          <p>
            Includes bookings with no receipts yet. Current balances across all
            dates.
          </p>
        </div>
        <span class="count-chip">{{ due.length }}</span>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Booking / Event date</th>
              <th>Payment status</th>
              <th>Balance</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (b of due; track b.id) {
              <tr>
                <td>
                  <strong>{{ api.customer(b.customerId).name }}</strong>
                </td>
                <td>
                  <button class="id-link" (click)="view(b.id)">
                    {{ b.id }}</button
                  ><small>{{ b.date | date: "dd MMM yyyy" }}</small>
                </td>
                <td>
                  <app-status
                    [value]="
                      api.overdue(b) ? 'Overdue' : payStatus(b, api.payments())
                    "
                  />
                </td>
                <td>{{ api.balance(b) | inr }}</td>
                <td>
                  <button mat-button (click)="record(b.id)">
                    Record payment
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="empty">
                  All balances settled. You’re up to date.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>`,
})
export class Payments {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  search = "";
  from = "";
  to = "";
  method = "";
  status = "";
  page = 0;
  methods = METHODS;
  payStatus = paymentStatus;
  booking(p: Payment) {
    return this.api.bookings().find((b) => b.id === p.bookingId)!;
  }
  customer(p: Payment) {
    return this.api.customer(this.booking(p).customerId).name;
  }
  settlement(p: Payment) {
    const b = this.booking(p);
    return b.status === "Cancelled"
      ? "Cancelled booking"
      : this.api.overdue(b)
        ? "Overdue"
        : paymentStatus(b, this.api.payments());
  }
  get filtered() {
    const q = this.search.toLowerCase().trim();
    return this.api
      .payments()
      .filter(
        (p) =>
          inRange(p.date, this.from, this.to) &&
          (!this.method || p.method === this.method) &&
          (!this.status ||
            this.status === "Collected" ||
            this.settlement(p) === this.status) &&
          `${p.id} ${p.bookingId} ${this.customer(p)}`
            .toLowerCase()
            .includes(q),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  get rows() {
    return this.filtered.slice(this.page * 8, (this.page + 1) * 8);
  }
  get collected() {
    return this.filtered.reduce((s, p) => s + p.amount, 0);
  }
  get due() {
    return this.api
      .bookings()
      .filter((b) => b.status !== "Cancelled" && this.api.balance(b) > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  get outstanding() {
    return this.due.reduce((s, b) => s + this.api.balance(b), 0);
  }
  get overdue() {
    return this.due
      .filter((b) => this.api.overdue(b))
      .reduce((s, b) => s + this.api.balance(b), 0);
  }
  clear() {
    this.search = "";
    this.method = "";
    this.status = "";
    this.from = "";
    this.to = "";
    this.page = 0;
  }
  record(bookingId?: string) {
    this.dialogs.open(PaymentForm, {
      data: { bookingId },
      width: "520px",
      maxWidth: "96vw",
    });
  }
  receipt(p: Payment) {
    this.dialogs.open(ReceiptDialog, {
      data: p,
      width: "620px",
      maxWidth: "96vw",
    });
  }
  view(id: string) {
    this.dialogs.open(BookingDetails, {
      data: id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
}

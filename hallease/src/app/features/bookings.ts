import { Component, inject } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { HallEaseService } from "../core/data.service";
import { Booking, STATUSES, inRange, valueOf } from "../core/models";
import { UI } from "../shared/ui";
import { BookingForm, BookingDetails, ConfirmDialog } from "../shared/dialogs";
@Component({
  selector: "app-bookings",
  imports: [...UI],
  template: ` <section class="page-heading">
      <div>
        <span class="eyebrow">PLAN EVERY CELEBRATION</span>
        <h1>Bookings</h1>
        <p>From first enquiry to event day. Keep every detail in one place.</p>
      </div>
      <button mat-flat-button (click)="create()">
        <app-icon name="plus" /> New Booking
      </button>
    </section>
    <section class="panel">
      <div class="filter-bar">
        <div class="table-search">
          <app-icon name="search" /><input
            aria-label="Search bookings"
            placeholder="Search ID, customer or event…"
            [(ngModel)]="search"
            (ngModelChange)="page = 0"
          />
        </div>
        <mat-form-field subscriptSizing="dynamic"
          ><mat-label>Hall</mat-label
          ><mat-select [(ngModel)]="hallId" (selectionChange)="page = 0"
            ><mat-option value="">All halls</mat-option>
            @for (h of api.halls(); track h.id) {
              <mat-option [value]="h.id">{{ h.name }}</mat-option>
            }
          </mat-select></mat-form-field
        ><mat-form-field subscriptSizing="dynamic"
          ><mat-label>Booking status</mat-label
          ><mat-select [(ngModel)]="status" (selectionChange)="page = 0"
            ><mat-option value="">All statuses</mat-option>
            @for (s of statuses; track s) {
              <mat-option [value]="s">{{ s }}</mat-option>
            }
          </mat-select></mat-form-field
        ><mat-form-field subscriptSizing="dynamic"
          ><mat-label>From event date</mat-label
          ><input
            matInput
            type="date"
            [(ngModel)]="from"
            (ngModelChange)="page = 0" /></mat-form-field
        ><mat-form-field subscriptSizing="dynamic"
          ><mat-label>To event date</mat-label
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
      <div class="panel-heading slim">
        <h2>
          All bookings <span class="count-chip">{{ filtered.length }}</span>
        </h2>
        <span class="muted small"
          >Booking status and payment balance are separate</span
        >
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Customer</th>
              <th>Event / Hall</th>
              <th>Event date / Time</th>
              <th>Total amount</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (b of rows; track b.id) {
              <tr>
                <td>
                  <button class="id-link" (click)="view(b)">{{ b.id }}</button>
                </td>
                <td>
                  <strong>{{ api.customer(b.customerId).name }}</strong
                  ><small>{{ api.customer(b.customerId).phone }}</small>
                </td>
                <td>
                  <strong>{{ b.eventType }}</strong
                  ><small>{{ api.hall(b.hallId).name }}</small>
                </td>
                <td>
                  {{ b.date | date: "dd MMM yyyy"
                  }}<small>{{ b.start }}–{{ b.end }}</small>
                </td>
                <td class="numeric">{{ value(b) | inr }}</td>
                <td class="numeric" [class.amber-text]="api.balance(b) > 0">
                  {{ api.balance(b) | inr }}
                </td>
                <td><app-status [value]="b.status" /></td>
                <td>
                  <div class="row-actions">
                    <button
                      mat-icon-button
                      (click)="view(b)"
                      [attr.aria-label]="'View ' + b.id"
                      matTooltip="View details"
                    >
                      <app-icon name="eye" />
                    </button>
                    @if (b.status !== "Cancelled") {
                      <button
                        mat-icon-button
                        (click)="edit(b)"
                        [attr.aria-label]="'Edit ' + b.id"
                        matTooltip="Edit booking"
                      >
                        <app-icon name="edit" /></button
                      ><button
                        mat-icon-button
                        (click)="cancel(b)"
                        [attr.aria-label]="'Cancel ' + b.id"
                        matTooltip="Cancel booking"
                      >
                        <app-icon name="close" />
                      </button>
                    }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="8" class="empty">
                  <app-icon name="calendar" />
                  <h3>No bookings found</h3>
                  <p>Try changing your filters, or create a new booking.</p>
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
          of {{ filtered.length }} bookings</span
        >
        <div class="pager">
          <button
            mat-icon-button
            [disabled]="page === 0"
            (click)="page = page - 1"
            aria-label="Previous bookings page"
          >
            <app-icon name="chevron" class="rotate" /></button
          ><button
            mat-icon-button
            [disabled]="(page + 1) * 8 >= filtered.length"
            (click)="page = page + 1"
            aria-label="Next bookings page"
          >
            <app-icon name="chevron" />
          </button>
        </div>
      </div>
    </section>`,
})
export class Bookings {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  snack = inject(MatSnackBar);
  search = "";
  hallId = "";
  status = "";
  from = "";
  to = "";
  page = 0;
  statuses = STATUSES;
  value = valueOf;
  get filtered() {
    const q = this.search.trim().toLowerCase();
    return this.api
      .bookings()
      .filter(
        (b) =>
          (!this.hallId || b.hallId === this.hallId) &&
          (!this.status || b.status === this.status) &&
          inRange(b.date, this.from, this.to) &&
          `${b.id} ${b.eventType} ${this.api.customer(b.customerId).name}`
            .toLowerCase()
            .includes(q),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  get rows() {
    return this.filtered.slice(this.page * 8, (this.page + 1) * 8);
  }
  clear() {
    this.search = "";
    this.hallId = "";
    this.status = "";
    this.from = "";
    this.to = "";
    this.page = 0;
  }
  create() {
    this.dialogs.open(BookingForm, {
      data: {},
      width: "800px",
      maxWidth: "96vw",
    });
  }
  edit(b: Booking) {
    this.dialogs.open(BookingForm, {
      data: { booking: b },
      width: "800px",
      maxWidth: "96vw",
    });
  }
  view(b: Booking) {
    this.dialogs.open(BookingDetails, {
      data: b.id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
  cancel(b: Booking) {
    this.dialogs
      .open(ConfirmDialog, {
        data: {
          title: "Cancel this booking?",
          message: `${b.id} for ${this.api.customer(b.customerId).name} will be cancelled and its reserved time released. Existing receipts will remain in payment history.`,
          action: "Cancel booking",
        },
        width: "460px",
      })
      .afterClosed()
      .subscribe((ok) => {
        if (ok)
          this.api
            .cancelBooking(b.id)
            .subscribe({
              next: () =>
                this.snack.open(
                  "Booking cancelled. Hall availability updated.",
                  "Dismiss",
                  { duration: 4000 },
                ),
              error: (e) =>
                this.snack.open(e.message, "Dismiss", { duration: 5000 }),
            });
      });
  }
}

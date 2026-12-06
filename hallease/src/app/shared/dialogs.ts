import { Component, inject } from "@angular/core";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { Observable } from "rxjs";
import { UI } from "./ui";
import { HallEaseService } from "../core/data.service";
import {
  Booking,
  Customer,
  Hall,
  Payment,
  PaymentMethod,
  METHODS,
  dateAt,
  valueOf,
  paymentStatus,
} from "../core/models";
@Component({
  selector: "app-confirm",
  imports: [...UI],
  template: ` <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content
      ><p>{{ data.message }}</p></mat-dialog-content
    ><mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Keep current</button
      ><button mat-flat-button class="danger-button" [mat-dialog-close]="true">
        {{ data.action }}
      </button></mat-dialog-actions
    >`,
})
export class ConfirmDialog {
  data = inject(MAT_DIALOG_DATA);
}
@Component({
  selector: "app-booking-form",
  imports: [...UI],
  template: ` <div class="dialog-heading">
      <div>
        <span class="eyebrow">BOOKING MANAGEMENT</span>
        <h2>{{ original ? "Edit booking" : "Create a new booking" }}</h2>
        <p>Every great event starts with the right space.</p>
      </div>
      <button mat-icon-button mat-dialog-close aria-label="Close booking form">
        <app-icon name="close" />
      </button>
    </div>
    <form #form="ngForm" (ngSubmit)="submit(form.valid ?? false)">
      <mat-dialog-content>
        <div class="form-section-title">Customer details</div>
        <div class="form-grid">
          <mat-form-field class="full"
            ><mat-label>Existing customer or new customer</mat-label
            ><mat-select
              [(ngModel)]="customerId"
              name="customerId"
              (selectionChange)="selectCustomer()"
              ><mat-option value="">New customer</mat-option>
              @for (c of api.customers(); track c.id) {
                <mat-option [value]="c.id"
                  >{{ c.name }} · {{ c.phone }}</mat-option
                >
              }
            </mat-select></mat-form-field
          >
          <mat-form-field
            ><mat-label>Customer name</mat-label
            ><input
              matInput
              [(ngModel)]="customer.name"
              name="name"
              required
              maxlength="100"
            /><mat-error>Customer name is required</mat-error></mat-form-field
          >
          <mat-form-field
            ><mat-label>Phone number</mat-label
            ><span matTextPrefix>+91 &nbsp;</span
            ><input
              matInput
              [(ngModel)]="customer.phone"
              name="phone"
              required
              pattern="[6-9][0-9]{9}"
              maxlength="10"
              inputmode="tel"
            /><mat-error
              >Enter a valid 10-digit mobile number</mat-error
            ></mat-form-field
          >
        </div>
        <div class="form-section-title">Event details</div>
        <div class="form-grid">
          <mat-form-field
            ><mat-label>Event type</mat-label
            ><mat-select
              [(ngModel)]="booking.eventType"
              name="eventType"
              required
            >
              @for (t of eventTypes; track t) {
                <mat-option [value]="t">{{ t }}</mat-option>
              }
            </mat-select></mat-form-field
          >
          <mat-form-field
            ><mat-label>Hall</mat-label
            ><mat-select
              [(ngModel)]="booking.hallId"
              name="hallId"
              required
              (selectionChange)="rent = api.hall(booking.hallId).rent / 100"
            >
              @for (h of api.halls(); track h.id) {
                @if (h.active || h.id === original?.hallId) {
                  <mat-option [value]="h.id"
                    >{{ h.name }} · {{ h.capacity }} guests</mat-option
                  >
                }
              }
            </mat-select></mat-form-field
          >
          <mat-form-field
            ><mat-label>Event date</mat-label
            ><input
              matInput
              type="date"
              [(ngModel)]="booking.date"
              name="date"
              required
          /></mat-form-field>
          <mat-form-field
            ><mat-label>Guest count</mat-label
            ><input
              matInput
              type="number"
              [(ngModel)]="booking.guests"
              name="guests"
              required
              min="1"
              [max]="api.hall(booking.hallId).capacity"
              step="1"
            /><mat-error>Check the hall capacity</mat-error></mat-form-field
          >
          <mat-form-field
            ><mat-label>Start time</mat-label
            ><input
              matInput
              type="time"
              [(ngModel)]="booking.start"
              name="start"
              required
          /></mat-form-field>
          <mat-form-field
            ><mat-label>End time</mat-label
            ><input
              matInput
              type="time"
              [(ngModel)]="booking.end"
              name="end"
              required
          /></mat-form-field>
          <mat-form-field
            ><mat-label>Booking status</mat-label
            ><mat-select [(ngModel)]="booking.status" name="status"
              ><mat-option value="Held">Held</mat-option
              ><mat-option value="Confirmed">Confirmed</mat-option
              ><mat-option value="Completed">Completed</mat-option></mat-select
            ></mat-form-field
          >
          <mat-form-field
            ><mat-label>Hall rent (₹)</mat-label
            ><input
              matInput
              type="number"
              [(ngModel)]="rent"
              name="rent"
              required
              min="0"
              step="0.01"
          /></mat-form-field>
        </div>
        @if (conflict) {
          <div class="alert error" role="alert">
            <app-icon name="calendar" /><span
              >Availability conflict with {{ conflict.id }}:
              {{ conflict.start }}–{{ conflict.end }}. Choose another hall or
              time.</span
            >
          </div>
        }
        <p class="muted small">
          Venue hours: {{ api.business().opens }}–{{ api.business().closes }}.
          Events must end on the same day.
        </p>
        <div class="form-section-title">Services & payments</div>
        <div class="service-options">
          @for (s of services; track s.name) {
            <mat-checkbox
              [checked]="selected.includes(s.name)"
              (change)="toggle(s.name, $event.checked)"
              >{{ s.name }}
              <span class="muted">{{ s.amount | inr }}</span></mat-checkbox
            >
          }
        </div>
        <div class="form-grid">
          <mat-form-field
            ><mat-label>Discount (₹)</mat-label
            ><input
              matInput
              type="number"
              [(ngModel)]="discount"
              name="discount"
              required
              min="0"
              step="0.01"
          /></mat-form-field>
          @if (!original) {
            <mat-form-field
              ><mat-label>Advance payment · Cash (₹)</mat-label
              ><input
                matInput
                type="number"
                [(ngModel)]="advance"
                name="advance"
                required
                min="0"
                [max]="total / 100"
                step="0.01"
            /></mat-form-field>
          }
          <mat-form-field class="full"
            ><mat-label>Notes</mat-label
            ><textarea
              matInput
              [(ngModel)]="booking.notes"
              name="notes"
              rows="2"
              maxlength="1000"
            ></textarea>
          </mat-form-field>
        </div>
        <div class="price-summary">
          <div>
            <span>Hall rent</span><strong>{{ rent * 100 | inr }}</strong>
          </div>
          <div>
            <span>Additional services</span
            ><strong>{{ extrasTotal | inr }}</strong>
          </div>
          <div>
            <span>Discount</span><strong>− {{ discount * 100 | inr }}</strong>
          </div>
          <div class="total">
            <span>Total booking value</span><strong>{{ total | inr }}</strong>
          </div>
          <div>
            <span>{{ original ? "Payments received" : "Advance payment" }}</span
            ><strong>{{
              (original ? api.paid(original) : advance * 100) | inr
            }}</strong>
          </div>
          <div class="balance">
            <span>Remaining balance</span><strong>{{ remaining | inr }}</strong>
          </div>
        </div>
        @if (error) {
          <p class="alert error" role="alert">{{ error }}</p>
        }</mat-dialog-content
      ><mat-dialog-actions align="end"
        ><button mat-button mat-dialog-close type="button">Cancel</button
        ><button mat-flat-button type="submit" [disabled]="!!conflict">
          {{ original ? "Save changes" : "Create booking" }}
        </button></mat-dialog-actions
      >
    </form>`,
})
export class BookingForm {
  api = inject(HallEaseService);
  data = inject(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<BookingForm>);
  snack = inject(MatSnackBar);
  original: Booking | undefined = this.data.booking;
  booking: Booking = this.original
    ? structuredClone(this.original)
    : {
        id: "",
        customerId: "",
        hallId:
          this.data.hallId ?? this.api.halls().find((h) => h.active)?.id ?? "",
        date: this.data.date ?? dateAt(1),
        start: this.data.start ?? "09:00",
        end: this.data.end ?? "14:00",
        eventType: "Wedding",
        guests: 100,
        rent: 0,
        extras: [],
        discount: 0,
        notes: "",
        status: "Confirmed",
      };
  customerId = this.original?.customerId ?? "";
  customer: Customer = this.customerId
    ? { ...this.api.customer(this.customerId) }
    : { id: "", name: "", phone: "", email: "" };
  rent = this.original
    ? this.original.rent / 100
    : this.api.hall(this.booking.hallId).rent / 100;
  discount = (this.original?.discount ?? 0) / 100;
  advance = 0;
  services = [
    { name: "Decoration", amount: 1500000 },
    { name: "Catering", amount: 3000000 },
    { name: "Sound & lighting", amount: 1000000 },
  ];
  selected = this.original?.extras.map((e) => e.name) ?? [];
  error = "";
  eventTypes = [
    "Wedding",
    "Reception",
    "Engagement",
    "Corporate Event",
    "Birthday",
    "Other",
  ];
  get extras() {
    return this.selected
      .map(
        (name) =>
          this.original?.extras.find((s) => s.name === name) ??
          this.services.find((s) => s.name === name)!,
      )
      .filter(Boolean);
  }
  get extrasTotal() {
    return this.extras.reduce((s, e) => s + e.amount, 0);
  }
  get total() {
    return Math.round((this.rent - this.discount) * 100) + this.extrasTotal;
  }
  get remaining() {
    return (
      this.total -
      (this.original
        ? this.api.paid(this.original)
        : Math.round(this.advance * 100))
    );
  }
  get conflict() {
    return this.api.conflict(this.booking);
  }
  toggle(name: string, checked: boolean) {
    this.selected = checked
      ? [...this.selected, name]
      : this.selected.filter((s) => s !== name);
  }
  selectCustomer() {
    this.customer = this.customerId
      ? { ...this.api.customer(this.customerId) }
      : { id: "", name: "", phone: "", email: "" };
  }
  submit(valid: boolean) {
    if (!valid) {
      this.error =
        "Please complete the required fields and correct invalid values.";
      return;
    }
    this.api
      .saveBooking({
        booking: {
          ...this.booking,
          rent: Math.round(this.rent * 100),
          discount: Math.round(this.discount * 100),
          extras: this.extras,
        },
        customer: this.customer,
        advance: Math.round(this.advance * 100),
      })
      .subscribe({
        next: (b) => {
          this.snack.open("Booking saved successfully", "Dismiss", {
            duration: 3500,
          });
          this.ref.close(b);
        },
        error: (e) => (this.error = e.message),
      });
  }
}
@Component({
  selector: "app-payment-form",
  imports: [...UI],
  template: ` <h2 mat-dialog-title>Record a payment</h2>
    <form #f="ngForm" (ngSubmit)="submit(f.valid ?? false)">
      <mat-dialog-content
        ><p class="muted">
          Record a payment already received. No money is processed.
        </p>
        <div class="form-grid single">
          <mat-form-field
            ><mat-label>Booking</mat-label
            ><mat-select [(ngModel)]="bookingId" name="booking" required>
              @for (b of eligible; track b.id) {
                <mat-option [value]="b.id"
                  >{{ b.id }} ·
                  {{ api.customer(b.customerId).name }}</mat-option
                >
              }
            </mat-select></mat-form-field
          >
          @if (booking) {
            <div class="balance-banner">
              <span>Outstanding balance</span
              ><strong>{{ api.balance(booking) | inr }}</strong>
            </div>
          }
          <mat-form-field
            ><mat-label>Amount (₹)</mat-label
            ><input
              matInput
              type="number"
              [(ngModel)]="amount"
              name="amount"
              required
              min="0.01"
              [max]="booking ? api.balance(booking) / 100 : 0"
              step="0.01"
            /><mat-error
              >Enter an amount within the outstanding balance</mat-error
            ></mat-form-field
          >
          <mat-form-field
            ><mat-label>Payment method</mat-label
            ><mat-select [(ngModel)]="method" name="method" required>
              @for (m of methods; track m) {
                <mat-option [value]="m">{{ m }}</mat-option>
              }
            </mat-select></mat-form-field
          >
          <mat-form-field
            ><mat-label>Payment date</mat-label
            ><input
              matInput
              type="date"
              [(ngModel)]="date"
              name="date"
              required
              [max]="today"
          /></mat-form-field>
        </div>
        @if (!eligible.length) {
          <p class="empty">All bookings are settled. No payment is due.</p>
        }
        @if (error) {
          <p class="alert error" role="alert">{{ error }}</p>
        }</mat-dialog-content
      ><mat-dialog-actions align="end"
        ><button mat-button type="button" mat-dialog-close>Cancel</button
        ><button mat-flat-button type="submit" [disabled]="!eligible.length">
          Record payment
        </button></mat-dialog-actions
      >
    </form>`,
})
export class PaymentForm {
  api = inject(HallEaseService);
  data = inject(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<PaymentForm>);
  snack = inject(MatSnackBar);
  dialogs = inject(MatDialog);
  eligible = this.api
    .bookings()
    .filter((b) => b.status !== "Cancelled" && this.api.balance(b) > 0);
  bookingId: string = this.data.bookingId ?? "";
  amount: number | null = null;
  method: PaymentMethod = "UPI";
  methods = METHODS;
  today = dateAt(0);
  date = this.today;
  error = "";
  get booking() {
    return this.api.bookings().find((b) => b.id === this.bookingId);
  }
  submit(valid: boolean) {
    if (!valid) {
      this.error =
        "Select a booking and enter a valid payment within its balance.";
      return;
    }
    this.api
      .recordPayment({
        bookingId: this.bookingId,
        amount: Math.round((this.amount ?? 0) * 100),
        method: this.method,
        date: this.date,
      })
      .subscribe({
        next: (p) => {
          this.snack.open("Payment recorded successfully", "Dismiss", {
            duration: 3500,
          });
          this.ref.close(p);
          this.dialogs.open(ReceiptDialog, {
            data: p,
            width: "620px",
            maxWidth: "96vw",
          });
        },
        error: (e) => (this.error = e.message),
      });
  }
}
@Component({
  selector: "app-receipt",
  imports: [...UI],
  template: ` <div class="receipt">
      <div class="receipt-brand">
        <app-icon name="building" /><strong>HallEase</strong
        ><app-status value="Collected" />
      </div>
      <h2>Payment receipt</h2>
      <p class="muted">{{ data.id }} · {{ data.date | date: "dd MMM yyyy" }}</p>
      <hr />
      <h3>{{ api.business().name }}</h3>
      <p>
        {{ api.business().address }}<br />{{ api.business().phone }} ·
        {{ api.business().email }}
      </p>
      <hr />
      <div class="receipt-grid">
        <div>
          <span class="muted">Received from</span>
          <h3>{{ api.customer(booking.customerId).name }}</h3>
          <p>{{ api.customer(booking.customerId).phone }}</p>
        </div>
        <div>
          <span class="muted">Booking reference</span>
          <h3>{{ booking.id }}</h3>
          <p>
            {{ api.hall(booking.hallId).name }}<br />{{
              booking.date | date: "dd MMM yyyy"
            }}
          </p>
        </div>
      </div>
      <div class="price-summary">
        <div>
          <span>Payment method</span><strong>{{ data.method }}</strong>
        </div>
        <div class="total">
          <span>Amount received</span><strong>{{ data.amount | inr }}</strong>
        </div>
        <div>
          <span>Current booking balance</span
          ><strong>{{ api.balance(booking) | inr }}</strong>
        </div>
      </div>
      <p class="small muted">
        Demo receipt · For preview purposes only. Thank you for choosing
        {{ api.business().name }}.
      </p>
    </div>
    <mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Close</button
      ><button mat-flat-button (click)="print()">
        <app-icon name="print" /> Print receipt
      </button></mat-dialog-actions
    >`,
})
export class ReceiptDialog {
  api = inject(HallEaseService);
  data: Payment = inject(MAT_DIALOG_DATA);
  booking = this.api.bookings().find((b) => b.id === this.data.bookingId)!;
  print() {
    document.body.classList.add("printing-receipt");
    const cleanup = () => document.body.classList.remove("printing-receipt");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
    cleanup();
  }
}
@Component({
  selector: "app-entity-form",
  imports: [...UI],
  template: ` <h2 mat-dialog-title>
      {{ data.entity?.id ? "Edit" : "Add" }} {{ data.kind }}
    </h2>
    <form #f="ngForm" (ngSubmit)="save(f.valid ?? false)">
      <mat-dialog-content
        ><div class="form-grid single">
          <mat-form-field
            ><mat-label>{{ isHall ? "Hall name" : "Customer name" }}</mat-label
            ><input
              matInput
              [(ngModel)]="entity.name"
              name="name"
              required
              maxlength="100"
          /></mat-form-field>
          @if (isHall) {
            <mat-form-field
              ><mat-label>Capacity</mat-label
              ><input
                matInput
                type="number"
                [(ngModel)]="entity.capacity"
                name="capacity"
                required
                min="1"
                step="1" /></mat-form-field
            ><mat-form-field
              ><mat-label>Rent (₹)</mat-label
              ><input
                matInput
                type="number"
                [(ngModel)]="rent"
                name="rent"
                required
                min="0"
                step="0.01" /></mat-form-field
            ><mat-checkbox [(ngModel)]="entity.active" name="active"
              >Active — available for new bookings</mat-checkbox
            >
          } @else {
            <mat-form-field
              ><mat-label>Phone number</mat-label
              ><input
                matInput
                [(ngModel)]="entity.phone"
                name="phone"
                required
                pattern="[6-9][0-9]{9}"
                maxlength="10"
                inputmode="tel"
              /><mat-error
                >Enter a valid 10-digit mobile number</mat-error
              ></mat-form-field
            ><mat-form-field
              ><mat-label>Email (optional)</mat-label
              ><input
                matInput
                type="email"
                [(ngModel)]="entity.email"
                name="email"
                email
            /></mat-form-field>
          }
        </div>
        @if (error) {
          <p class="alert error" role="alert">{{ error }}</p>
        }</mat-dialog-content
      ><mat-dialog-actions align="end"
        ><button mat-button type="button" mat-dialog-close>Cancel</button
        ><button mat-flat-button type="submit">
          Save {{ data.kind }}
        </button></mat-dialog-actions
      >
    </form>`,
})
export class EntityForm {
  api = inject(HallEaseService);
  data = inject(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<EntityForm>);
  snack = inject(MatSnackBar);
  isHall = this.data.kind === "hall";
  entity = {
    id: "",
    name: "",
    phone: "",
    email: "",
    capacity: 100,
    rent: 0,
    active: true,
    ...this.data.entity,
  };
  rent = this.entity.rent / 100;
  error = "";
  save(valid: boolean) {
    if (!valid) {
      this.error = "Please complete all required fields with valid values.";
      return;
    }
    const operation: Observable<Customer | Hall> = this.isHall
      ? this.api.saveHall({
          ...this.entity,
          rent: Math.round(this.rent * 100),
        } as Hall)
      : this.api.saveCustomer(this.entity as Customer);
    operation.subscribe({
      next: () => {
        this.snack.open(
          `${this.isHall ? "Hall" : "Customer"} saved`,
          "Dismiss",
          { duration: 3000 },
        );
        this.ref.close(true);
      },
      error: (e) => (this.error = e.message),
    });
  }
}
@Component({
  selector: "app-booking-details",
  imports: [...UI],
  template: ` <div class="dialog-heading">
      <div>
        <span class="eyebrow">BOOKING DETAILS</span>
        <h2>{{ booking.id }}</h2>
        <app-status [value]="booking.status" />
      </div>
      <button
        mat-icon-button
        mat-dialog-close
        aria-label="Close booking details"
      >
        <app-icon name="close" />
      </button>
    </div>
    <mat-dialog-content>
      <h3>{{ api.customer(booking.customerId).name }}</h3>
      <p class="muted">
        {{ api.customer(booking.customerId).phone }} · {{ booking.eventType }}
      </p>
      <div class="detail-block">
        <app-icon name="building" />
        <div>
          <strong>{{ api.hall(booking.hallId).name }}</strong>
          <p>
            {{ booking.date | date: "EEEE, dd MMM yyyy" }} ·
            {{ booking.start }}–{{ booking.end }}<br />{{
              booking.guests
            }}
            guests
          </p>
        </div>
      </div>
      <div class="price-summary">
        <div>
          <span>Hall rent</span><strong>{{ booking.rent | inr }}</strong>
        </div>
        @for (e of booking.extras; track e.name) {
          <div>
            <span>{{ e.name }}</span
            ><strong>{{ e.amount | inr }}</strong>
          </div>
        }
        <div>
          <span>Discount</span><strong>− {{ booking.discount | inr }}</strong>
        </div>
        <div class="total">
          <span>Booking value</span><strong>{{ value(booking) | inr }}</strong>
        </div>
        <div>
          <span>Collected</span><strong>{{ api.paid(booking) | inr }}</strong>
        </div>
        <div class="balance">
          <span>Remaining balance</span
          ><strong>{{ api.balance(booking) | inr }}</strong>
        </div>
      </div>
      <p>
        Payment status:
        <app-status [value]="payStatus(booking, api.payments())" />
      </p>
      @if (booking.notes) {
        <h3>Notes</h3>
        <p class="muted">{{ booking.notes }}</p>
      }
      <h3>Payment history</h3>
      @for (p of history; track p.id) {
        <button class="history-row" (click)="receipt(p)">
          <span
            ><strong>{{ p.id }}</strong
            ><small
              >{{ p.date | date: "dd MMM yyyy" }} · {{ p.method }}</small
            ></span
          ><strong>{{ p.amount | inr }}</strong
          ><app-icon name="chevron" />
        </button>
      } @empty {
        <p class="empty">No payments recorded for this booking.</p>
      }</mat-dialog-content
    ><mat-dialog-actions align="end">
      @if (booking.status !== "Cancelled") {
        <button mat-button (click)="edit()">Edit booking</button>
        @if (api.balance(booking) > 0) {
          <button mat-flat-button (click)="pay()">Record payment</button>
        }
      }
      <button mat-button mat-dialog-close>Close</button></mat-dialog-actions
    >`,
})
export class BookingDetails {
  api = inject(HallEaseService);
  id: string = inject(MAT_DIALOG_DATA);
  dialogs = inject(MatDialog);
  ref = inject(MatDialogRef<BookingDetails>);
  value = valueOf;
  payStatus = paymentStatus;
  get booking() {
    return this.api.bookings().find((b) => b.id === this.id)!;
  }
  get history() {
    return this.api.payments().filter((p) => p.bookingId === this.id);
  }
  receipt(p: Payment) {
    this.dialogs.open(ReceiptDialog, {
      data: p,
      width: "620px",
      maxWidth: "96vw",
    });
  }
  edit() {
    this.ref.close();
    this.dialogs.open(BookingForm, {
      data: { booking: this.booking },
      width: "800px",
      maxWidth: "96vw",
    });
  }
  pay() {
    this.dialogs.open(PaymentForm, {
      data: { bookingId: this.id },
      width: "520px",
      maxWidth: "96vw",
    });
  }
}
@Component({
  selector: "app-customer-details",
  imports: [...UI],
  template: ` <h2 mat-dialog-title>{{ customer.name }}</h2>
    <mat-dialog-content
      ><p class="muted">
        {{ customer.phone }}<br />{{ customer.email || "No email provided" }}
      </p>
      <h3>Booking history</h3>
      @for (b of history; track b.id) {
        <button class="history-row" (click)="open(b)">
          <span
            ><strong>{{ b.id }} · {{ b.eventType }}</strong
            ><small
              >{{ api.hall(b.hallId).name }} ·
              {{ b.date | date: "dd MMM yyyy" }}</small
            ></span
          ><app-status [value]="b.status" />
        </button>
      } @empty {
        <p class="empty">This customer has no bookings yet.</p>
      }</mat-dialog-content
    ><mat-dialog-actions align="end"
      ><button mat-button (click)="edit()">Edit customer</button
      ><button mat-flat-button mat-dialog-close>
        Done
      </button></mat-dialog-actions
    >`,
})
export class CustomerDetails {
  api = inject(HallEaseService);
  id: string = inject(MAT_DIALOG_DATA);
  dialogs = inject(MatDialog);
  ref = inject(MatDialogRef<CustomerDetails>);
  get customer() {
    return this.api.customer(this.id);
  }
  get history() {
    return this.api
      .bookings()
      .filter((b) => b.customerId === this.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  open(b: Booking) {
    this.dialogs.open(BookingDetails, {
      data: b.id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
  edit() {
    this.ref.close();
    this.dialogs.open(EntityForm, {
      data: { kind: "customer", entity: this.customer },
      width: "480px",
      maxWidth: "96vw",
    });
  }
}

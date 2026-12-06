import { Component, inject } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialog } from "@angular/material/dialog";
import { HallEaseService } from "../core/data.service";
import { Booking, dateAt, localDate } from "../core/models";
import { UI } from "../shared/ui";
import { BookingDetails, BookingForm } from "../shared/dialogs";
@Component({
  selector: "app-day-availability",
  imports: [...UI],
  template: ` <div class="dialog-heading">
      <div>
        <span class="eyebrow">DAILY AVAILABILITY</span>
        <h2>{{ data.date | date: "EEEE, dd MMM yyyy" }}</h2>
        <p>Select an available interval to start a booking.</p>
      </div>
      <button
        mat-icon-button
        mat-dialog-close
        aria-label="Close day availability"
      >
        <app-icon name="close" />
      </button>
    </div>
    <mat-dialog-content>
      @for (h of halls; track h.id) {
        <section class="day-hall">
          <h3>
            <app-icon name="building" /> {{ h.name }}
            <span class="muted small">{{ h.capacity }} guests</span>
          </h3>
          @for (b of bookings(h.id); track b.id) {
            <button class="day-slot reserved" (click)="view(b)">
              <span>{{ b.start }}–{{ b.end }}</span
              ><strong
                >{{ api.customer(b.customerId).name }} ·
                {{ b.eventType }}</strong
              ><app-status [value]="b.status" />
            </button>
          }
          @for (s of api.freeSlots(h.id, data.date); track s.start) {
            <button
              class="day-slot available"
              (click)="book(h.id, s.start, s.end)"
            >
              <span>{{ s.start }}–{{ s.end }}</span
              ><strong>Available</strong
              ><span class="slot-book"><app-icon name="plus" /> Book slot</span>
            </button>
          } @empty {
            <p class="muted small">
              This hall has no available intervals today.
            </p>
          }
        </section>
      } @empty {
        <p class="empty">No active halls. Activate a hall in Settings.</p>
      }</mat-dialog-content
    ><mat-dialog-actions align="end"
      ><button mat-button mat-dialog-close>Close</button></mat-dialog-actions
    >`,
})
export class DayAvailability {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  data = inject(MAT_DIALOG_DATA);
  get halls() {
    return this.api
      .halls()
      .filter(
        (h) => h.active && (!this.data.hallId || h.id === this.data.hallId),
      );
  }
  bookings(id: string) {
    return this.api
      .bookings()
      .filter(
        (b) =>
          b.hallId === id &&
          b.date === this.data.date &&
          b.status !== "Cancelled",
      )
      .sort((a, b) => a.start.localeCompare(b.start));
  }
  view(b: Booking) {
    this.dialogs.open(BookingDetails, {
      data: b.id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
  book(hallId: string, start: string, end: string) {
    this.dialogs.open(BookingForm, {
      data: { hallId, date: this.data.date, start, end },
      width: "800px",
      maxWidth: "96vw",
    });
  }
}
@Component({
  selector: "app-availability",
  imports: [...UI],
  template: ` <section class="page-heading">
      <div>
        <span class="eyebrow">MAKE ROOM FOR WHAT’S NEXT</span>
        <h1>Availability</h1>
        <p>Find the perfect space and time for the next celebration.</p>
      </div>
      <button mat-flat-button (click)="newBooking()">
        <app-icon name="plus" /> New Booking
      </button>
    </section>
    <section class="panel calendar-panel">
      <div class="calendar-toolbar">
        <div class="calendar-navigation">
          <h2>{{ month | date: "MMMM yyyy" }}</h2>
          <button
            mat-icon-button
            (click)="move(-1)"
            aria-label="Previous month"
          >
            <app-icon name="chevron" class="rotate" /></button
          ><button mat-icon-button (click)="move(1)" aria-label="Next month">
            <app-icon name="chevron" /></button
          ><button mat-stroked-button (click)="today()">Today</button>
        </div>
        <div class="calendar-filters">
          <mat-form-field subscriptSizing="dynamic"
            ><mat-label>Hall</mat-label
            ><mat-select [(ngModel)]="hallId"
              ><mat-option value="">All active halls</mat-option>
              @for (h of api.halls(); track h.id) {
                @if (h.active) {
                  <mat-option [value]="h.id">{{ h.name }}</mat-option>
                }
              }
            </mat-select></mat-form-field
          >
          <div class="view-toggle">
            <button
              mat-icon-button
              (click)="list = false"
              [class.selected]="!list"
              aria-label="Calendar view"
              [attr.aria-pressed]="!list"
            >
              <app-icon name="calendar" /></button
            ><button
              mat-icon-button
              (click)="list = true"
              [class.selected]="list"
              aria-label="List view"
              [attr.aria-pressed]="list"
            >
              <app-icon name="list" />
            </button>
          </div>
        </div>
      </div>
      <div class="calendar-legend">
        <span><i class="green-dot"></i> Available</span
        ><span><i class="amber-dot"></i> Held</span
        ><span><i class="indigo-dot"></i> Confirmed / Completed</span
        ><span class="muted"
          >Click a day to see halls and exact time slots</span
        >
      </div>
      <div class="calendar-grid" [class.list-selected]="list">
        <div class="weekdays">
          @for (
            d of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
            track d
          ) {
            <span>{{ d }}</span>
          }
        </div>
        <div class="calendar-days">
          @for (d of days; track d.date) {
            <button
              class="calendar-day"
              [class.other-month]="!d.current"
              [class.is-today]="d.date === todayDate"
              (click)="openDay(d.date)"
              [attr.aria-label]="
                d.date +
                ', ' +
                dayBookings(d.date).length +
                ' bookings, view availability'
              "
            >
              <span class="day-number">{{ d.day }}</span>
              <div class="calendar-day-events">
                @for (b of dayBookings(d.date).slice(0, 2); track b.id) {
                  <span
                    class="calendar-event"
                    [class.held]="b.status === 'Held'"
                    >{{ b.start }} <span>{{ shortHall(b.hallId) }}</span></span
                  >
                }
                @if (dayBookings(d.date).length > 2) {
                  <span class="calendar-more"
                    >+{{ dayBookings(d.date).length - 2 }} more</span
                  >
                }
                @if (freeCount(d.date)) {
                  <span class="calendar-free"
                    >{{ freeCount(d.date) }} available intervals</span
                  >
                }
              </div>
            </button>
          }
        </div>
      </div>
      <div class="calendar-agenda" [class.list-selected]="list">
        @for (d of currentDays; track d.date) {
          <button class="agenda-day" (click)="openDay(d.date)">
            <span class="agenda-date" [class.is-today]="d.date === todayDate"
              ><strong>{{ d.day }}</strong
              ><small>{{ d.date | date: "EEE" }}</small></span
            ><span
              ><strong
                >{{ dayBookings(d.date).length }}
                {{
                  dayBookings(d.date).length === 1 ? "booking" : "bookings"
                }}</strong
              ><small
                >{{ freeCount(d.date) }} available intervals across selected
                halls</small
              ></span
            ><app-icon name="chevron" />
          </button>
        }
      </div>
    </section>
    <p class="muted small calendar-tip">
      <app-icon name="clock" /> Opening hours: {{ api.business().opens }}–{{
        api.business().closes
      }}. Held bookings reserve time until cancelled.
    </p>`,
})
export class Availability {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  hallId = "";
  list = false;
  todayDate = dateAt(0);
  get days() {
    const start = new Date(this.month);
    start.setDate(1 - ((start.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return {
        date: localDate(d),
        day: d.getDate(),
        current: d.getMonth() === this.month.getMonth(),
      };
    });
  }
  get currentDays() {
    return this.days.filter((d) => d.current);
  }
  move(n: number) {
    this.month = new Date(
      this.month.getFullYear(),
      this.month.getMonth() + n,
      1,
    );
  }
  today() {
    this.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  }
  dayBookings(date: string) {
    return this.api
      .bookings()
      .filter(
        (b) =>
          b.date === date &&
          b.status !== "Cancelled" &&
          (!this.hallId || b.hallId === this.hallId) &&
          this.api.hall(b.hallId).active,
      )
      .sort((a, b) => a.start.localeCompare(b.start));
  }
  freeCount(date: string) {
    return this.api
      .halls()
      .filter((h) => h.active && (!this.hallId || h.id === this.hallId))
      .reduce((s, h) => s + this.api.freeSlots(h.id, date).length, 0);
  }
  shortHall(id: string) {
    return this.api
      .hall(id)
      .name.replace("The ", "")
      .replace(" Ballroom", "")
      .replace(" Banquet", "")
      .replace(" Courtyard", "")
      .replace(" Hall", "");
  }
  openDay(date: string) {
    this.dialogs.open(DayAvailability, {
      data: { date, hallId: this.hallId },
      width: "760px",
      maxWidth: "96vw",
    });
  }
  newBooking() {
    this.dialogs.open(BookingForm, {
      data: { hallId: this.hallId || undefined },
      width: "800px",
      maxWidth: "96vw",
    });
  }
}

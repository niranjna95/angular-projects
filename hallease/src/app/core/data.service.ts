import { Injectable, computed, inject, signal } from "@angular/core";
import { Observable, defer, of } from "rxjs";
import {
  Booking,
  BookingInput,
  Business,
  Customer,
  DemoData,
  Hall,
  Payment,
  METHODS,
  STATUSES,
  balanceOf,
  dateAt,
  minutes,
  overlaps,
  valueOf,
} from "./models";
import { seedData } from "./seed";
const KEY = "hallease.demo.v1";
@Injectable({ providedIn: "root" })
export class DemoRepository {
  readonly warning = signal("");
  load(): DemoData {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw) as DemoData;
        if (
          d.version !== 1 ||
          !Array.isArray(d.bookings) ||
          !Array.isArray(d.payments) ||
          !Array.isArray(d.customers) ||
          !Array.isArray(d.halls) ||
          !d.business ||
          !["name", "address", "phone", "email", "opens", "closes"].every(
            (key) => typeof d.business[key as keyof Business] === "string",
          ) ||
          d.business.opens >= d.business.closes ||
          !d.bookings.every(
            (b) =>
              typeof b.id === "string" &&
              Number.isSafeInteger(b.rent) &&
              b.rent >= 0 &&
              Number.isSafeInteger(b.discount) &&
              b.discount >= 0 &&
              Array.isArray(b.extras) &&
              b.extras.every(
                (e) =>
                  typeof e.name === "string" &&
                  Number.isSafeInteger(e.amount) &&
                  e.amount >= 0,
              ) &&
              typeof b.date === "string" &&
              typeof b.start === "string" &&
              typeof b.end === "string" &&
              b.start < b.end &&
              typeof b.notes === "string" &&
              typeof b.eventType === "string" &&
              Number.isInteger(b.guests) &&
              b.guests > 0 &&
              STATUSES.includes(b.status) &&
              d.halls.some((h) => h.id === b.hallId) &&
              d.customers.some((c) => c.id === b.customerId),
          ) ||
          !d.payments.every(
            (p) =>
              typeof p.id === "string" &&
              typeof p.date === "string" &&
              Number.isSafeInteger(p.amount) &&
              p.amount > 0 &&
              METHODS.includes(p.method) &&
              p.status === "Collected" &&
              d.bookings.some((b) => b.id === p.bookingId),
          ) ||
          !d.halls.every(
            (h) =>
              typeof h.id === "string" &&
              typeof h.name === "string" &&
              Number.isSafeInteger(h.rent) &&
              h.rent >= 0 &&
              Number.isInteger(h.capacity) &&
              h.capacity > 0 &&
              typeof h.active === "boolean",
          ) ||
          !d.customers.every(
            (c) =>
              typeof c.id === "string" &&
              typeof c.name === "string" &&
              typeof c.phone === "string" &&
              typeof c.email === "string",
          )
        )
          throw Error();
        return d;
      }
    } catch {
      this.warning.set(
        "Stored demo data could not be read. A fresh demo has been loaded.",
      );
    }
    const data = seedData();
    this.save(data);
    return data;
  }
  save(data: DemoData): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      this.warning.set(
        "Browser storage is unavailable or full. Changes will only last for this session.",
      );
    }
  }
}
@Injectable({ providedIn: "root" })
export class HallEaseService {
  private repository = inject(DemoRepository);
  readonly state = signal<DemoData>(this.repository.load());
  readonly customers = computed(() => this.state().customers);
  readonly halls = computed(() => this.state().halls);
  readonly bookings = computed(() => this.state().bookings);
  readonly payments = computed(() => this.state().payments);
  readonly business = computed(() => this.state().business);
  readonly warning = this.repository.warning;
  private commit(data: DemoData): void {
    this.state.set(data);
    this.repository.save(data);
  }
  private result<T>(operation: () => T): Observable<T> {
    return defer(() => of(operation()));
  }
  getSnapshot(): Observable<DemoData> {
    return this.result(() => structuredClone(this.state()));
  }
  customer(id: string): Customer {
    return (
      this.customers().find((c) => c.id === id) ?? {
        id: "",
        name: "Unknown customer",
        phone: "",
        email: "",
      }
    );
  }
  hall(id: string): Hall {
    return (
      this.halls().find((h) => h.id === id) ?? {
        id: "",
        name: "Unknown hall",
        capacity: 0,
        rent: 0,
        active: false,
      }
    );
  }
  paid(b: Booking): number {
    return this.payments()
      .filter((p) => p.bookingId === b.id)
      .reduce((s, p) => s + p.amount, 0);
  }
  balance(b: Booking): number {
    return balanceOf(b, this.payments());
  }
  overdue(b: Booking): boolean {
    return (
      b.status !== "Cancelled" && b.date < dateAt(0) && this.balance(b) > 0
    );
  }
  conflict(b: Booking): Booking | undefined {
    return b.status === "Cancelled"
      ? undefined
      : this.bookings().find((other) => overlaps(b, other));
  }
  freeSlots(hallId: string, date: string): { start: string; end: string }[] {
    const occupied = this.bookings()
      .filter(
        (b) =>
          b.hallId === hallId && b.date === date && b.status !== "Cancelled",
      )
      .sort((a, b) => a.start.localeCompare(b.start));
    let cursor = minutes(this.business().opens);
    const close = minutes(this.business().closes);
    const slots: { start: string; end: string }[] = [];
    const time = (n: number) =>
      `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
    for (const b of occupied) {
      const start = minutes(b.start);
      if (start > cursor) slots.push({ start: time(cursor), end: time(start) });
      cursor = Math.max(cursor, minutes(b.end));
    }
    if (cursor < close) slots.push({ start: time(cursor), end: time(close) });
    return slots;
  }
  saveBooking(input: BookingInput): Observable<Booking> {
    return this.result(() => {
      const b = structuredClone(input.booking),
        c = { ...input.customer, name: input.customer.name.trim() };
      this.validateCustomer(c);
      const existing = this.bookings().find((x) => x.id === b.id);
      const hall = this.hall(b.hallId);
      if (
        !hall.id ||
        (!hall.active && (!existing || existing.hallId !== hall.id))
      )
        throw Error("Choose an active hall.");
      if (
        !b.eventType.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(b.date) ||
        !b.start ||
        !b.end ||
        b.end <= b.start
      )
        throw Error(
          "Select a valid date and an end time after the start time.",
        );
      if (b.start < this.business().opens || b.end > this.business().closes)
        throw Error(
          `Events must be within ${this.business().opens}–${this.business().closes}.`,
        );
      if (
        !Number.isInteger(b.guests) ||
        b.guests <= 0 ||
        b.guests > hall.capacity
      )
        throw Error(`Guest count must be between 1 and ${hall.capacity}.`);
      const amounts = [
        b.rent,
        b.discount,
        ...b.extras.map((e) => e.amount),
        input.advance,
      ];
      if (
        amounts.some((x) => !Number.isSafeInteger(x) || x < 0) ||
        valueOf(b) < 0
      )
        throw Error(
          "Enter valid amounts; discount cannot exceed the subtotal.",
        );
      if (this.conflict(b))
        throw Error(
          "Availability conflict: this hall is already reserved during the selected time.",
        );
      if (existing?.status === "Cancelled")
        throw Error("Cancelled bookings cannot be edited.");
      if (valueOf(b) < (existing ? this.paid(existing) : 0) + input.advance)
        throw Error("Booking value cannot be less than payments received.");
      const data = structuredClone(this.state());
      if (!c.id) c.id = this.id("C");
      const ci = data.customers.findIndex((x) => x.id === c.id);
      if (ci < 0) data.customers.push(c);
      else data.customers[ci] = c;
      b.customerId = c.id;
      if (!b.id) b.id = this.id("HE");
      const bi = data.bookings.findIndex((x) => x.id === b.id);
      if (bi < 0) data.bookings.push(b);
      else data.bookings[bi] = b;
      if (input.advance > 0)
        data.payments.push({
          id: this.id("RCP"),
          bookingId: b.id,
          date: dateAt(0),
          method: "Cash",
          amount: input.advance,
          status: "Collected",
        });
      this.commit(data);
      return b;
    });
  }
  cancelBooking(id: string): Observable<void> {
    return this.result(() => {
      const data = structuredClone(this.state());
      const b = data.bookings.find((x) => x.id === id);
      if (!b) throw Error("Booking not found.");
      b.status = "Cancelled";
      this.commit(data);
    });
  }
  recordPayment(payment: Omit<Payment, "id" | "status">): Observable<Payment> {
    return this.result(() => {
      const booking = this.bookings().find((b) => b.id === payment.bookingId);
      if (!booking || booking.status === "Cancelled")
        throw Error("Select an active booking.");
      if (
        !Number.isSafeInteger(payment.amount) ||
        payment.amount <= 0 ||
        payment.amount > this.balance(booking)
      )
        throw Error(
          "Payment must be positive and cannot exceed the outstanding balance.",
        );
      if (!payment.date || payment.date > dateAt(0))
        throw Error("Payment date cannot be in the future.");
      if (!["Cash", "UPI", "Bank Transfer", "Card"].includes(payment.method))
        throw Error("Select a supported payment method.");
      const receipt: Payment = {
        ...payment,
        id: this.id("RCP"),
        status: "Collected",
      };
      this.commit({ ...this.state(), payments: [...this.payments(), receipt] });
      return receipt;
    });
  }
  saveCustomer(customer: Customer): Observable<Customer> {
    return this.result(() => {
      const c = { ...customer, name: customer.name.trim() };
      this.validateCustomer(c);
      if (!c.id) c.id = this.id("C");
      const list = [...this.customers()];
      const i = list.findIndex((x) => x.id === c.id);
      if (i < 0) list.push(c);
      else list[i] = c;
      this.commit({ ...this.state(), customers: list });
      return c;
    });
  }
  private validateCustomer(c: Customer): void {
    if (
      !c.name ||
      !/^[6-9]\d{9}$/.test(c.phone) ||
      (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))
    )
      throw Error(
        "Enter a customer name, a valid 10-digit Indian mobile number, and a valid email if provided.",
      );
  }
  saveHall(hall: Hall): Observable<Hall> {
    return this.result(() => {
      if (
        !hall.name.trim() ||
        !Number.isInteger(hall.capacity) ||
        hall.capacity < 1 ||
        !Number.isSafeInteger(hall.rent) ||
        hall.rent < 0
      )
        throw Error("Enter a hall name, positive capacity, and valid rent.");
      const h = {
        ...hall,
        name: hall.name.trim(),
        id: hall.id || this.id("H"),
      };
      const list = [...this.halls()];
      const i = list.findIndex((x) => x.id === h.id);
      if (i < 0) list.push(h);
      else list[i] = h;
      this.commit({ ...this.state(), halls: list });
      return h;
    });
  }
  saveBusiness(business: Business): Observable<void> {
    return this.result(() => {
      if (
        !business.name.trim() ||
        !business.address.trim() ||
        !/^[6-9]\d{9}$/.test(business.phone) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(business.email) ||
        !business.opens ||
        !business.closes ||
        business.opens >= business.closes
      )
        throw Error("Check business details and opening hours.");
      const outside = this.bookings().some(
        (b) =>
          b.status !== "Cancelled" &&
          b.date >= dateAt(0) &&
          (b.start < business.opens || b.end > business.closes),
      );
      if (outside)
        throw Error(
          "These opening hours exclude an upcoming booking. Update that booking first.",
        );
      this.commit({ ...this.state(), business: { ...business } });
    });
  }
  reset(): Observable<void> {
    return this.result(() => {
      this.warning.set("");
      this.commit(seedData());
    });
  }
  private id(prefix: string): string {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  }
}

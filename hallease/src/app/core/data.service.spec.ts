import { TestBed } from "@angular/core/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { firstValueFrom } from "rxjs";
import { HallEaseService, DemoRepository } from "./data.service";
import { Booking, BookingInput, dateAt, valueOf } from "./models";
import { collectionPoints, csvCell, reporting } from "./analytics";

describe("HallEase booking and financial workflows", () => {
  let api: HallEaseService;
  const input = (): BookingInput => ({
    booking: {
      id: "",
      customerId: "",
      hallId: "H1",
      date: dateAt(70),
      start: "09:00",
      end: "14:00",
      guests: 100,
      rent: 10000000,
      extras: [{ name: "Decoration", amount: 1000000 }],
      discount: 500000,
      status: "Confirmed",
      notes: "",
      eventType: "Wedding",
    },
    customer: {
      id: "",
      name: "Nisha Verma",
      phone: "9876543210",
      email: "nisha@example.com",
    },
    advance: 2000000,
  });
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    api = TestBed.inject(HallEaseService);
  });
  it("creates a booking, customer and advance receipt atomically", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    expect(valueOf(b)).toBe(10500000);
    expect(api.balance(b)).toBe(8500000);
    expect(api.paid(b)).toBe(2000000);
    expect(api.customer(b.customerId).name).toBe("Nisha Verma");
    expect(api.payments().find((p) => p.bookingId === b.id)?.method).toBe(
      "Cash",
    );
  });
  it("rejects overlaps without writing a customer or receipt", async () => {
    await firstValueFrom(api.saveBooking(input()));
    const count = api.customers().length;
    const receipts = api.payments().length;
    const overlapping = input();
    overlapping.booking.start = "13:00";
    overlapping.booking.end = "16:00";
    await expect(firstValueFrom(api.saveBooking(overlapping))).rejects.toThrow(
      "Availability conflict",
    );
    expect(api.customers().length).toBe(count);
    expect(api.payments().length).toBe(receipts);
  });
  it("allows adjacent time slots and rejects holds that overlap", async () => {
    await firstValueFrom(api.saveBooking(input()));
    const adjacent = input();
    adjacent.booking.start = "14:00";
    adjacent.booking.end = "18:00";
    await expect(
      firstValueFrom(api.saveBooking(adjacent)),
    ).resolves.toBeTruthy();
    const held = input();
    held.booking.status = "Held";
    await expect(firstValueFrom(api.saveBooking(held))).rejects.toThrow(
      "Availability conflict",
    );
  });
  it("cancels a reservation, releases its interval and preserves receipts", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    const paid = api.paid(b);
    await firstValueFrom(api.cancelBooking(b.id));
    expect(api.freeSlots("H1", b.date)).toEqual([
      { start: "06:00", end: "23:00" },
    ]);
    expect(api.paid(b)).toBe(paid);
    await expect(
      firstValueFrom(api.saveBooking(input())),
    ).resolves.toBeTruthy();
  });
  it("returns accurate free intervals", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    expect(api.freeSlots("H1", b.date)).toEqual([
      { start: "06:00", end: "09:00" },
      { start: "14:00", end: "23:00" },
    ]);
  });
  it("prevents overpayment and settles a balance exactly", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    await expect(
      firstValueFrom(
        api.recordPayment({
          bookingId: b.id,
          amount: api.balance(b) + 1,
          date: dateAt(0),
          method: "UPI",
        }),
      ),
    ).rejects.toThrow("cannot exceed");
    await firstValueFrom(
      api.recordPayment({
        bookingId: b.id,
        amount: api.balance(b),
        date: dateAt(0),
        method: "Bank Transfer",
      }),
    );
    expect(api.balance(b)).toBe(0);
    expect(api.bookings().find((x) => x.id === b.id)?.status).toBe("Confirmed");
  });
  it("rejects future and nonpositive payments", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    await expect(
      firstValueFrom(
        api.recordPayment({
          bookingId: b.id,
          amount: 10,
          date: dateAt(1),
          method: "Card",
        }),
      ),
    ).rejects.toThrow("future");
    await expect(
      firstValueFrom(
        api.recordPayment({
          bookingId: b.id,
          amount: 0,
          date: dateAt(0),
          method: "Cash",
        }),
      ),
    ).rejects.toThrow("positive");
  });
  it("validates discount, capacity and opening hours", async () => {
    const a = input();
    a.booking.discount = 99999999;
    await expect(firstValueFrom(api.saveBooking(a))).rejects.toThrow(
      "discount",
    );
    const b = input();
    b.booking.guests = 601;
    await expect(firstValueFrom(api.saveBooking(b))).rejects.toThrow(
      "Guest count",
    );
    const c = input();
    c.booking.start = "03:00";
    await expect(firstValueFrom(api.saveBooking(c))).rejects.toThrow("within");
  });
  it("prevents reducing booking value below payments already received", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    const edit = input();
    edit.booking = { ...b, rent: 100, extras: [], discount: 0 };
    edit.customer = api.customer(b.customerId);
    edit.advance = 0;
    await expect(firstValueFrom(api.saveBooking(edit))).rejects.toThrow(
      "less than payments",
    );
  });
  it("tracks overdue separately from booking status", async () => {
    const i = input();
    i.booking.date = dateAt(-1);
    i.booking.hallId = "H4";
    const b = await firstValueFrom(api.saveBooking(i));
    expect(api.overdue(b)).toBe(true);
    await firstValueFrom(api.cancelBooking(b.id));
    expect(api.overdue(api.bookings().find((x) => x.id === b.id)!)).toBe(false);
  });
  it("persists changes and resets the complete dataset", async () => {
    const count = api.bookings().length;
    await firstValueFrom(api.saveBooking(input()));
    const repo = new DemoRepository();
    expect(repo.load().bookings.length).toBe(count + 1);
    await firstValueFrom(api.reset());
    expect(api.bookings().length).toBe(count);
    expect(repo.load().bookings.length).toBe(count);
  });
  it("recovers from invalid local storage", () => {
    localStorage.setItem("hallease.demo.v1", '{"broken":true}');
    const repo = new DemoRepository();
    expect(repo.load().version).toBe(1);
    expect(repo.warning()).toContain("fresh demo");
  });
  it("recovers from dangling persisted payment references", () => {
    const data = structuredClone(api.state());
    data.payments[0].bookingId = "missing-booking";
    localStorage.setItem("hallease.demo.v1", JSON.stringify(data));
    const repo = new DemoRepository();
    expect(repo.load().payments[0].bookingId).not.toBe("missing-booking");
    expect(repo.warning()).toContain("fresh demo");
  });
  it("keeps changes in memory and warns if browser storage is unavailable", async () => {
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage is full");
      });
    try {
      const b = await firstValueFrom(api.saveBooking(input()));
      expect(api.bookings().some((x) => x.id === b.id)).toBe(true);
      expect(api.warning()).toContain("only last for this session");
    } finally {
      write.mockRestore();
    }
  });
  it("rejects new bookings in inactive halls and preserves history", async () => {
    const h = api.hall("H1");
    await firstValueFrom(api.saveHall({ ...h, active: false }));
    await expect(firstValueFrom(api.saveBooking(input()))).rejects.toThrow(
      "active hall",
    );
    expect(
      api.bookings().filter((b) => b.hallId === "H1").length,
    ).toBeGreaterThan(0);
  });
  it("separates payment-date collections from event-date booking value", async () => {
    const before = reporting(api.state(), dateAt(0), dateAt(0));
    const b = await firstValueFrom(api.saveBooking(input()));
    const today = reporting(api.state(), dateAt(0), dateAt(0));
    expect(today.collection - before.collection).toBe(2000000);
    expect(today.bookingValue).toBe(before.bookingValue);
    const future = reporting(api.state(), b.date, b.date, "H1");
    expect(future.bookingValue).toBe(valueOf(b));
    expect(future.collection).toBe(0);
    const points = collectionPoints(today.payments, dateAt(0), dateAt(0));
    expect(points.reduce((s, p) => s + p.value, 0)).toBe(today.collection);
  });
  it("does not count cancelled bookings as receivables but retains their collections", async () => {
    const b = await firstValueFrom(api.saveBooking(input()));
    await firstValueFrom(api.cancelBooking(b.id));
    expect(reporting(api.state(), b.date, b.date, "H1").outstanding).toBe(0);
    expect(
      reporting(api.state(), dateAt(0), dateAt(0), "H1").payments.some(
        (p) => p.bookingId === b.id,
      ),
    ).toBe(true);
  });
  it("escapes CSV values and neutralizes formula-like customer names", () => {
    expect(csvCell('Priya, "Sharma"')).toBe('"Priya, ""Sharma"""');
    expect(csvCell("=SUM(A1)")).toBe('"\'=SUM(A1)"');
  });
});

import { By } from "@angular/platform-browser";
import { ChangeDetectorRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideRouter } from "@angular/router";
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from "@angular/material/form-field";
import { MatDialog } from "@angular/material/dialog";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "./app.routes";
import { HallEaseService } from "./core/data.service";
import { BookingForm, PaymentForm, ReceiptDialog } from "./shared/dialogs";
import { Dashboard } from "./features/dashboard";
import { Availability } from "./features/availability";
import { Reports } from "./features/reports";
import { Login } from "./features/login";
import { dateAt } from "./core/models";

describe("HallEase routed UI", () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
          useValue: { appearance: "outline", floatLabel: "always" },
        },
      ],
    });
  });
  it("opens the login preview by default without authentication or stored credentials", async () => {
    const harness = await RouterTestingHarness.create("/");
    expect(harness.routeNativeElement?.textContent).toContain(
      "Continue to Demo",
    );
    expect(harness.routeNativeElement?.textContent).toContain(
      "No credentials required",
    );
    const login = await harness.navigateByUrl("/login", Login);
    const inputs = harness.routeNativeElement!.querySelectorAll("input");
    inputs[0].value = "preview@example.com";
    inputs[0].dispatchEvent(new Event("input"));
    inputs[1].value = "not-a-real-password";
    inputs[1].dispatchEvent(new Event("input"));
    await harness.fixture.whenStable();
    const button = Array.from(
      harness.routeNativeElement!.querySelectorAll("button"),
    ).find((b) => b.textContent?.includes("Continue to Demo"))!;
    button.click();
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain("Dashboard");
    expect(localStorage.getItem("hallease.demo.v1")).not.toContain(
      "not-a-real-password",
    );
  });
  it("renders every management route with the shared navigation", async () => {
    const harness = await RouterTestingHarness.create();
    for (const route of [
      "dashboard",
      "bookings",
      "availability",
      "customers",
      "payments",
      "reports",
      "settings",
    ]) {
      await harness.navigateByUrl("/" + route);
      harness.detectChanges();
      const main = harness.routeNativeElement!.querySelector("main")!;
      expect(main.querySelector("h1")?.textContent?.toLowerCase()).toBe(route);
      expect(
        harness.routeNativeElement!.querySelectorAll("aside nav a").length,
      ).toBe(7);
    }
  });
  it("opens a labelled booking form and exposes an overlapping reservation", async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl("/dashboard");
    const dashboard = harness.fixture.debugElement.query(
      By.directive(Dashboard),
    ).componentInstance as Dashboard;
    dashboard.newBooking();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const ref = TestBed.inject(MatDialog).openDialogs[0];
    const form = ref.componentInstance as BookingForm;
    form.booking.date = dateAt(0);
    const existing = TestBed.inject(HallEaseService)
      .bookings()
      .find((b) => b.date === dateAt(0))!;
    form.booking.hallId = existing.hallId;
    form.booking.start = existing.start;
    form.booking.end = existing.end;
    ref.componentRef!.changeDetectorRef.markForCheck();
    await harness.fixture.whenStable();
    const dialog = document.querySelector("mat-dialog-container")!;
    expect(dialog.textContent).toContain("Availability conflict");
    const nameInput = dialog.querySelector('input[name="name"]')!;
    expect(
      dialog.querySelector(`label[for="${nameInput.id}"]`)?.textContent,
    ).toContain("Customer name");
    expect(dialog.textContent).toContain("Remaining balance");
    ref.close();
  });
  it("moves the calendar month, opens a day and prefills an available booking interval", async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl("/availability");
    const availability = harness.fixture.debugElement.query(
      By.directive(Availability),
    ).componentInstance as Availability;
    const original = availability.month.getMonth();
    availability.move(1);
    expect(availability.month.getMonth()).toBe((original + 1) % 12);
    availability.openDay(dateAt(60));
    await harness.fixture.whenStable();
    const dialogs = TestBed.inject(MatDialog);
    const day = dialogs.openDialogs[0].componentInstance;
    day.book("H2", "14:00", "17:00");
    await harness.fixture.whenStable();
    const form = dialogs.openDialogs[1].componentInstance as BookingForm;
    expect(form.booking).toMatchObject({
      hallId: "H2",
      date: dateAt(60),
      start: "14:00",
      end: "17:00",
    });
    dialogs.closeAll();
  });
  it("validates payment amounts and opens a printable receipt on success", async () => {
    const harness = await RouterTestingHarness.create("/payments");
    const api = TestBed.inject(HallEaseService);
    const b = api
      .bookings()
      .find((b) => b.status !== "Cancelled" && api.balance(b) > 0)!;
    const dialogs = TestBed.inject(MatDialog);
    const ref = dialogs.open(PaymentForm, { data: { bookingId: b.id } });
    const form = ref.componentInstance;
    form.amount = api.balance(b) / 100 + 1;
    form.submit(true);
    expect(form.error).toContain("cannot exceed");
    const oldBalance = api.balance(b);
    form.amount = 100;
    form.submit(true);
    await harness.fixture.whenStable();
    expect(api.balance(b)).toBe(oldBalance - 10000);
    const receipt = dialogs.openDialogs.find(
      (d) => d.componentInstance instanceof ReceiptDialog,
    )!.componentInstance as ReceiptDialog;
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    receipt.print();
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
    dialogs.closeAll();
  });
  it("keeps report hall filters consistent across metrics, charts and outstanding rows", async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl("/reports");
    const reportDebug = harness.fixture.debugElement.query(
      By.directive(Reports),
    );
    const reports = reportDebug.componentInstance as Reports;
    reports.hallId = "H2";
    reportDebug.injector.get(ChangeDetectorRef).markForCheck();
    await harness.fixture.whenStable();
    expect(reports.report.bookings.every((b) => b.hallId === "H2")).toBe(true);
    expect(reports.hallCounts).toHaveLength(1);
    expect(reports.hallCounts[0].count).toBe(reports.report.active.length);
    expect(reports.points.reduce((s, p) => s + p.value, 0)).toBe(
      reports.report.collection,
    );
    reports.from = "";
    expect(reports.valid).toBe(false);
    expect(reports.report.bookings).toHaveLength(0);
  });
});

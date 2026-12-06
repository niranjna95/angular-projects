# HallEase

A responsive venue-management frontend built with Angular 21.2, TypeScript 5.9, Angular Material/CDK 21.2, and SCSS. This is a local prototype; it has no backend or authentication.

## Run locally

Use Node.js 22.12 or later (Node 22 LTS recommended).

```sh
cd hallease
npm install
npm start
```

Open the URL printed by Angular (normally http://localhost:4200). If another application uses port 4200, run `npm start -- --port 4201` instead.

The initial screen is `/login`. Click **Continue to Demo** without entering credentials. Email/password fields are visual previews only: they do not authenticate, validate credentials, or save their contents. Management routes are intentionally accessible directly.

```sh
npm run build
npm test -- --watch=false
```

Production output: `dist/hallease/browser`. Static hosting would need an `index.html` fallback for routed URLs. No deployment is configured.

## Included

- Dashboard with date-filtered metrics, accessible chart summaries, upcoming events and payment follow-ups.
- Bookings with customer selection/creation, pricing, services, discounts, cash advances, validation, overlap checks, editing, cancellation confirmation and receipt history.
- Monthly availability calendar and mobile agenda, per-hall free intervals and prefilled booking forms.
- Customers with searching, contact editing and booking histories.
- Payments with filters, separate booking settlement states, overpayment prevention, four methods, receipts and browser printing.
- Reports with date/hall filters, payment-date collections, event-date booking value, occupancy, outstanding summaries and filtered CSV exports.
- Settings for business details, opening hours, halls, capacities, rates and active status, plus confirmed demo reset.
- Responsive sidebar, mobile navigation/search, functional notifications/profile menu, snackbars and empty states.

## Data and business conventions

The first launch seeds four halls and 32 bookings around the current date. Records and settings persist under `hallease.demo.v1` in localStorage. Reset from Settings to refresh sample dates and restore defaults. Storage failures are shown in the application; in-memory operation continues if browser persistence is unavailable.

Amounts are stored as integer paise and displayed in INR. Event dates and times are local to the venue; bookings must begin and end on the same day within opening hours (initially 06:00–23:00). Held and Confirmed bookings reserve time. Historical Completed reservations also remain visible in availability. Adjacent reservations are allowed.

Booking value = rent + additional services − discount. Receipts determine paid amounts and balances. Payment status is calculated independently of booking status. An outstanding balance becomes overdue after the event date. Cancelling releases the slot, retains receipts, and excludes the booking from receivables and occupancy. Refunds are outside this prototype.

Dashboard and report collections use receipt dates. Booking value and outstanding balances use event dates; outstanding balances reflect all receipts recorded to date. Occupancy divides reserved hours by active hall opening hours over the selected period. Availability’s dashboard card counts halls with no reservations today; the calendar exposes partial-day free intervals.

## Connecting an ASP.NET Core API later

`src/app/core/models.ts` defines domain types. Components access `HallEaseService`; its reads expose signals and its operation methods return typed Observables. `DemoRepository` owns localStorage and seed loading. Replace its local operations with `HttpClient` calls and update the service state from API responses. Perform overlap, pricing, and overpayment validation on the server as well. No endpoint contract, credentials, or database connection is assumed by this demo.

## Verification

The production build and Vitest suite cover financial calculations, atomic booking creation, conflicts and adjacent slots, cancellation, free intervals, overpayments, date/capacity validation, overdue status, local persistence/reset, reporting, and CSV escaping. Browser review coverage and any environment limitations are reported in the completion note.

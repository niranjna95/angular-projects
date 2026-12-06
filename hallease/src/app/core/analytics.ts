import {
  Booking,
  DemoData,
  Payment,
  balanceOf,
  inRange,
  minutes,
  valueOf,
} from "./models";
export function collectionPoints(
  payments: Payment[],
  from: string,
  to: string,
): { label: string; value: number }[] {
  if (!from || !to || from > to) return [];
  const cursor = new Date(`${from}T12:00:00`);
  cursor.setDate(1);
  const end = new Date(`${to}T12:00:00`);
  const points = [];
  while (cursor <= end) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    points.push({
      label: cursor.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
      }),
      value: payments
        .filter((p) => p.date.startsWith(key) && inRange(p.date, from, to))
        .reduce((s, p) => s + p.amount, 0),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return points;
}
export function reporting(
  data: DemoData,
  from: string,
  to: string,
  hallId = "",
) {
  if (!from || !to || from > to)
    return {
      bookings: [] as Booking[],
      payments: [] as Payment[],
      active: [] as Booking[],
      collection: 0,
      bookingValue: 0,
      outstanding: 0,
      occupancy: 0,
    };
  const bookings = data.bookings.filter(
    (b) => (!hallId || b.hallId === hallId) && inRange(b.date, from, to),
  );
  const allHallBookings = data.bookings.filter(
    (b) => !hallId || b.hallId === hallId,
  );
  const ids = new Set(allHallBookings.map((b) => b.id));
  const payments = data.payments.filter(
    (p) => ids.has(p.bookingId) && inRange(p.date, from, to),
  );
  const active = bookings.filter((b) => b.status !== "Cancelled");
  const days =
    from <= to
      ? Math.round(
          (Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) /
            86400000,
        ) + 1
      : 0;
  const hallCount = data.halls.filter(
    (h) => h.active && (!hallId || h.id === hallId),
  ).length;
  const capacityMinutes =
    days *
    hallCount *
    (minutes(data.business.closes) - minutes(data.business.opens));
  const reserved = active
    .filter((b) => data.halls.find((h) => h.id === b.hallId)?.active)
    .reduce((s, b) => s + minutes(b.end) - minutes(b.start), 0);
  return {
    bookings,
    payments,
    active,
    collection: payments.reduce((s, p) => s + p.amount, 0),
    bookingValue: active.reduce((s, b) => s + valueOf(b), 0),
    outstanding: active.reduce((s, b) => s + balanceOf(b, data.payments), 0),
    occupancy: capacityMinutes ? (reserved / capacityMinutes) * 100 : 0,
  };
}
export function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return (
    '"' +
    (/^[=+@\-\t\r]/.test(text) ? "'" + text : text).replaceAll('"', '""') +
    '"'
  );
}
export function downloadCsv(filename: string, rows: unknown[][]): void {
  const blob = new Blob(
    ["\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8;" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

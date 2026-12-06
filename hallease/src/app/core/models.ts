export type BookingStatus = "Held" | "Confirmed" | "Completed" | "Cancelled";
export type PaymentMethod = "Cash" | "UPI" | "Bank Transfer" | "Card";
export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
}
export interface Hall {
  id: string;
  name: string;
  capacity: number;
  rent: number;
  active: boolean;
}
export interface Extra {
  name: string;
  amount: number;
}
export interface Booking {
  id: string;
  customerId: string;
  eventType: string;
  hallId: string;
  date: string;
  start: string;
  end: string;
  guests: number;
  rent: number;
  extras: Extra[];
  discount: number;
  notes: string;
  status: BookingStatus;
}
export interface Payment {
  id: string;
  bookingId: string;
  date: string;
  method: PaymentMethod;
  amount: number;
  status: "Collected";
}
export interface Business {
  name: string;
  address: string;
  phone: string;
  email: string;
  opens: string;
  closes: string;
}
export interface DemoData {
  version: 1;
  customers: Customer[];
  halls: Hall[];
  bookings: Booking[];
  payments: Payment[];
  business: Business;
}
export interface BookingInput {
  booking: Booking;
  customer: Customer;
  advance: number;
}
export const METHODS: PaymentMethod[] = [
  "Cash",
  "UPI",
  "Bank Transfer",
  "Card",
];
export const STATUSES: BookingStatus[] = [
  "Held",
  "Confirmed",
  "Completed",
  "Cancelled",
];
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function dateAt(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return localDate(d);
}
export function monthStart(): string {
  const d = new Date();
  d.setDate(1);
  return localDate(d);
}
export function monthEnd(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1, 0);
  return localDate(d);
}
export function minutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
export function timeAt(n: number): string {
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
}
export function valueOf(b: Booking): number {
  return b.rent + b.extras.reduce((s, e) => s + e.amount, 0) - b.discount;
}
export function paidFor(b: Booking, payments: Payment[]): number {
  return payments
    .filter((p) => p.bookingId === b.id)
    .reduce((s, p) => s + p.amount, 0);
}
export function balanceOf(b: Booking, payments: Payment[]): number {
  return Math.max(0, valueOf(b) - paidFor(b, payments));
}
export function paymentStatus(b: Booking, payments: Payment[]): string {
  return balanceOf(b, payments) === 0
    ? "Paid"
    : paidFor(b, payments) > 0
      ? "Partially Paid"
      : "Unpaid";
}
export function overlaps(a: Booking, b: Booking): boolean {
  return (
    a.id !== b.id &&
    a.hallId === b.hallId &&
    a.date === b.date &&
    a.start < b.end &&
    a.end > b.start &&
    b.status !== "Cancelled"
  );
}
export function inRange(date: string, from: string, to: string): boolean {
  return (!from || date >= from) && (!to || date <= to);
}

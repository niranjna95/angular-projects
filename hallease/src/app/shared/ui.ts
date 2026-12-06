import { Component, Input, Pipe, PipeTransform } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatDialogModule } from "@angular/material/dialog";
import { MatMenuModule } from "@angular/material/menu";
import { MatTooltipModule } from "@angular/material/tooltip";
import { MatCheckboxModule } from "@angular/material/checkbox";
@Pipe({ name: "inr" })
export class InrPipe implements PipeTransform {
  transform(paise: number | null | undefined, compact = false): string {
    const n = (paise ?? 0) / 100;
    if (compact && Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: n % 1 ? 2 : 0,
    }).format(n);
  }
}
const paths: Record<string, string> = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  calendar: "M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h2 M14 14h2 M8 17h2",
  check: "m5 12 4 4L19 6",
  clock: "M12 8v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  wallet: "M3 6h17v15H3z M3 6V3h14v3 M16 11h5v5h-5z",
  chart: "M4 3v18h17 M8 16v-4 M13 16V8 M18 16V5",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z",
  search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  chevron: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  plus: "M12 5v14 M5 12h14",
  close: "m6 6 12 12 M6 18 18 6",
  edit: "m16 3 5 5-13 13H3v-5z M13 6l5 5",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  download: "M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5",
  print: "M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z",
  building:
    "M3 21h18 M5 21V8l7-5 7 5v13 M9 21v-6h6v6 M9 9h1 M14 9h1 M9 12h1 M14 12h1",
  arrow: "M7 17 17 7 M7 7h10v10",
  help: "M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  logout: "M9 4H3v16h6 M10 12h11 m-5-5 5 5-5 5",
  filter: "M3 5h18 M6 12h12 M9 19h6",
  mail: "M3 5h18v14H3z m0 0 9 8 9-8",
  phone: "M5 3h4l2 5-3 2a13 13 0 0 0 6 6l2-3 5 2v4c-9 4-20-7-16-16",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  refresh: "M20 7V3l-4 4 M20 7A9 9 0 1 0 21 15",
  shield: "m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z m-4 9 3 3 5-6",
};
@Component({
  selector: "app-icon",
  template:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="path" /></svg>',
  styles: [
    ":host{display:inline-flex;width:20px;height:20px;flex-shrink:0;align-items:center}svg{width:100%;height:100%}",
  ],
})
export class Icon {
  @Input() name = "grid";
  get path() {
    return paths[this.name] ?? paths["grid"];
  }
}
@Component({
  selector: "app-status",
  template:
    '<span class="status" [class.green]="green" [class.red]="red" [class.amber]="amber">{{ value }}</span>',
})
export class Status {
  @Input() value = "";
  get green() {
    return [
      "Paid",
      "Collected",
      "Confirmed",
      "Available",
      "Active",
      "Completed",
    ].includes(this.value);
  }
  get red() {
    return ["Cancelled", "Overdue", "Inactive"].includes(this.value);
  }
  get amber() {
    return ["Held", "Unpaid", "Partially Paid", "Pending"].includes(this.value);
  }
}
export const UI = [
  CommonModule,
  FormsModule,
  MatButtonModule,
  MatFormFieldModule,
  MatInputModule,
  MatSelectModule,
  MatDialogModule,
  MatMenuModule,
  MatTooltipModule,
  MatCheckboxModule,
  Icon,
  InrPipe,
  Status,
] as const;

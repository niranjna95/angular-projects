import { Component, Input, Output, EventEmitter } from "@angular/core";
import { UI } from "./ui";
@Component({
  selector: "app-date-range",
  imports: [...UI],
  template: `<div class="date-range">
    <app-icon name="calendar" /><label
      ><span class="sr-only">Start date</span
      ><input
        type="date"
        [ngModel]="from"
        (ngModelChange)="fromChange.emit($event)"
        [max]="to"
        aria-label="Start date" /></label
    ><span class="date-dash">–</span
    ><label
      ><span class="sr-only">End date</span
      ><input
        type="date"
        [ngModel]="to"
        (ngModelChange)="toChange.emit($event)"
        [min]="from"
        aria-label="End date"
    /></label>
  </div>`,
})
export class DateRange {
  @Input() from = "";
  @Input() to = "";
  @Output() fromChange = new EventEmitter<string>();
  @Output() toChange = new EventEmitter<string>();
}

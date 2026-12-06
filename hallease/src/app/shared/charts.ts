import { Component, Input } from "@angular/core";
import { UI } from "./ui";
export interface ChartPoint {
  label: string;
  value: number;
}
@Component({
  selector: "app-collection-chart",
  imports: [...UI],
  template: ` <div class="chart-wrap">
      <div class="chart-y">
        @for (v of ticks; track $index) {
          <span>{{ v | inr: true }}</span>
        }
      </div>
      <div class="chart-main">
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          role="img"
          [attr.aria-label]="description"
        >
          <defs>
            <linearGradient id="collection-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#625ce6" stop-opacity="0.15" />
              <stop offset="100%" stop-color="#625ce6" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          @for (y of [12, 62, 112, 162]; track y) {
            <line
              x1="12"
              [attr.y1]="y"
              x2="588"
              [attr.y2]="y"
              stroke="#e9ecf3"
              stroke-dasharray="4 5"
            />
          }
          <path [attr.d]="area" fill="url(#collection-fill)" />
          <path
            [attr.d]="line"
            fill="none"
            stroke="#625ce6"
            stroke-width="2.8"
            vector-effect="non-scaling-stroke"
          />
          @for (p of points; track $index) {
            <circle
              [attr.cx]="x($index)"
              [attr.cy]="y(p.value)"
              r="4"
              fill="white"
              stroke="#625ce6"
              stroke-width="2"
            >
              <title>{{ p.label }}: {{ p.value | inr }}</title>
            </circle>
          }
        </svg>
        <div class="chart-x">
          @for (p of points; track $index) {
            <span>{{ p.label }}</span>
          }
        </div>
      </div>
    </div>
    <details class="chart-data">
      <summary>View chart data</summary>
      <div>
        @for (p of points; track $index) {
          <span
            >{{ p.label }}: <strong>{{ p.value | inr }}</strong></span
          >
        }
      </div>
    </details>`,
})
export class CollectionChart {
  @Input() points: ChartPoint[] = [];
  get max() {
    return Math.max(...this.points.map((p) => p.value), 10000000) * 1.15;
  }
  get ticks() {
    return [this.max, (this.max * 2) / 3, this.max / 3, 0];
  }
  x(i: number) {
    return 12 + (i * 576) / Math.max(1, this.points.length - 1);
  }
  y(v: number) {
    return 162 - (v / this.max) * 150;
  }
  get line() {
    return this.points
      .map((p, i) => `${i ? "L" : "M"}${this.x(i)},${this.y(p.value)}`)
      .join(" ");
  }
  get area() {
    return this.points.length
      ? `${this.line} L${this.x(this.points.length - 1)},162 L12,162 Z`
      : "";
  }
  get description() {
    return (
      "Payment collections. " +
      this.points
        .map(
          (p) =>
            `${p.label}: ${new Intl.NumberFormat("en-IN").format(p.value / 100)} rupees`,
        )
        .join("; ")
    );
  }
}
@Component({
  selector: "app-status-chart",
  imports: [...UI],
  template: ` <div class="status-chart">
    <div
      class="donut"
      [style.background]="background"
      role="img"
      [attr.aria-label]="description"
    >
      <div>
        <strong>{{ total }}</strong
        ><span>Bookings</span>
      </div>
    </div>
    <div class="donut-legend">
      @for (p of points; track p.label; let i = $index) {
        <div>
          <span><i [style.background]="colors[i]"></i>{{ p.label }}</span
          ><strong
            >{{ p.value }}
            <small
              >{{
                total ? ((p.value / total) * 100 | number: "1.0-0") : 0
              }}%</small
            ></strong
          >
        </div>
      }
    </div>
  </div>`,
})
export class StatusChart {
  @Input() points: ChartPoint[] = [];
  colors = ["#625ce6", "#f3b558", "#48a68a", "#e88b8b"];
  get total() {
    return this.points.reduce((s, p) => s + p.value, 0);
  }
  get description() {
    return this.points.map((p) => `${p.label}: ${p.value}`).join(", ");
  }
  get background() {
    let start = 0;
    return this.total
      ? `conic-gradient(${this.points
          .map((p, i) => {
            const end = start + (p.value / this.total) * 100;
            const stop = `${this.colors[i]} ${start}% ${end}%`;
            start = end;
            return stop;
          })
          .join(",")})`
      : "#eaedf3";
  }
}

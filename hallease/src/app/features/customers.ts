import { Component, inject } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { HallEaseService } from "../core/data.service";
import { Customer } from "../core/models";
import { UI } from "../shared/ui";
import { EntityForm, CustomerDetails } from "../shared/dialogs";
@Component({
  selector: "app-customers",
  imports: [...UI],
  template: ` <section class="page-heading">
      <div>
        <span class="eyebrow">PEOPLE BEHIND THE CELEBRATIONS</span>
        <h1>Customers</h1>
        <p>Build lasting relationships, one memorable event at a time.</p>
      </div>
      <button mat-flat-button (click)="edit()">
        <app-icon name="plus" /> Add Customer
      </button>
    </section>
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>
            Your customers <span class="count-chip">{{ filtered.length }}</span>
          </h2>
          <p>Contact details and booking history, together.</p>
        </div>
        <div class="table-search">
          <app-icon name="search" /><input
            placeholder="Search name, phone or email…"
            aria-label="Search customers"
            [(ngModel)]="search"
            (ngModelChange)="page = 0"
          />
        </div>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone number</th>
              <th>Email address</th>
              <th>Bookings</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (c of rows; track c.id) {
              <tr>
                <td>
                  <button class="customer-cell text-button" (click)="view(c)">
                    <span class="initials">{{ initials(c.name) }}</span
                    ><strong>{{ c.name }}</strong>
                  </button>
                </td>
                <td>{{ c.phone }}</td>
                <td>{{ c.email || "—" }}</td>
                <td>
                  <span class="count-chip">{{ count(c.id) }}</span>
                </td>
                <td>
                  <button
                    mat-icon-button
                    (click)="view(c)"
                    [attr.aria-label]="'View ' + c.name"
                    matTooltip="Customer history"
                  >
                    <app-icon name="eye" /></button
                  ><button
                    mat-icon-button
                    (click)="edit(c)"
                    [attr.aria-label]="'Edit ' + c.name"
                    matTooltip="Edit customer"
                  >
                    <app-icon name="edit" />
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="empty">
                  <h3>No customers found</h3>
                  <p>Try another search or add a customer.</p>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <div class="table-footer">
        <span
          >{{ filtered.length ? page * 8 + 1 : 0 }}–{{
            page * 8 + rows.length
          }}
          of {{ filtered.length }} customers</span
        >
        <div class="pager">
          <button
            mat-icon-button
            [disabled]="page === 0"
            (click)="page = page - 1"
            aria-label="Previous customers page"
          >
            <app-icon name="chevron" class="rotate" /></button
          ><button
            mat-icon-button
            [disabled]="(page + 1) * 8 >= filtered.length"
            (click)="page = page + 1"
            aria-label="Next customers page"
          >
            <app-icon name="chevron" />
          </button>
        </div>
      </div>
    </section>`,
})
export class Customers {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  search = "";
  page = 0;
  get filtered() {
    const q = this.search.toLowerCase().trim();
    return this.api
      .customers()
      .filter((c) =>
        `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  get rows() {
    return this.filtered.slice(this.page * 8, (this.page + 1) * 8);
  }
  count(id: string) {
    return this.api.bookings().filter((b) => b.customerId === id).length;
  }
  initials(name: string) {
    return name
      .split(" ")
      .slice(0, 2)
      .map((n) => n[0])
      .join("");
  }
  edit(c?: Customer) {
    this.dialogs.open(EntityForm, {
      data: { kind: "customer", entity: c },
      width: "480px",
      maxWidth: "96vw",
    });
  }
  view(c: Customer) {
    this.dialogs.open(CustomerDetails, {
      data: c.id,
      width: "640px",
      maxWidth: "96vw",
    });
  }
}

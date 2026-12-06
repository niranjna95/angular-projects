import { Component, inject } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { HallEaseService } from "../core/data.service";
import { Hall } from "../core/models";
import { UI } from "../shared/ui";
import { ConfirmDialog, EntityForm } from "../shared/dialogs";
@Component({
  selector: "app-settings",
  imports: [...UI],
  template: ` <section class="page-heading">
      <div>
        <span class="eyebrow">MAKE HALLEASE YOUR OWN</span>
        <h1>Settings</h1>
        <p>Your business details, venue spaces, and demo preferences.</p>
      </div>
      <span class="local-badge"
        ><app-icon name="shield" /> Saved on this device</span
      >
    </section>
    <div class="settings-layout">
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Business profile</h2>
            <p>These details appear on payment receipts.</p>
          </div>
        </div>
        <form
          #f="ngForm"
          (ngSubmit)="save(f.valid ?? false)"
          class="settings-form"
        >
          <div class="logo-placeholder">
            <span class="brand-mark"><app-icon name="building" /></span>
            <div>
              <strong>Business logo</strong>
              <p class="muted small">HallEase logo placeholder for this demo</p>
            </div>
          </div>
          <div class="form-grid">
            <mat-form-field class="full"
              ><mat-label>Business name</mat-label
              ><input
                matInput
                [(ngModel)]="business.name"
                name="name"
                required
                maxlength="100" /></mat-form-field
            ><mat-form-field class="full"
              ><mat-label>Business address</mat-label
              ><textarea
                matInput
                [(ngModel)]="business.address"
                name="address"
                required
                rows="2"
                maxlength="300"
              ></textarea></mat-form-field
            ><mat-form-field
              ><mat-label>Contact number</mat-label
              ><input
                matInput
                [(ngModel)]="business.phone"
                name="phone"
                required
                pattern="[6-9][0-9]{9}"
                maxlength="10"
                inputmode="tel" /></mat-form-field
            ><mat-form-field
              ><mat-label>Email address</mat-label
              ><input
                matInput
                type="email"
                [(ngModel)]="business.email"
                name="email"
                required
                email /></mat-form-field
            ><mat-form-field
              ><mat-label>Opening time</mat-label
              ><input
                matInput
                type="time"
                [(ngModel)]="business.opens"
                name="opens"
                required /></mat-form-field
            ><mat-form-field
              ><mat-label>Closing time</mat-label
              ><input
                matInput
                type="time"
                [(ngModel)]="business.closes"
                name="closes"
                required
            /></mat-form-field>
          </div>
          @if (error) {
            <p class="alert error" role="alert">{{ error }}</p>
          }
          <div class="form-actions">
            <span class="muted small">Changes are stored in your browser.</span
            ><button mat-flat-button type="submit">Save changes</button>
          </div>
        </form>
      </section>
      <aside class="settings-aside">
        <section class="panel">
          <div class="panel-heading">
            <div>
              <h2>A workspace that fits</h2>
              <p>A few useful things to know</p>
            </div>
          </div>
          <div class="settings-info">
            <app-icon name="building" />
            <div>
              <strong>{{ api.halls().length }} halls configured</strong>
              <p>
                Active halls are available for new bookings. Inactive halls keep
                their history.
              </p>
            </div>
          </div>
          <div class="settings-info">
            <app-icon name="clock" />
            <div>
              <strong>Venue opening hours</strong>
              <p>
                Availability uses these hours. Hours cannot exclude existing
                upcoming bookings.
              </p>
            </div>
          </div>
          <div class="settings-info">
            <app-icon name="shield" />
            <div>
              <strong>Local demo data</strong>
              <p>Records stay in this browser. No data is sent to a backend.</p>
            </div>
          </div>
        </section>
        <section class="panel reset-panel">
          <h3>Start fresh</h3>
          <p class="muted">
            Reset bookings, customers, receipts, halls, and settings to the
            original demo data.
          </p>
          <button mat-stroked-button class="danger-text" (click)="reset()">
            <app-icon name="refresh" /> Reset Demo Data
          </button>
        </section>
      </aside>
    </div>
    <section class="panel halls-panel">
      <div class="panel-heading">
        <div>
          <h2>
            Your halls <span class="count-chip">{{ api.halls().length }}</span>
          </h2>
          <p>Manage spaces, capacities, and standard rental rates.</p>
        </div>
        <button mat-flat-button (click)="editHall()">
          <app-icon name="plus" /> Add Hall
        </button>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Hall name</th>
              <th>Capacity</th>
              <th>Standard rent</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (h of api.halls(); track h.id) {
              <tr>
                <td>
                  <div class="customer-cell">
                    <span class="hall-avatar"><app-icon name="building" /></span
                    ><strong>{{ h.name }}</strong>
                  </div>
                </td>
                <td>{{ h.capacity }} guests</td>
                <td>{{ h.rent | inr }}</td>
                <td>
                  <app-status [value]="h.active ? 'Active' : 'Inactive'" />
                </td>
                <td>
                  <button
                    mat-icon-button
                    (click)="editHall(h)"
                    [attr.aria-label]="'Edit ' + h.name"
                    matTooltip="Edit hall"
                  >
                    <app-icon name="edit" />
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="empty">
                  Add your first hall to start taking bookings.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>`,
})
export class Settings {
  api = inject(HallEaseService);
  dialogs = inject(MatDialog);
  snack = inject(MatSnackBar);
  business = { ...this.api.business() };
  error = "";
  save(valid: boolean) {
    if (!valid) {
      this.error =
        "Please complete the required business details with valid values.";
      return;
    }
    this.api.saveBusiness(this.business).subscribe({
      next: () => {
        this.error = "";
        this.snack.open("Business settings saved", "Dismiss", {
          duration: 3500,
        });
      },
      error: (e) => (this.error = e.message),
    });
  }
  editHall(h?: Hall) {
    this.dialogs.open(EntityForm, {
      data: { kind: "hall", entity: h },
      width: "500px",
      maxWidth: "96vw",
    });
  }
  reset() {
    this.dialogs
      .open(ConfirmDialog, {
        data: {
          title: "Reset all demo data?",
          message:
            "This removes all changes made in this browser, including bookings, receipts, customers and settings, and restores fresh sample data. This cannot be undone.",
          action: "Reset demo data",
        },
        width: "480px",
      })
      .afterClosed()
      .subscribe((ok) => {
        if (ok)
          this.api.reset().subscribe({
            next: () => {
              this.business = { ...this.api.business() };
              this.error = "";
              this.snack.open("Demo data reset successfully", "Dismiss", {
                duration: 3500,
              });
            },
            error: (e) =>
              this.snack.open(e.message, "Dismiss", { duration: 5000 }),
          });
      });
  }
}

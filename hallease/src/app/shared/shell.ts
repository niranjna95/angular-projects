import {
  Component,
  ElementRef,
  ViewChild,
  inject,
  signal,
} from "@angular/core";
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from "@angular/router";
import { CdkTrapFocus } from "@angular/cdk/a11y";
import { MatDialog } from "@angular/material/dialog";
import { UI } from "./ui";
import { HallEaseService } from "../core/data.service";
import { BookingDetails, CustomerDetails } from "./dialogs";
import { Booking, dateAt } from "../core/models";
@Component({
  selector: "app-shell",
  imports: [...UI, RouterLink, RouterLinkActive, RouterOutlet, CdkTrapFocus],
  template: ` <a
      class="skip-link"
      [href]="router.url.split('#')[0] + '#main-content'"
      >Skip to main content</a
    >
    <div
      class="app-layout"
      [class.collapsed]="collapsed()"
      [class.mobile-nav-open]="mobileNav()"
    >
      <button
        class="nav-backdrop"
        (click)="closeNav()"
        aria-label="Close navigation"
      ></button>
      <aside
        class="sidebar"
        aria-label="Main navigation"
        [cdkTrapFocus]="mobileNav()"
        [cdkTrapFocusAutoCapture]="mobileNav()"
        (keydown.escape)="closeNav()"
      >
        <button
          mat-icon-button
          class="mobile-close-nav"
          (click)="closeNav()"
          aria-label="Close navigation"
        >
          <app-icon name="close" />
        </button>
        <a routerLink="/dashboard" class="brand"
          ><span class="brand-mark"><app-icon name="building" /></span
          ><span class="brand-text"
            >HallEase<span>VENUE MANAGEMENT</span></span
          ></a
        >
        <div class="sidebar-label">WORKSPACE</div>
        <nav>
          @for (item of nav; track item.path) {
            <a
              [routerLink]="'/' + item.path"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              [matTooltip]="collapsed() ? item.label : ''"
              matTooltipPosition="right"
              (click)="closeNav()"
              ><app-icon [name]="item.icon" /><span>{{ item.label }}</span>
              @if (item.path === "bookings") {
                <small>{{ activeBookings }}</small>
              }
            </a>
          }
        </nav>
        <div class="sidebar-bottom">
          <div class="demo-note">
            <app-icon name="shield" />
            <div>
              <strong>Your workspace, simplified.</strong>
              <p>More memorable events.<br />Less paperwork.</p>
            </div>
          </div>
          <a routerLink="/settings" class="venue-account"
            ><span class="venue-avatar">HV</span
            ><span
              >{{ api.business().name }}<small>Demo workspace</small></span
            ></a
          ><button
            class="collapse-button"
            (click)="collapsed.set(!collapsed())"
            [attr.aria-label]="
              collapsed() ? 'Expand sidebar' : 'Collapse sidebar'
            "
          >
            <app-icon name="menu" /><span>Collapse sidebar</span>
          </button>
        </div>
      </aside>
      <div class="main-area" [attr.inert]="mobileNav() ? '' : null">
        <header class="topbar" [class.search-open]="mobileSearch()">
          <div class="topbar-start">
            <button
              mat-icon-button
              class="mobile-menu"
              #menuButton
              (click)="mobileNav.set(true)"
              aria-label="Open navigation"
            >
              <app-icon name="menu" /></button
            ><span class="breadcrumb"
              >Workspace <app-icon name="chevron" />
              <strong>{{ title }}</strong></span
            >
          </div>
          <div class="topbar-actions">
            <button
              mat-icon-button
              class="mobile-search-toggle"
              (click)="mobileSearch.set(!mobileSearch())"
              aria-label="Toggle search"
              [attr.aria-expanded]="mobileSearch()"
            >
              <app-icon name="search" />
            </button>
            <div class="global-search">
              <app-icon name="search" /><input
                aria-label="Search bookings and customers"
                placeholder="Search anything…"
                [(ngModel)]="search"
                (keydown.escape)="search = ''"
              />
              @if (search.trim()) {
                <div
                  class="search-results"
                  role="region"
                  aria-label="Search results"
                >
                  @for (b of searchBookings; track b.id) {
                    <button (click)="openBooking(b)">
                      <app-icon name="calendar" /><span
                        >{{ api.customer(b.customerId).name
                        }}<small>{{ b.id }} · {{ b.date }}</small></span
                      >
                    </button>
                  }
                  @for (c of searchCustomers; track c.id) {
                    <button (click)="openCustomer(c.id)">
                      <app-icon name="users" /><span
                        >{{ c.name }}<small>{{ c.phone }}</small></span
                      >
                    </button>
                  }
                  @if (!searchBookings.length && !searchCustomers.length) {
                    <p class="empty">No matching records</p>
                  }
                </div>
              }
            </div>
            <button
              mat-icon-button
              [matMenuTriggerFor]="notifications"
              aria-label="View notifications"
              class="notification-button"
            >
              <app-icon name="bell" />
              @if (due.length) {
                <i></i>
              }</button
            ><mat-menu #notifications="matMenu"
              ><div class="menu-heading">Workspace notifications</div>
              @for (b of due.slice(0, 3); track b.id) {
                <button mat-menu-item (click)="openBooking(b)">
                  {{ api.customer(b.customerId).name }} ·
                  {{ api.balance(b) | inr }} due
                </button>
              }
              @for (b of upcoming.slice(0, 2); track b.id) {
                <button mat-menu-item (click)="openBooking(b)">
                  {{ b.eventType }} · {{ b.date | date: "dd MMM" }}
                </button>
              }
              @if (!due.length && !upcoming.length) {
                <div class="menu-heading">You're all caught up.</div>
              }</mat-menu
            ><span class="topbar-divider"></span
            ><button
              class="profile-button"
              [matMenuTriggerFor]="profile"
              aria-label="Open profile menu"
            >
              <span class="avatar">AK</span
              ><span class="profile-text"
                ><strong>Admin</strong><small>Venue Manager</small></span
              ><app-icon name="down" /></button
            ><mat-menu #profile="matMenu"
              ><button mat-menu-item routerLink="/settings">
                Business settings</button
              ><button mat-menu-item routerLink="/login">
                Return to login preview
              </button></mat-menu
            >
          </div>
        </header>
        <main id="main-content" tabindex="-1">
          @if (api.warning()) {
            <div class="alert error" role="alert">
              {{ api.warning()
              }}<button mat-button (click)="api.warning.set('')">
                Dismiss
              </button>
            </div>
          }
          <router-outlet />
        </main>
        <footer class="app-footer">
          <span>© {{ year }} HallEase. Every event, effortlessly managed.</span
          ><span><i></i> Local demo workspace</span>
        </footer>
      </div>
    </div>`,
})
export class Shell {
  @ViewChild("menuButton", { read: ElementRef })
  menuButton?: ElementRef<HTMLButtonElement>;
  closeNav() {
    const wasOpen = this.mobileNav();
    this.mobileNav.set(false);
    if (wasOpen) this.menuButton?.nativeElement.focus();
  }
  api = inject(HallEaseService);
  router = inject(Router);
  dialogs = inject(MatDialog);
  collapsed = signal(false);
  mobileNav = signal(false);
  mobileSearch = signal(false);
  search = "";
  year = new Date().getFullYear();
  nav = [
    { path: "dashboard", label: "Dashboard", icon: "grid" },
    { path: "bookings", label: "Bookings", icon: "calendar" },
    { path: "availability", label: "Availability", icon: "clock" },
    { path: "customers", label: "Customers", icon: "users" },
    { path: "payments", label: "Payments", icon: "wallet" },
    { path: "reports", label: "Reports", icon: "chart" },
    { path: "settings", label: "Settings", icon: "settings" },
  ];
  get title() {
    return (
      this.nav.find((n) => this.router.url.startsWith("/" + n.path))?.label ??
      "Dashboard"
    );
  }
  get activeBookings() {
    return this.api
      .bookings()
      .filter((b) => b.status === "Held" || b.status === "Confirmed").length;
  }
  get searchBookings() {
    const q = this.search.toLowerCase().trim();
    return this.api
      .bookings()
      .filter((b) =>
        `${b.id} ${this.api.customer(b.customerId).name}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 4);
  }
  get searchCustomers() {
    const q = this.search.toLowerCase().trim();
    return this.api
      .customers()
      .filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(q))
      .slice(0, 3);
  }
  get due() {
    return this.api
      .bookings()
      .filter((b) => b.status !== "Cancelled" && this.api.balance(b) > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  get upcoming() {
    return this.api
      .bookings()
      .filter((b) => b.status !== "Cancelled" && b.date >= dateAt(0))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  openBooking(b: Booking) {
    this.search = "";
    this.dialogs.open(BookingDetails, {
      data: b.id,
      width: "660px",
      maxWidth: "96vw",
    });
  }
  openCustomer(id: string) {
    this.search = "";
    this.dialogs.open(CustomerDetails, {
      data: id,
      width: "620px",
      maxWidth: "96vw",
    });
  }
}

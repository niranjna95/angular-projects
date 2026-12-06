import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { UI } from "../shared/ui";
@Component({
  selector: "app-login",
  imports: [...UI, RouterLink],
  template: ` <div class="login-page">
    <header>
      <a class="brand" routerLink="/login"
        ><span class="brand-mark"><app-icon name="building" /></span
        ><span class="brand-text">HallEase</span></a
      ><span class="login-tag">VENUE MANAGEMENT, SIMPLIFIED</span>
    </header>
    <main class="login-main">
      <section class="login-intro">
        <span class="eyebrow">A LITTLE MORE EASE. A LOT MORE POSSIBILITY.</span>
        <h1>Great events.<br /><span>Beautifully managed.</span></h1>
        <p>
          From the first enquiry to the final celebration.<br />Bring your
          bookings, venues, and payments together.
        </p>
        <div class="login-highlights">
          <div>
            <app-icon name="calendar" /><span
              >A clear view of every booking</span
            >
          </div>
          <div>
            <app-icon name="wallet" /><span>Stay on top of every payment</span>
          </div>
          <div>
            <app-icon name="building" /><span
              >All your venues, one workspace</span
            >
          </div>
        </div>
        <div class="login-venue">
          <div class="venue-line"></div>
          <app-icon name="building" />
          <div>
            <strong>Built for the moments that matter.</strong>
            <p>Marriage halls · Banquet halls · Event venues</p>
          </div>
        </div>
      </section>
      <section class="login-card">
        <span class="login-card-icon"><app-icon name="building" /></span>
        <h2>Welcome to HallEase</h2>
        <p class="muted">Your next great event starts here.</p>
        <div class="demo-banner">
          <app-icon name="shield" />
          <div>
            <strong>Explore the demo workspace</strong>
            <p>This is a login preview. No credentials required.</p>
          </div>
        </div>
        <mat-form-field appearance="outline"
          ><mat-label>Email address</mat-label
          ><input
            matInput
            type="email"
            autocomplete="off"
            placeholder="you@yourvenue.com"
            [(ngModel)]="email" /><app-icon
            matPrefix
            name="mail" /></mat-form-field
        ><mat-form-field appearance="outline"
          ><mat-label>Password</mat-label
          ><input
            matInput
            [type]="showPassword ? 'text' : 'password'"
            autocomplete="off"
            placeholder="Enter your password"
            [(ngModel)]="password" /><button
            mat-icon-button
            matSuffix
            (click)="showPassword = !showPassword"
            [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
            [attr.aria-pressed]="showPassword"
          >
            <app-icon name="eye" /></button></mat-form-field
        ><button
          mat-flat-button
          class="continue-button"
          routerLink="/dashboard"
          (click)="email = ''; password = ''"
        >
          Continue to Demo
        </button>
        <p class="login-disclaimer">
          Preview only. Authentication is not connected.<br />Any text entered
          here is never saved.
        </p>
      </section>
    </main>
    <footer>
      © {{ year }} HallEase <span>Less admin. More celebrations.</span>
    </footer>
  </div>`,
})
export class Login {
  showPassword = false;
  email = "";
  password = "";
  year = new Date().getFullYear();
}

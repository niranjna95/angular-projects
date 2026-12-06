import { Routes } from "@angular/router";
export const routes: Routes = [
  { path: "", pathMatch: "full", redirectTo: "login" },
  {
    path: "login",
    title: "Welcome · HallEase",
    loadComponent: () => import("./features/login").then((m) => m.Login),
  },
  {
    path: "",
    loadComponent: () => import("./shared/shell").then((m) => m.Shell),
    children: [
      {
        path: "dashboard",
        title: "Dashboard · HallEase",
        loadComponent: () =>
          import("./features/dashboard").then((m) => m.Dashboard),
      },
      {
        path: "bookings",
        title: "Bookings · HallEase",
        loadComponent: () =>
          import("./features/bookings").then((m) => m.Bookings),
      },
      {
        path: "availability",
        title: "Availability · HallEase",
        loadComponent: () =>
          import("./features/availability").then((m) => m.Availability),
      },
      {
        path: "customers",
        title: "Customers · HallEase",
        loadComponent: () =>
          import("./features/customers").then((m) => m.Customers),
      },
      {
        path: "payments",
        title: "Payments · HallEase",
        loadComponent: () =>
          import("./features/payments").then((m) => m.Payments),
      },
      {
        path: "reports",
        title: "Reports · HallEase",
        loadComponent: () =>
          import("./features/reports").then((m) => m.Reports),
      },
      {
        path: "settings",
        title: "Settings · HallEase",
        loadComponent: () =>
          import("./features/settings").then((m) => m.Settings),
      },
    ],
  },
  { path: "**", redirectTo: "dashboard" },
];

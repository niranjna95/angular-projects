import {
  Booking,
  DemoData,
  Payment,
  dateAt,
  localDate,
  valueOf,
} from "./models";
export function seedData(): DemoData {
  const names = [
    "Priya Sharma",
    "Arjun Patel",
    "Sneha Reddy",
    "Rahul Mehta",
    "Ananya Iyer",
    "Vikram Singh",
    "Kavya Nair",
    "Rohan Deshmukh",
    "Meera Joshi",
    "Aditya Rao",
    "Pooja Shah",
    "Sanjay Kumar",
  ];
  const customers = names.map((name, i) => ({
    id: `C${i + 1}`,
    name,
    phone: `98${String(76543210 + i * 12345)}`,
    email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
  }));
  const halls = [
    {
      id: "H1",
      name: "The Grand Ballroom",
      capacity: 600,
      rent: 15000000,
      active: true,
    },
    {
      id: "H2",
      name: "Lotus Banquet",
      capacity: 300,
      rent: 8500000,
      active: true,
    },
    {
      id: "H3",
      name: "Royal Courtyard",
      capacity: 450,
      rent: 12000000,
      active: true,
    },
    {
      id: "H4",
      name: "Jasmine Hall",
      capacity: 150,
      rent: 4500000,
      active: true,
    },
  ];
  const bookings: Booking[] = [];
  const payments: Payment[] = [];
  const offsets = [
    -155, -143, -132, -121, -114, -104, -94, -85, -77, -67, -56, -47, -39, -32,
    -24, -17, -10, -5, -2, 0, 1, 2, 3, 5, 7, 9, 12, 16, 22, 28, 35, 43,
  ];
  offsets.forEach((offset, i) => {
    const hall = halls[i % halls.length];
    const b: Booking = {
      id: `HE-${String(1001 + i)}`,
      customerId: customers[i % customers.length].id,
      eventType: [
        "Wedding",
        "Reception",
        "Engagement",
        "Corporate Event",
        "Birthday",
      ][i % 5],
      hallId: hall.id,
      date: dateAt(offset),
      start: i % 2 ? "17:00" : "09:00",
      end: i % 2 ? "22:00" : "14:00",
      guests: Math.min(hall.capacity, [350, 200, 280, 100][i % 4]),
      rent: hall.rent,
      extras: [{ name: "Decoration", amount: 1500000 }],
      discount: i % 3 === 0 ? 500000 : 0,
      notes:
        i % 2
          ? "Vegetarian catering. Please arrange a welcome desk."
          : "Stage and microphone setup required.",
      status:
        i === 15
          ? "Cancelled"
          : offset < 0
            ? "Completed"
            : i % 4 === 0
              ? "Held"
              : "Confirmed",
    };
    bookings.push(b);
    const ratio = offset < -10 ? 1 : i % 3 === 0 ? 0 : i % 3 === 1 ? 0.5 : 0.3;
    if (ratio)
      payments.push({
        id: `RCP-${String(2001 + i)}`,
        bookingId: b.id,
        date: offset < 0 ? dateAt(offset - 3) : dateAt(-1 - (i % 8)),
        amount: Math.round(valueOf(b) * ratio),
        method: ["UPI", "Bank Transfer", "Cash", "Card"][
          i % 4
        ] as Payment["method"],
        status: "Collected",
      });
  });
  return {
    version: 1,
    customers,
    halls,
    bookings,
    payments,
    business: {
      name: "HallEase Venues",
      address: "24, Residency Road, Bengaluru, Karnataka 560025",
      phone: "9845012345",
      email: "hello@hallease.example",
      opens: "06:00",
      closes: "23:00",
    },
  };
}

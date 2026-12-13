import { Component } from '@angular/core';
import { NewTicket } from './new-ticket/new-ticket';
import { TicketModel } from './ticket.model';
import { Ticket } from './ticket/ticket';

@Component({
  selector: 'app-tickets',
  imports: [NewTicket, Ticket],
  templateUrl: './tickets.html',
  styleUrl: './tickets.css',
})
export class Tickets {
  tickets: TicketModel[] = [];
  onAdd(ticketData: { title: string; request: string }) {
    const ticket: TicketModel = {
      title: ticketData.title,
      request: ticketData.request,
      id: Math.random().toString(),
      status: 'open',
    };
    this.tickets.push(ticket);
  }
  onClose(id: string) {
    this.tickets = this.tickets.map((ticket) => {
      if (ticket.id === id) {
        return { ...ticket, status: 'closed' };
      }
      return ticket;
    });
  }
}

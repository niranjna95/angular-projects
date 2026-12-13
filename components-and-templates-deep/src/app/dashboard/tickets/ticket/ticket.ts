import { Component, input, output, signal } from '@angular/core';
import { TicketModel } from '../ticket.model';

@Component({
  selector: 'app-ticket',
  imports: [],
  templateUrl: './ticket.html',
  styleUrl: './ticket.css',
})
export class Ticket {
  data = input.required<TicketModel>();
  close = output();
  isDetailsVisible = signal(false);

  onToggleDetails() {
    //this.isDetailsVisible.set(!this.isDetailsVisible())
    this.isDetailsVisible.update((updateVisiable) => !updateVisiable);
  }
  onMarkCompletd() {
    this.close.emit();
  }
}

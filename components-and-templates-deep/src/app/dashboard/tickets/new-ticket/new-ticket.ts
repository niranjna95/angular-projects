import { Component, ElementRef, output, viewChild } from '@angular/core';
import { Control } from '../../../shared/control/control';
import { Button } from '../../../shared/button/button';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-new-ticket',
  imports: [Control, Button, FormsModule],
  templateUrl: './new-ticket.html',
  styleUrl: './new-ticket.css',
})
export class NewTicket {
  private form = viewChild.required<ElementRef<HTMLFormElement>>('form');

  add = output<{ title: string; request: string }>();

  onSubmit(title: string, request: string) {
    this.add.emit({
      title: title,
      request: request,
    });
    this.form().nativeElement.reset();
  }
}

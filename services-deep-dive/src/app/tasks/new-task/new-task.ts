import { Component, ElementRef, viewChild } from '@angular/core';
import { TaskServices } from '../tasks.services';

@Component({
  selector: 'app-new-task',
  imports: [],
  templateUrl: './new-task.html',
  styleUrl: './new-task.css',
})
export class NewTask {
  private formEl = viewChild<ElementRef<HTMLFormElement>>('form');

  constructor(private taskService: TaskServices) {}

  onAddTask(title: string, description: string) {
    console.log('sdfas');
    console.log(description);

    this.taskService.addTask({ title, description });
    this.formEl()?.nativeElement.reset();
  }
}

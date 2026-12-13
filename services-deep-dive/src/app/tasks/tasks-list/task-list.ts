import { TaskServices } from './../tasks.services';
import { Component, inject, signal } from '@angular/core';
import { TaskItem } from './task-item/task-item';

@Component({
  selector: 'app-tasks-list',
  imports: [TaskItem],
  templateUrl: './task-list.html',
  styleUrl: './task-list.css',
})
export class TasksList {
  private taskService = inject(TaskServices);
  selectedFilter = signal<string>('all');
  tasks = this.taskService.allTasks;

  onChangeTasksFilter(filter: string) {
    this.selectedFilter.set(filter);
  }
}

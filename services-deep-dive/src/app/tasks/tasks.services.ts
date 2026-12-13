import { Injectable, signal } from '@angular/core';

import { TaskModel } from './task.model';
import { NewTask } from './new-task/new-task';

@Injectable({ providedIn: 'root' })
export class TaskServices {
  private tasks = signal<TaskModel[]>([]);

  allTasks = this.tasks.asReadonly();

  addTask(taskData: { title: string; description: string }) {
    const newTask: TaskModel = {
      ...taskData,
      id: Math.random().toString(),
      status: 'OPEN',
    };
    this.tasks.update((oldTasks) => [...oldTasks, newTask]);
  }
}

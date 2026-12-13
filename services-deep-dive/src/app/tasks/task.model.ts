import { TaskStats } from './tatsk.type';

export interface TaskModel {
  id: string;
  title: string;
  description: string;
  status: TaskStats;
}

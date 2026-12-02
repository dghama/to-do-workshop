import { TaskValidationError } from '@modules/tasks/domain/errors/task-validation.error.js';

export type TaskEntityProps = {
  id: string;
  title: string;
  description: string | null;
  scheduledDate: string | null;
  startTime: string | null;
  endTime: string | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NewTaskProps = Omit<TaskEntityProps, 'id' | 'completed' | 'createdAt' | 'updatedAt'>;

export type TaskCreationMetadata = {
  id: string;
  createdAt: string;
};

/** Domain model: owns task invariants and has no framework or persistence imports. */
export class TaskEntity {
  private constructor(private readonly props: TaskEntityProps) {}

  static create(props: NewTaskProps, metadata: TaskCreationMetadata): TaskEntity {
    const title = props.title.trim();

    if (title.length === 0) {
      throw new TaskValidationError('Enter a task title.');
    }

    if (props.startTime && props.endTime && props.endTime <= props.startTime) {
      throw new TaskValidationError('End time must be later than start time.');
    }

    return new TaskEntity({
      id: metadata.id,
      title,
      description: props.description ?? null,
      scheduledDate: props.scheduledDate ?? null,
      startTime: props.startTime ?? null,
      endTime: props.endTime ?? null,
      completed: false,
      createdAt: metadata.createdAt,
      updatedAt: metadata.createdAt,
    });
  }

  static rehydrate(props: TaskEntityProps): TaskEntity {
    return new TaskEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  get title(): string {
    return this.props.title;
  }

  get completed(): boolean {
    return this.props.completed;
  }

  toSnapshot(): TaskEntityProps {
    return { ...this.props };
  }
}

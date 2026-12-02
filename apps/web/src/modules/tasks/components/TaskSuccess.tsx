import type { CreateTaskResponse } from '@todo/shared';

export function TaskSuccess({ task }: { task: CreateTaskResponse }) {
  return (
    <div className="status-message task-success" role="status" aria-live="polite">
      <p>
        Task created: <strong>{task.title}</strong>
      </p>
      <p>
        {task.scheduledDate ? `Scheduled for ${task.scheduledDate}.` : 'This task is unscheduled.'}
      </p>
      {task.description ? <p>{task.description}</p> : null}
      {task.startTime || task.endTime ? (
        <p>
          {task.startTime ?? 'No start time'} – {task.endTime ?? 'No end time'}
        </p>
      ) : null}
    </div>
  );
}

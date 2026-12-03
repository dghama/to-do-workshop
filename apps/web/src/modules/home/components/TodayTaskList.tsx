import type { Task } from '@todo/shared';

type TodayTaskListProps = {
  tasks: Task[];
};

export function TodayTaskList({ tasks }: TodayTaskListProps) {
  return (
    <ul className="today-task-list" aria-label="Today's tasks">
      {tasks.map((task) => (
        <li key={task.id}>
          <span>{task.title}</span>
          <span className="today-task-list__state">
            {task.completed ? 'Completed' : 'Remaining'}
          </span>
        </li>
      ))}
    </ul>
  );
}

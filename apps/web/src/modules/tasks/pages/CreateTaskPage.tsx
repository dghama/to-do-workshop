import { useState, type FormEvent } from 'react';
import { CreateTaskRequestSchema, type CreateTaskResponse } from '@todo/shared';
import { ErrorState } from '@components/ui/ErrorState';
import { TASK_FORM_COPY, TASK_FORM_INITIAL_VALUES } from '../constants/task-form.constants';
import { TaskForm, TaskSuccess } from '../components';
import { createTask } from '../services/create-task';
import type { TaskFormErrors, TaskFormValues } from '../types/task-form.types';
import { toTaskFormErrors, toTaskRequestPayload } from '../utils/task-form.utils';

type CreateTaskPageProps = {
  saveTask?: typeof createTask;
};

export function CreateTaskPage({ saveTask = createTask }: CreateTaskPageProps) {
  const [values, setValues] = useState<TaskFormValues>({ ...TASK_FORM_INITIAL_VALUES });
  const [errors, setErrors] = useState<TaskFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [createdTask, setCreatedTask] = useState<CreateTaskResponse | null>(null);

  function updateField(field: keyof TaskFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSaveError(false);
  }

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = CreateTaskRequestSchema.safeParse(toTaskRequestPayload(values));

    if (!result.success) {
      setErrors(toTaskFormErrors(result.error));
      setSaveError(false);
      setCreatedTask(null);
      return;
    }

    setErrors({});
    setSaveError(false);
    setCreatedTask(null);
    setIsSaving(true);
    try {
      setCreatedTask(await saveTask(result.data));
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="task-panel" aria-labelledby="create-task-title">
      <p className="eyebrow">{TASK_FORM_COPY.eyebrow}</p>
      <h1 id="create-task-title">{TASK_FORM_COPY.heading}</h1>
      <p>{TASK_FORM_COPY.description}</p>
      <TaskForm
        values={values}
        errors={errors}
        isSaving={isSaving}
        onChange={updateField}
        onSubmit={submitTask}
      />
      {saveError ? <ErrorState message={TASK_FORM_COPY.saveError} /> : null}
      {createdTask ? <TaskSuccess task={createdTask} /> : null}
    </section>
  );
}

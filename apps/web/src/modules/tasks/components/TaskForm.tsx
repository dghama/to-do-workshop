import type { ChangeEvent } from 'react';
import { LoadingState } from '@components/ui/LoadingState';
import { TASK_FORM_COPY, TASK_FORM_FIELDS } from '../constants/task-form.constants';
import type { TaskFormProps } from '../types/task-form.types';
import { TaskFieldError } from './TaskFieldError';

export function TaskForm({ values, errors, isSaving, onChange, onSubmit }: TaskFormProps) {
  return (
    <form className="task-form" aria-label={TASK_FORM_COPY.heading} onSubmit={onSubmit} noValidate>
      {TASK_FORM_FIELDS.map(({ key, label, type }) => {
        const errorId = `${key}-error`;
        const commonProps = {
          id: key,
          name: key,
          'aria-invalid': errors[key] ? true : undefined,
          'aria-describedby': errors[key] ? errorId : undefined,
          value: values[key],
          onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            onChange(key, event.currentTarget.value),
        };

        return (
          <div className="task-form__field" key={key}>
            <label htmlFor={key}>{label}</label>
            {type === 'textarea' ? (
              <textarea {...commonProps} rows={4} />
            ) : (
              <input {...commonProps} type={type} required={key === 'title'} />
            )}
            <TaskFieldError id={errorId} message={errors[key]} />
          </div>
        );
      })}
      <button className="button button--primary" type="submit" disabled={isSaving}>
        {isSaving ? TASK_FORM_COPY.saving : TASK_FORM_COPY.save}
      </button>
      {isSaving ? <LoadingState label={TASK_FORM_COPY.saving} /> : null}
    </form>
  );
}

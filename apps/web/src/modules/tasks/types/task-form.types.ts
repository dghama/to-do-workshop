import type { FormEvent } from 'react';

export type TaskFormValues = {
  title: string;
  description: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
};

export type TaskFormErrors = Partial<Record<keyof TaskFormValues, string>>;

export type TaskFormField = {
  key: keyof TaskFormValues;
  label: string;
  type: string;
};

export type TaskFormProps = {
  values: TaskFormValues;
  errors: TaskFormErrors;
  isSaving: boolean;
  onChange: (field: keyof TaskFormValues, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

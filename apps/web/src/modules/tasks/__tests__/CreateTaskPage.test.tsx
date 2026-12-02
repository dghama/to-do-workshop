import '@testing-library/jest-dom';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { CreateTaskRequest, CreateTaskResponse } from '@todo/shared';
import { CreateTaskPage } from '@modules/tasks/pages/CreateTaskPage';
import { deferred } from '@test-utils/deferred';
import { aTaskResponse } from '@test-utils/task.fixtures';
import { renderWithProviders } from '@test-utils/render';

const saveButton = () => screen.getByRole('button', { name: /save task|saving task/i });
const titleField = () => screen.getByLabelText('Title');

function fillTitle(title = 'Plan release') {
  fireEvent.change(titleField(), { target: { value: title } });
}

describe('task creation page', () => {
  it('renders labeled fields and an enabled save action initially', () => {
    renderWithProviders(<CreateTaskPage saveTask={async () => aTaskResponse()} />);

    expect(screen.getByRole('heading', { name: 'Create a task' })).toBeVisible();
    for (const label of ['Title', 'Description', 'Scheduled date', 'Start time', 'End time']) {
      expect(screen.getByLabelText(label)).toBeVisible();
    }
    expect(saveButton()).toBeEnabled();
  });

  it('blocks blank titles with a field-associated error', async () => {
    let saveCount = 0;
    renderWithProviders(
      <CreateTaskPage
        saveTask={async () => {
          saveCount += 1;
          return aTaskResponse();
        }}
      />,
    );

    fireEvent.click(saveButton());

    expect(await screen.findByText('Enter a task title.')).toBeVisible();
    expect(titleField()).toHaveAttribute('aria-invalid', 'true');
    expect(titleField()).toHaveAttribute('aria-describedby', 'title-error');
    expect(screen.getByText('Enter a task title.')).toHaveAttribute('role', 'alert');
    expect(saveCount).toBe(0);
  });

  it('associates invalid time ranges with the end-time field', async () => {
    renderWithProviders(<CreateTaskPage saveTask={async () => aTaskResponse()} />);
    fillTitle();
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '10:00' } });
    fireEvent.change(screen.getByLabelText('End time'), { target: { value: '10:00' } });

    fireEvent.click(saveButton());

    expect(await screen.findByText('End time must be later than start time.')).toBeVisible();
    expect(screen.getByLabelText('End time')).toHaveAttribute('aria-describedby', 'endTime-error');
  });

  // Calendar and clock inputs normalise impossible values in the browser, so
  // malformed date/time strings are validated at the contract boundary
  // (see shared schema tests and task-form.utils tests) rather than here.

  it('clears the field error when the user edits the field', async () => {
    renderWithProviders(<CreateTaskPage saveTask={async () => aTaskResponse()} />);
    fireEvent.click(saveButton());
    expect(await screen.findByText('Enter a task title.')).toBeVisible();

    fillTitle();

    await waitFor(() => expect(screen.queryByText('Enter a task title.')).not.toBeInTheDocument());
  });

  it('disables repeated submission while saving and announces success', async () => {
    const pending = deferred<CreateTaskResponse>();
    let saveCount = 0;
    renderWithProviders(
      <CreateTaskPage
        saveTask={() => {
          saveCount += 1;
          return pending.promise;
        }}
      />,
    );
    fillTitle();
    fireEvent.change(screen.getByLabelText('Scheduled date'), { target: { value: '2026-11-27' } });

    fireEvent.click(saveButton());

    expect(saveButton()).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Saving task…');
    expect(saveCount).toBe(1);

    pending.resolve(aTaskResponse());

    expect(await screen.findByText('Task created:')).toHaveTextContent('Plan release');
    expect(screen.getByRole('status')).toHaveTextContent('Plan release');
    expect(screen.getByText('Scheduled for 2026-11-27.')).toBeVisible();
    await waitFor(() => expect(saveButton()).toBeEnabled());
  });

  it('announces an unscheduled task and preserves one-sided times', async () => {
    const task = aTaskResponse({
      description: null,
      scheduledDate: null,
      startTime: '09:30',
      endTime: null,
    });
    renderWithProviders(<CreateTaskPage saveTask={async () => task} />);
    fillTitle('Call supplier');
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '09:30' } });

    fireEvent.click(saveButton());

    expect(await screen.findByText('This task is unscheduled.')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('09:30 – No end time');
  });

  it('submits only the fields that are filled in', async () => {
    let submitted: CreateTaskRequest | undefined;
    renderWithProviders(
      <CreateTaskPage
        saveTask={async (input) => {
          submitted = input;
          return aTaskResponse();
        }}
      />,
    );
    fillTitle();
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '09:30' } });

    fireEvent.click(saveButton());

    await waitFor(() => expect(submitted).toEqual({ title: 'Plan release', startTime: '09:30' }));
  });

  it('keeps entered values after a save failure and allows a retry', async () => {
    let attempts = 0;
    renderWithProviders(
      <CreateTaskPage
        saveTask={async () => {
          attempts += 1;
          if (attempts === 1) {
            throw new Error('database details');
          }
          return aTaskResponse();
        }}
      />,
    );
    fillTitle();

    fireEvent.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
    expect(titleField()).toHaveValue('Plan release');
    expect(screen.queryByText('Task created:')).not.toBeInTheDocument();

    fireEvent.click(saveButton());

    expect(await screen.findByText('Task created:')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(attempts).toBe(2);
  });
});

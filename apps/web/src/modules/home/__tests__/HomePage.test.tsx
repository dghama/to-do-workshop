import '@testing-library/jest-dom';
import { StrictMode, type ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { APP_ROUTES } from '@constants/navigation';
import { HOME_PAGE_COPY } from '../constants/home.constants';
import { HomePage } from '../pages/HomePage';
import { deferred } from '@test-utils/deferred';
import type { TaskListResponse } from '@todo/shared';
import { aTaskResponse } from '@test-utils/task.fixtures';

type LoadTasks = NonNullable<NonNullable<ComponentProps<typeof HomePage>>['loadTasks']>;

function renderHome(loadTasks: LoadTasks) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <HomePage loadTasks={loadTasks} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('home module', () => {
  it("renders today's tasks and a reconciled accessible progress summary", async () => {
    const tasks = [
      aTaskResponse({
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Completed',
        completed: true,
      }),
      aTaskResponse({
        id: '33333333-3333-4333-8333-333333333333',
        title: 'Remaining',
        completed: false,
      }),
    ];
    renderHome(async () => tasks);

    expect(await screen.findByRole('heading', { name: HOME_PAGE_COPY.heading })).toBeVisible();
    expect(screen.getByText(HOME_PAGE_COPY.description)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: HOME_PAGE_COPY.createTaskLink })).toHaveAttribute(
      'href',
      APP_ROUTES.createTask,
    );
    expect(await screen.findByText('50% complete. 1 completed, 1 remaining.')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: "Today's task completion" })).toHaveAttribute(
      'value',
      '50',
    );
    expect(screen.getByRole('list', { name: "Today's tasks" })).toHaveTextContent(
      'CompletedCompletedRemainingRemaining',
    );
  });

  it('shows 100 percent when every task is completed', async () => {
    renderHome(async () => [aTaskResponse({ completed: true })]);

    expect(await screen.findByText('100% complete. 1 completed, 0 remaining.')).toBeVisible();
  });

  it('shows the empty state without a progress percentage', async () => {
    renderHome(async () => []);

    expect(await screen.findByText(HOME_PAGE_COPY.empty)).toBeVisible();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByText(/complete\./)).not.toBeInTheDocument();
  });

  it('announces loading while the request is pending', () => {
    const pending = deferred<TaskListResponse>();
    renderHome(() => pending.promise);

    expect(screen.getByRole('status')).toHaveTextContent(HOME_PAGE_COPY.loading);
  });

  it('loads today tasks once when StrictMode remounts the page', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    let calls = 0;
    const loadTasks: LoadTasks = (_scheduledDate, signal) => {
      calls += 1;

      return new Promise<TaskListResponse>((resolve, reject) => {
        signal?.addEventListener('abort', () => {
          reject(new DOMException('The request was aborted.', 'AbortError'));
        });
        queueMicrotask(() => resolve([]));
      });
    };

    render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <HomePage loadTasks={loadTasks} />
          </MemoryRouter>
        </QueryClientProvider>
      </StrictMode>,
    );

    expect(await screen.findByText(HOME_PAGE_COPY.empty)).toBeVisible();
    expect(calls).toBe(1);
  });

  it('shows a retryable error and recovers after retry', async () => {
    let attempts = 0;
    renderHome(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('private database detail');
      }
      return [aTaskResponse()];
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(HOME_PAGE_COPY.error);
    expect(screen.queryByText('private database detail')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('progressbar')).toBeVisible();
  });
});

import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ErrorState } from '@components/ui/ErrorState';
import { LoadingState } from '@components/ui/LoadingState';
import { APP_ROUTES } from '@constants/navigation';
import { getTodayTasks } from '../services/get-today-tasks';
import { getDeviceLocalDate } from '../utils/get-device-local-date';
import { TodayProgress, TodayTaskList } from '../components';
import { HOME_PAGE_COPY } from '../constants/home.constants';

type HomePageProps = {
  loadTasks?: typeof getTodayTasks;
};

export function HomePage({ loadTasks = getTodayTasks }: HomePageProps = {}) {
  const scheduledDate = getDeviceLocalDate();
  const query = useQuery({
    queryKey: ['todayTasks', scheduledDate],
    // Deliberately do not forward React Query's abort signal: StrictMode remounts
    // the page in development, and cancelling the first request would force a
    // second network call. Reusing the in-flight query keeps it to one request.
    queryFn: () => loadTasks(scheduledDate),
  });

  return (
    <section className="today-panel" aria-labelledby="today-heading">
      <p className="eyebrow">{HOME_PAGE_COPY.eyebrow}</p>
      <h1 id="today-heading">{HOME_PAGE_COPY.heading}</h1>
      <p>{HOME_PAGE_COPY.description}</p>
      {query.isPending ? <LoadingState label={HOME_PAGE_COPY.loading} /> : null}
      {query.isError ? (
        <ErrorState message={HOME_PAGE_COPY.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && query.data.length === 0 ? <p>{HOME_PAGE_COPY.empty}</p> : null}
      {query.isSuccess && query.data.length > 0 ? (
        <>
          <TodayProgress
            completed={query.data.filter((task) => task.completed).length}
            total={query.data.length}
          />
          <TodayTaskList tasks={query.data} />
        </>
      ) : null}
      <Link className="button button--primary text-link" to={APP_ROUTES.createTask}>
        {HOME_PAGE_COPY.createTaskLink}
      </Link>
    </section>
  );
}

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { App } from '@app/App';
import { routeDefinitions } from '@app/navigation/routes';

describe('application shell', () => {
  it('renders the workshop shell with task navigation', () => {
    render(<App router={createMemoryRouter(routeDefinitions, { initialEntries: ['/'] })} />);

    expect(screen.getByRole('link', { name: 'To-Do Workshop home' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ready for the next specification' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
      'href',
      '/tasks/new',
    );
  });

  it('renders the create-task route', () => {
    render(
      <App router={createMemoryRouter(routeDefinitions, { initialEntries: ['/tasks/new'] })} />,
    );

    expect(screen.getByRole('heading', { name: 'Create a task' })).toBeVisible();
  });

  it('renders the not-found route', () => {
    render(<App router={createMemoryRouter(routeDefinitions, { initialEntries: ['/missing'] })} />);

    expect(screen.getByRole('heading', { name: 'This page does not exist' })).toBeVisible();
  });
});

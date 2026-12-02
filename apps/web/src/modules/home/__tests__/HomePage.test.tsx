import '@testing-library/jest-dom';
import { screen } from '@testing-library/react';
import { APP_ROUTES } from '@constants/navigation';
import { HOME_PAGE_COPY } from '../constants/home.constants';
import { HomePage } from '../pages/HomePage';
import { renderWithProviders } from '@test-utils/render';

describe('home module', () => {
  it('renders the informational shell and navigation to task creation', () => {
    renderWithProviders(<HomePage />);

    expect(screen.getByRole('heading', { name: HOME_PAGE_COPY.heading })).toBeVisible();
    expect(screen.getByText(HOME_PAGE_COPY.description)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: HOME_PAGE_COPY.createTaskLink })).toHaveAttribute(
      'href',
      APP_ROUTES.createTask,
    );
  });
});

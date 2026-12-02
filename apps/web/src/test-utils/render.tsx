import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppProviders } from '@app/providers';

export function renderWithProviders(ui: ReactElement, initialEntries: string[] = ['/']) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AppProviders>,
  );
}

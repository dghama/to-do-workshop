import '@testing-library/jest-dom';
import { jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorState } from '@components/ui/ErrorState';

describe('ErrorState', () => {
  it('announces the supplied error message', () => {
    render(<ErrorState message="Unable to save the task." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Unable to save the task.');
  });

  it('only renders a retry action when a handler is supplied', () => {
    const onRetry = jest.fn();
    const { rerender } = render(<ErrorState />);

    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();

    rerender(<ErrorState onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

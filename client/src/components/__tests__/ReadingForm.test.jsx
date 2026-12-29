import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReadingForm } from '../ReadingForm.jsx';

describe('ReadingForm', () => {
  const TODAY = '2026-10-15';

  it('shows an error when glucose value is missing', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<ReadingForm onSubmit={onSubmit} today={TODAY} />);
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects out-of-range and decimal glucose values', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<ReadingForm onSubmit={onSubmit} today={TODAY} />);
    const valueInput = screen.getByLabelText(/glucose value/i);

    await user.type(valueInput, '30');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dl.')
    ).toBeInTheDocument();

    await user.clear(valueInput);
    await user.type(valueInput, '125.5');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dl.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects future dates', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<ReadingForm onSubmit={onSubmit} today={TODAY} />);
    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2026-10-20');
    await user.type(screen.getByLabelText(/glucose value/i), '120');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid readings and clears the value input', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<ReadingForm onSubmit={onSubmit} today={TODAY} todayCount={1} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    const valueInput = screen.getByLabelText(/glucose value/i);
    await user.type(valueInput, '142');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        date: TODAY,
        slot: 'after_lunch',
        value: 142,
      });
    });

    await waitFor(() => {
      expect(valueInput).toHaveValue('');
    });
  });

  it('surfaces server validation errors (e.g. duplicate slot)', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new Error('You already have an After lunch reading for this date.')
      );
    const user = userEvent.setup();

    render(<ReadingForm onSubmit={onSubmit} today={TODAY} />);
    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '150');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(
      await screen.findByText('You already have an After lunch reading for this date.')
    ).toBeInTheDocument();
  });
});

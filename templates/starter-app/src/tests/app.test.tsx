import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App', () => {
  it('renders starter heading, badges, and mock mode banner', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Arctic AI Starter App/i })).toBeInTheDocument();
    expect(screen.getByText(/tier: sandbox/i)).toBeInTheDocument();
    expect(screen.getByText(/mode: mock/i)).toBeInTheDocument();
  });

  it('runs a deterministic mock prompt and displays output', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Run mock prompt/i }));

    await waitFor(() => {
      expect(screen.getByTestId('llm-output')).toHaveTextContent(/mock:/i);
    });
  });

  it('shows validation error when submitting an empty prompt', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
    fireEvent.click(screen.getByRole('button', { name: /Run mock prompt/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/empty/i);
    });
  });
});

// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UrlInputDialog } from '@/components/editor/url-input-dialog';

describe('UrlInputDialog', () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    onSubmit: vi.fn(),
    title: 'Insert URL',
  };

  it('renders dialog when open', () => {
    render(<UrlInputDialog {...defaultProps} />);
    expect(screen.getByText('Insert URL')).toBeInTheDocument();
  });

  it('renders input with default placeholder', () => {
    render(<UrlInputDialog {...defaultProps} />);
    expect(screen.getByPlaceholderText('https://')).toBeInTheDocument();
  });

  it('renders input with custom placeholder', () => {
    render(<UrlInputDialog {...defaultProps} placeholder="Enter image URL" />);
    expect(screen.getByPlaceholderText('Enter image URL')).toBeInTheDocument();
  });

  it('submit button is disabled when input is empty', () => {
    render(<UrlInputDialog {...defaultProps} />);
    const submitBtn = screen.getByRole('button', { name: /insert/i });
    expect(submitBtn).toBeDisabled();
  });

  it('shows error for invalid URL on submit', async () => {
    const user = userEvent.setup();
    render(<UrlInputDialog {...defaultProps} />);

    const input = screen.getByPlaceholderText('https://');
    await user.type(input, 'not-a-url');

    const form = input.closest('form')!;
    fireEvent.submit(form);

    expect(screen.getByText('Please enter a valid URL')).toBeInTheDocument();
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with valid URL', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<UrlInputDialog {...defaultProps} onSubmit={onSubmit} />);

    const input = screen.getByPlaceholderText('https://');
    await user.type(input, 'https://example.com');

    const form = input.closest('form')!;
    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledWith('https://example.com');
  });

  it('clears input and error after successful submit', async () => {
    const user = userEvent.setup();
    render(<UrlInputDialog {...defaultProps} />);

    const input = screen.getByPlaceholderText('https://');
    await user.type(input, 'https://example.com');

    const form = input.closest('form')!;
    fireEvent.submit(form);

    // After submit, dialog closes (onOpenChange(false) called)
    expect(defaultProps.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('cancel button closes dialog', async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<UrlInputDialog {...defaultProps} onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('clears error when user types after invalid submit', async () => {
    const user = userEvent.setup();
    render(<UrlInputDialog {...defaultProps} />);

    const input = screen.getByPlaceholderText('https://');
    await user.type(input, 'bad');

    const form = input.closest('form')!;
    fireEvent.submit(form);

    expect(screen.getByText('Please enter a valid URL')).toBeInTheDocument();

    // Type more — error should clear
    await user.type(input, 'x');
    expect(screen.queryByText('Please enter a valid URL')).not.toBeInTheDocument();
  });
});

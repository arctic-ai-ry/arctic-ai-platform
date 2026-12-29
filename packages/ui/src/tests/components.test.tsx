import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Badge, Button, Card, StatusBanner } from '../index';

describe('Button', () => {
  it('defaults to type="button" with primary md classes and handles clicks', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn).toHaveAttribute('type', 'button');
    expect(btn).toHaveClass('bg-primary', 'px-4', 'py-3', 'text-sm');

    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports secondary, ghost, sm, disabled, and custom className props', () => {
    render(
      <Button variant="secondary" size="sm" className="extra-cls" disabled>
        Secondary
      </Button>,
    );
    const secondary = screen.getByRole('button', { name: 'Secondary' });
    expect(secondary).toBeDisabled();
    expect(secondary).toHaveClass('bg-surface', 'px-3', 'py-2', 'text-xs', 'extra-cls');

    render(<Button variant="ghost">Ghost</Button>);
    expect(screen.getByRole('button', { name: 'Ghost' })).toHaveClass('bg-transparent');
  });
});

describe('Card', () => {
  it('renders children without a header when no header props are provided', () => {
    const { container } = render(<Card>Body only</Card>);
    expect(screen.getByText('Body only')).toBeInTheDocument();
    expect(container.querySelector('header')).toBeNull();
  });

  it('renders title, subtitle, and headerAside inside a header', () => {
    render(
      <Card
        title="Model Contract"
        subtitle="Synthetic mode"
        headerAside={<Badge tone="info">sandbox</Badge>}
      >
        <p>Card content</p>
      </Card>,
    );
    expect(screen.getByRole('heading', { name: 'Model Contract' })).toBeInTheDocument();
    expect(screen.getByText('Synthetic mode')).toBeInTheDocument();
    expect(screen.getByText('sandbox')).toBeInTheDocument();
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });
});

describe('Badge', () => {
  it('defaults to neutral tone and supports all semantic tones', () => {
    render(
      <>
        <Badge>default</Badge>
        <Badge tone="info">info</Badge>
        <Badge tone="success">success</Badge>
        <Badge tone="warning">warning</Badge>
        <Badge tone="danger">danger</Badge>
      </>,
    );

    expect(screen.getByText('default')).toHaveClass('bg-surface-muted');
    expect(screen.getByText('info')).toHaveClass('bg-info-bg');
    expect(screen.getByText('success')).toHaveClass('bg-success-bg');
    expect(screen.getByText('warning')).toHaveClass('bg-warning-bg');
    expect(screen.getByText('danger')).toHaveClass('bg-danger-bg');
  });
});

describe('StatusBanner', () => {
  it('uses role="status" for info/success/warning and role="alert" for danger', () => {
    render(
      <>
        <StatusBanner tone="info" title="Heads up">
          Info body
        </StatusBanner>
        <StatusBanner tone="success">Success body</StatusBanner>
        <StatusBanner tone="warning">Warning body</StatusBanner>
        <StatusBanner tone="danger" title="Error">
          Danger body
        </StatusBanner>
      </>,
    );

    expect(screen.getAllByRole('status')).toHaveLength(3);
    expect(screen.getByRole('alert')).toHaveTextContent('Danger body');
    expect(screen.getByText('Heads up')).toBeInTheDocument();
  });

  it('respects an explicit role override', () => {
    render(
      <StatusBanner tone="info" role="alert">
        Important notice
      </StatusBanner>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Important notice');
  });
});

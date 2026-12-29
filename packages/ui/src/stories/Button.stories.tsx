import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button';

const meta = {
  title: 'Primitives/Button',
  component: Button,
  args: {
    children: 'Run mock prompt',
    variant: 'primary',
    size: 'md',
    disabled: false,
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = {
  args: { variant: 'secondary', children: 'Send via /api/generate' },
};

export const Ghost: Story = {
  args: { variant: 'ghost', children: 'Clear' },
};

export const Small: Story = {
  args: { size: 'sm', children: 'Small action' },
};

export const Disabled: Story = {
  args: { disabled: true, children: 'Disabled' },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button size="sm">Small</Button>
      <Button disabled>Disabled</Button>
    </div>
  ),
};

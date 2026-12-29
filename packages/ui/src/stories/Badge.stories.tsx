import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../Badge';

const meta = {
  title: 'Primitives/Badge',
  component: Badge,
  args: {
    children: 'sandbox',
    tone: 'neutral',
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};

export const Info: Story = {
  args: { tone: 'info', children: 'tier: sandbox' },
};

export const Success: Story = {
  args: { tone: 'success', children: 'mode: mock' },
};

export const Warning: Story = {
  args: { tone: 'warning', children: 'mode: live' },
};

export const Danger: Story = {
  args: { tone: 'danger', children: 'blocked' },
};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge tone="neutral">neutral</Badge>
      <Badge tone="info">info</Badge>
      <Badge tone="success">success</Badge>
      <Badge tone="warning">warning</Badge>
      <Badge tone="danger">danger</Badge>
    </div>
  ),
};

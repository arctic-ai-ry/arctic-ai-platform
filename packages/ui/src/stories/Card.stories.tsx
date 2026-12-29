import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { Card } from '../Card';

const meta = {
  title: 'Primitives/Card',
  component: Card,
  args: {
    title: 'Model Contract Playground',
    subtitle: 'Verify prompt input, deterministic mock output, or the local /api/generate proxy.',
    children: (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-sm text-text-muted">
          Synthetic data only. Sharp 0px corners per Arctic AI brand guidelines.
        </p>
        <div>
          <Button>Run mock prompt</Button>
        </div>
      </div>
    ),
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    headerAside: <Badge tone="neutral">mock-model</Badge>,
  },
};

export const BodyOnly: Story = {
  args: {
    title: undefined,
    subtitle: undefined,
    headerAside: undefined,
    children: <p className="m-0 text-sm">Simple card without header metadata.</p>,
  },
};

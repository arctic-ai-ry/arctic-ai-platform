import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusBanner } from '../StatusBanner';

const meta = {
  title: 'Primitives/StatusBanner',
  component: StatusBanner,
  args: {
    tone: 'info',
    title: 'Synthetic Data & Zero-Cost Mock Mode',
    children: 'Use synthetic or anonymized prompts only. No API key is needed in PR CI.',
  },
} satisfies Meta<typeof StatusBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};

export const Success: Story = {
  args: {
    tone: 'success',
    title: 'All checks passed',
    children: 'CI completed cleanly in mock mode with zero API keys set.',
  },
};

export const Warning: Story = {
  args: {
    tone: 'warning',
    title: 'Live mode active',
    children: 'Requests are routed through your local server-side API key.',
  },
};

export const Danger: Story = {
  args: {
    tone: 'danger',
    title: 'Request failed',
    children: 'Could not reach /api/generate. Start the local API with `npm run dev:api`.',
  },
};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <StatusBanner tone="info" title="Info">
        Informational status message (`role="status"`).
      </StatusBanner>
      <StatusBanner tone="success" title="Success">
        Operation succeeded (`role="status"`).
      </StatusBanner>
      <StatusBanner tone="warning" title="Warning">
        Review configuration (`role="status"`).
      </StatusBanner>
      <StatusBanner tone="danger" title="Danger">
        Error alert message (`role="alert"`).
      </StatusBanner>
    </div>
  ),
};

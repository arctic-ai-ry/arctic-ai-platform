import { useEffect } from 'react';
import type { Preview } from '@storybook/react-vite';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/familjen-grotesk';
import './storybook.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Color theme (@arctic-ai-ry/tokens)',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme as string) || 'light';

      useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
      }, [theme]);

      return (
        <div className="min-h-screen bg-bg p-6 text-text">
          <Story />
        </div>
      );
    },
  ],
  parameters: {
    options: {
      storySort: {
        method: 'alphabetical',
        order: ['Overview', 'Primitives', '*'],
      },
    },
    a11y: {
      test: 'todo',
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;

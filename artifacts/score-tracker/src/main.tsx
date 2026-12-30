import { createRoot } from 'react-dom/client';

import { ErrorBoundary } from '@/components/error-boundary';

import '@fontsource/bowlby-one/index.css';
import '@fontsource-variable/lexend/index.css';
import '@fontsource-variable/martian-mono/index.css';
import './index.css';

// The desktop build has local accounts; the website has online ones.
const { default: App } = await (import.meta.env.VITE_DESKTOP ? import('./App') : import('./online/app'));

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);

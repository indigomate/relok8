import { ClerkProvider, useAuth } from '@clerk/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import App from './App';
import { configureBackend } from './lib/backend';
import './index.css';
import './platform-polish.css';

const envKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const envUrl = import.meta.env.VITE_CONVEX_URL;
const key = envKey && !envKey.includes('YOUR_') ? envKey : undefined;
const url = envUrl && !envUrl.includes('YOUR_') && envUrl.startsWith('https://') ? envUrl : undefined;

const rootElement = document.getElementById('root')!;
if (!key || !url) {
  // Fail closed outside a configured build. A production deployment must not
  // silently connect to a developer Clerk instance or Convex deployment.
  rootElement.innerHTML = '<main style="font-family:system-ui;max-width:42rem;margin:10vh auto;padding:2rem"><h1>Relok8 is not configured</h1><p>This deployment is missing its Clerk and Convex environment settings. Contact the deployment owner.</p></main>';
} else {
  const root = createRoot(rootElement);
  const client = new ConvexReactClient(url);
  configureBackend(client);
  root.render(
    <StrictMode>
      <ClerkProvider publishableKey={key} afterSignOutUrl="/">
        <ConvexProviderWithClerk client={client} useAuth={useAuth}>
          <App />
        </ConvexProviderWithClerk>
      </ClerkProvider>
    </StrictMode>
  );
}

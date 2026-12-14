import { ClerkProvider, useAuth } from '@clerk/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import App from './App';
import { configureBackend } from './lib/backend';
import './index.css';

const envKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const envUrl = import.meta.env.VITE_CONVEX_URL;
const key = !envKey || envKey.includes('YOUR_') ? 'pk_local_mock' : envKey;
const url = !envUrl || !envUrl.startsWith('https://') ? 'https://mock.convex.local' : envUrl;

const root = createRoot(document.getElementById('root')!);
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

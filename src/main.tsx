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
const key = !envKey || envKey.includes('YOUR_')
  ? 'pk_test_aW4tcGVsaWNhbi00NjY0LmNsZXJrLmFjY291bnRzLmRldiQ'
  : envKey;
const url = !envUrl || envUrl.includes('YOUR_') || !envUrl.startsWith('https://')
  ? 'https://chatty-seahorse-914.convex.cloud'
  : envUrl;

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

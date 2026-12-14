import React from 'react';
import { ConvexProvider, ConvexReactClient } from './convex';

export const ConvexProviderWithClerk: React.FC<{
  client: ConvexReactClient;
  useAuth: () => { isLoaded: boolean; isSignedIn: boolean | undefined };
  children: React.ReactNode;
}> = ({ client, useAuth, children }) => {
  const auth = useAuth();
  return (
    <ConvexProvider client={client} isAuthenticated={Boolean(auth.isSignedIn)}>
      {children}
    </ConvexProvider>
  );
};

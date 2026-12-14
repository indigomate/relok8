import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getFunctionName } from 'convex/server';
import { mockStore, subscribeMockStore } from './store';

function resolveFnName(fnRef: any): string {
  if (fnRef && typeof fnRef._name === 'string') return fnRef._name;
  try {
    return getFunctionName(fnRef);
  } catch {
    return String(fnRef || '');
  }
}

export class ConvexReactClient {
  url: string;
  constructor(url: string) {
    this.url = url;
  }
  async query(fnRef: any, args: any = {}): Promise<any> {
    return mockStore.query(resolveFnName(fnRef), args);
  }
  async mutation(fnRef: any, args: any = {}): Promise<any> {
    return mockStore.mutation(resolveFnName(fnRef), args);
  }
  async action(fnRef: any, args: any = {}): Promise<any> {
    return mockStore.action(resolveFnName(fnRef), args);
  }
}

const ConvexMockContext = createContext<{ client: ConvexReactClient; isAuthenticated: boolean }>({
  client: new ConvexReactClient('https://mock.convex.local'),
  isAuthenticated: false,
});

export const ConvexProvider: React.FC<{
  client: ConvexReactClient;
  isAuthenticated?: boolean;
  children: React.ReactNode;
}> = ({ client, isAuthenticated = false, children }) => {
  return (
    <ConvexMockContext.Provider value={{ client, isAuthenticated }}>
      {children}
    </ConvexMockContext.Provider>
  );
};

export function useConvex(): ConvexReactClient {
  return useContext(ConvexMockContext).client;
}

export function useConvexAuth() {
  const { isAuthenticated } = useContext(ConvexMockContext);
  return { isLoading: false, isAuthenticated };
}

export function useQuery(fnRef: any, args: any = {}): any {
  const [, setTick] = useState(0);
  useEffect(() => {
    const unsub = subscribeMockStore(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  if (args === 'skip') return undefined;
  return mockStore.query(resolveFnName(fnRef), args);
}

export function useMutation(fnRef: any) {
  const { client } = useContext(ConvexMockContext);
  const name = resolveFnName(fnRef);
  return useCallback((args: any = {}) => client.mutation({ _name: name }, args), [client, name]);
}

export function useAction(fnRef: any) {
  const { client } = useContext(ConvexMockContext);
  const name = resolveFnName(fnRef);
  return useCallback((args: any = {}) => client.action({ _name: name }, args), [client, name]);
}

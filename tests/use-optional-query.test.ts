import { createElement, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConvexProvider } from 'convex/react';
import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { stableConvexQueryKey, useOptionalConvexQuery } from '../src/lib/convex/useOptionalQuery';

describe('useOptionalConvexQuery referential stability', () => {
  test('derives a stable function key across fresh Convex anyApi proxy lookups', () => {
    const refA = api.payments?.getLaunchPricing;
    const refB = api.payments?.getLaunchPricing;

    expect(refA).not.toBe(refB);
    expect(stableConvexQueryKey(refA)).toBe('payments:getLaunchPricing');
    expect(stableConvexQueryKey(refB)).toBe('payments:getLaunchPricing');
  });

  test('does not trigger a synchronous render loop in Convex useQueries across re-renders', () => {
    let renderCount = 0;

    const fakeClient = {
      watchQuery: () => ({
        localQueryResult: () => ({
          tenantReservationConfirmationPLN: 99,
          landlordActiveTenancyMonthlyPLN: 99,
        }),
        onUpdate: () => () => {},
        journal: () => undefined,
      }),
      watchPaginatedQuery: () => ({
        localQueryResult: () => undefined,
        onUpdate: () => () => {},
        journal: () => undefined,
      }),
    };

    function Harness() {
      const [tick, setTick] = useState(0);
      renderCount += 1;
      const pricing = useOptionalConvexQuery<{ tenantReservationConfirmationPLN: number }>(
        api.payments?.getLaunchPricing,
        {},
      );
      // Force one legitimate re-render during initial render to verify
      // `useQueries` / `useSubscription` does not enter an infinite loop.
      if (tick === 0) {
        setTick(1);
      }
      return createElement('div', null, `${tick}:${pricing.data?.tenantReservationConfirmationPLN ?? 'none'}`);
    }

    const html = renderToStaticMarkup(
      createElement(
        ConvexProvider,
        { client: fakeClient as any },
        createElement(Harness),
      ),
    );

    expect(html).toBe('<div>1:99</div>');
    expect(renderCount).toBe(2);
  });
});

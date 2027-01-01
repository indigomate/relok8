import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.mock('../src/lib/backend', () => ({
  backend: () => ({ action: vi.fn() }),
}));

import { HelpPage } from '../src/pages/HelpPage';
import { FormField } from '../src/components/ui/FormField';
import { LoadingState } from '../src/components/ui/LoadingState';
import { StatusMessage } from '../src/components/ui/StatusMessage';
import { Toast } from '../src/components/Toast';
import { WorkspaceActivityPanel, activityMessageParams } from '../src/components/WorkspaceActivityPanel';

describe('shared UI states', () => {
  test('status messages expose appropriate live-region semantics', () => {
    const error = renderToStaticMarkup(createElement(StatusMessage, { tone: 'error', children: 'Could not save' }));
    const success = renderToStaticMarkup(createElement(StatusMessage, { tone: 'success', children: 'Saved' }));
    expect(error).toContain('role="alert"');
    expect(error).toContain('aria-live="assertive"');
    expect(success).toContain('role="status"');
    expect(success).toContain('aria-live="polite"');
  });

  test('loading state remains understandable without animation', () => {
    const html = renderToStaticMarkup(createElement(LoadingState, { label: 'Loading messages' }));
    expect(html).toContain('role="status"');
    expect(html).toContain('motion-reduce:animate-none');
    expect(html).toContain('Loading messages');
  });

  test('form fields associate errors with controls', () => {
    const html = renderToStaticMarkup(
      createElement(
        FormField,
        {
          label: 'Email',
          htmlFor: 'email',
          error: 'Enter an email',
          required: true,
          children: createElement('input', { id: 'email', type: 'email' }),
        },
      ),
    );
    expect(html).toContain('for="email"');
    expect(html).toContain('aria-describedby="email-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('role="alert"');
  });

  test('toast actions remain discoverable and keyboard-sized', () => {
    const html = renderToStaticMarkup(createElement(Toast, {
      message: 'Home saved',
      actionLabel: 'View saved',
      onAction: vi.fn(),
      onClose: vi.fn(),
    }));
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('View saved');
    expect(html).toContain('min-h-9');
  });

  test('workspace activity exposes the canonical next action and history', () => {
    const html = renderToStaticMarkup(createElement(WorkspaceActivityPanel, {
      locale: 'en',
      role: 'landlord',
      items: [{
        id: 'lease-1',
        title: 'Private room',
        city: 'Lublin',
        applications: [{
          id: 'application-1',
          name: 'Indiana',
          status: 'requested',
          nextAction: 'review_request',
          updatedAt: Date.now(),
          timeline: [{ type: 'requested', createdAt: Date.now() }],
        }],
      }],
      onOpen: vi.fn(),
    }));
    expect(html).toContain('Next steps');
    expect(html).toContain('Review takeover request');
    expect(html).toContain('Request sent');
    expect(html).toContain('Open in Messages');
  });

  test('activity links select the exact request in the correct conversation', () => {
    const place = { id: 'lease-1' };
    const application = { id: 'request-1', applicantId: 'prospect-1', threadId: 'thread-1', status: 'requested' };
    expect(activityMessageParams('tenant', place, application)).toEqual({ workspace: 'tenant', thread: 'thread-1', request: 'request-1' });
    expect(activityMessageParams('landlord', place, application)).toEqual({ workspace: 'landlord', place: 'lease-1', request: 'request-1' });
  });
});

import { resolveOptionalQueryResult } from '../src/lib/convex/useOptionalQuery';

describe('optional Convex query fallback', () => {
  test('treats undeployed public function errors as non-throwing fallback state', () => {
    const missing = resolveOptionalQueryResult(
      new Error("[CONVEX Q(payments:getLaunchPricing)] Server Error\nCould not find public function for 'payments:getLaunchPricing'."),
      false,
    );
    expect(missing.data).toBeUndefined();
    expect(missing.isMissingFunction).toBe(true);
    expect(missing.isLoading).toBe(false);

    const ready = resolveOptionalQueryResult({ currency: 'PLN' }, false);
    expect(ready).toEqual({
      data: { currency: 'PLN' },
      error: null,
      isLoading: false,
      isMissingFunction: false,
    });

    const skipped = resolveOptionalQueryResult(new Error('ignored'), true);
    expect(skipped).toEqual({
      data: undefined,
      error: null,
      isLoading: false,
      isMissingFunction: false,
    });
  });
});

describe('Help page accessibility', () => {
  test('labels search and support controls and connects accordion panels', () => {
    const html = renderToStaticMarkup(
      createElement(HelpPage, { onBack: vi.fn(), onOpenOnlo: vi.fn(), locale: 'en' }),
    );
    expect(html).toContain('for="help-search"');
    expect(html).toContain('id="support-email"');
    expect(html).toContain('for="support-email"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-controls="faq-panel-cesja-what-is"');
    expect(html).toContain('role="region"');
    expect(html).toContain('noValidate=""');
  });
});

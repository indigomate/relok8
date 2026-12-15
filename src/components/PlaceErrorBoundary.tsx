import { Component, type ReactNode } from 'react';
import { Button, Surface } from './ui';

export class PlaceErrorBoundary extends Component<{ children: ReactNode; pl: boolean }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Surface role="alert" tone="danger" padding="lg" className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--color-text)]">
          {this.props.pl ? 'Nie udało się wczytać Twoich lokali' : 'Could not load your places'}
        </h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          {this.props.pl ? 'Odśwież stronę, aby ponownie połączyć się i spróbować jeszcze raz.' : 'Refresh the page to reconnect and try again.'}
        </p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          {this.props.pl ? 'Odśwież stronę' : 'Refresh page'}
        </Button>
      </Surface>
    );
  }
}

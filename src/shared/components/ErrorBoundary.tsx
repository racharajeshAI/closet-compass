import { Component, type ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error) {
    // In production this is where a monitoring hook (Sentry) would report.
    console.error('Closet Compass crashed:', error);
  }
  render() {
    if (this.state.error) {
      return (
        <div role="alert" className="crash">
          <h2>Something went wrong</h2>
          <p>The app hit an unexpected error. Your wardrobe is saved locally and is safe.</p>
          <button className="btn" onClick={() => location.reload()}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}

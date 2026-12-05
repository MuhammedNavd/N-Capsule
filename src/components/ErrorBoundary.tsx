import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('N-Capsule crashed', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <div className="panel crash-panel">
          <span className="kicker">N-Capsule</span>
          <h2>This view hit a snag.</h2>
          <p>The lesson or simulator failed to render. Your saved progress is untouched.</p>
          <button className="btn btn--solid" onClick={() => window.location.reload()}>
            Reload the lab
          </button>
        </div>
      </div>
    );
  }
}

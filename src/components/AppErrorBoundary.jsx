import { Component } from 'react';

function isChunkLoadFailure(error) {
  const message = String(error?.message || error || '');
  return /chunk|dynamically imported module|loading css chunk|failed to fetch/i.test(message);
}

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Florivow recovered from an application error.', error, info);
  }

  retry = () => {
    const { error } = this.state;
    if (isChunkLoadFailure(error)) {
      window.location.reload();
      return;
    }
    this.setState({ error: null });
  };

  goHome = () => {
    window.location.assign('/');
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunkFailure = isChunkLoadFailure(error);
    return (
      <main className="app-error-boundary" role="alert" aria-labelledby="app-error-title">
        <div className="app-error-boundary__card">
          <span className="app-error-boundary__mark" aria-hidden="true">🌱</span>
          <p className="app-error-boundary__eyebrow">Your garden is safe</p>
          <h1 id="app-error-title">Florivow hit an unexpected problem.</h1>
          <p>
            {chunkFailure
              ? 'A newer app file may be available. Reloading will reconnect the latest dashboard without deleting your local garden data.'
              : 'The current screen could not finish rendering. Try opening it again, or return to the landing page.'}
          </p>
          <div className="app-error-boundary__actions">
            <button type="button" onClick={this.retry}>{chunkFailure ? 'Reload latest version' : 'Try again'}</button>
            <button type="button" className="is-secondary" onClick={this.goHome}>Return home</button>
          </div>
          {import.meta.env.DEV && (
            <details>
              <summary>Developer details</summary>
              <pre>{String(error?.stack || error?.message || error)}</pre>
            </details>
          )}
        </div>
      </main>
    );
  }
}

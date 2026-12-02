import { Component } from 'react';

export default class RouteBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="route-message">
        <h1>Page unavailable</h1>
        <p>Reload this page to try again.</p>
        <button className="secondary-button" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </main>
    );
  }
}

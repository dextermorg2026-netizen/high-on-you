import React from "react";

interface Props {
  /** The current address. Moving to another page clears the error. */
  path: string;
  children: React.ReactNode;
}

/** Keeps the header and menu usable when a page fails to load or crashes. */
export class PageErrorBoundary extends React.Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.path !== this.props.path) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display text-text">This page did not load</h1>
        <p className="text-sm text-muted">Check your internet connection, then try again.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="touch-target px-6 py-3 rounded-full bg-pink-deep text-white text-sm font-medium"
        >
          Try again
        </button>
      </div>
    );
  }
}

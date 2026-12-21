import { Component } from 'react';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
          <Card className="w-full max-w-md p-6">
            <h1 className="text-lg font-semibold text-forest-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-ink-secondary">{this.state.errorMessage}</p>
            <div className="mt-5">
              <Button onClick={this.handleReload} variant="primary" size="sm">
                Reload application
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

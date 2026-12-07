import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import './ErrorBoundary.css';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-shell" role="alert">
          <div className="error-boundary-card">
            <div className="error-boundary-card__icon">
              <AlertTriangle size={28} />
            </div>
            <h2>Something went wrong</h2>
            <p>{this.state.errorMessage}</p>
            <button
              type="button"
              className="error-boundary-card__btn"
              onClick={this.handleReload}
            >
              <RotateCw size={15} />
              <span>Reload Storefront</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

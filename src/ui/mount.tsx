import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

/** A page that fails to draw says so, instead of staying blank. */
class Boundary extends Component<{ children: ReactNode }, { error: string }> {
  override state = { error: '' };
  static getDerivedStateFromError(error: unknown) { return { error: error instanceof Error ? error.message : String(error) }; }
  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="w-[340px] max-w-full px-4 py-6">
        <p className="text-base font-semibold">Không mở được trang này</p>
        <p className="mt-1 text-muted">Tải lại tiện ích ở chrome://extensions, rồi tải lại các tab đang mở.</p>
        <p className="mt-2 text-xs wrap-anywhere text-muted">{this.state.error}</p>
      </div>
    );
  }
}

export const mount = (app: ReactNode) => createRoot(document.getElementById('root')!).render(<StrictMode><Boundary>{app}</Boundary></StrictMode>);

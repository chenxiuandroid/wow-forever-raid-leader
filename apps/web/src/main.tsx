import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// 为较旧手机浏览器（iOS Safari < 15.4 / Android WebView < 99 / 微信内置内核）提供 Canvas roundRect 兜底
if (
  typeof CanvasRenderingContext2D !== 'undefined' &&
  typeof CanvasRenderingContext2D.prototype.roundRect !== 'function'
) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | Iterable<number | DOMPointInit>,
  ) {
    const raw =
      typeof radii === 'number'
        ? radii
        : Array.isArray(radii) && typeof radii[0] === 'number'
          ? radii[0]
          : 0;
    const r = Math.max(0, Math.min(raw, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || String(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[WoW-RL RenderError]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            backgroundColor: '#090c10',
            color: '#f5f5f4',
          }}
        >
          <div
            style={{
              maxWidth: '420px',
              width: '100%',
              borderRadius: '14px',
              border: '1px solid rgba(248, 113, 113, 0.55)',
              background: '#141722',
              padding: '20px',
              textAlign: 'center',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 900, color: '#fcd34d' }}>
              ⚠️ 艾泽拉斯传送门出现波动
            </h2>
            <p style={{ marginTop: '10px', fontSize: '12px', color: '#fecaca', wordBreak: 'break-all' }}>
              {this.state.message}
            </p>
            <div style={{ marginTop: '16px', display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: '1px solid #fbbf24',
                  background: '#d97706',
                  color: '#1c1917',
                  fontWeight: 800,
                  fontSize: '13px',
                }}
              >
                刷新重试
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.clear();
                  } catch {
                    // ignore restricted storage
                  }
                  window.location.href = `${window.location.pathname}?fresh=1`;
                }}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: '1px solid #64748b',
                  background: '#1e293b',
                  color: '#e2e8f0',
                  fontWeight: 700,
                  fontSize: '13px',
                }}
              >
                清除旧档重开
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

(window as unknown as { __WOW_RL_MOUNTED__?: boolean }).__WOW_RL_MOUNTED__ = true;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);

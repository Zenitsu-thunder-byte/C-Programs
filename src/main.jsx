import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './styles/base.css';
import './styles/loading-states.css';
import './styles/pwa-reliability.css';
import './styles/native-shell.css';
import App from './App';
import AppErrorBoundary from './components/AppErrorBoundary';
import { isNativeRuntime } from './appMode';
import { initializeFlorivowNativeRuntime } from './native/nativeRuntime';
import { registerFlorivowServiceWorker } from './pwa';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>,
);

const nativeBuild = import.meta.env.VITE_APP_MODE === 'app';
if (isNativeRuntime()) {
  initializeFlorivowNativeRuntime();
} else if (!nativeBuild) {
  registerFlorivowServiceWorker();
}

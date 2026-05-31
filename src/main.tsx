import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/liquid.css';
import { suppressKnownThreeWarnings } from './utils/suppressKnownThreeWarnings';

suppressKnownThreeWarnings();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

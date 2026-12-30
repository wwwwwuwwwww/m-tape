import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { MiniApp } from './components/MiniApp';
import './index.css';

const isMini = new URLSearchParams(window.location.search).get('mini') === '1';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{isMini ? <MiniApp /> : <App />}</React.StrictMode>
);

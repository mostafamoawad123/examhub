import { StrictMode, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './app-v7';

const el = document.getElementById('root') as HTMLElement;
createRoot(el).render(createElement(StrictMode, null, createElement(App)));

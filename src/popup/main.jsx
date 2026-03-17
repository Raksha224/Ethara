import React from 'react';
import { createRoot } from 'react-dom/client';
import { PopupApp } from './popup-app.jsx';
import './popup.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PopupApp />
  </React.StrictMode>
);


/**
 * [FE-03] Purpose: Loads the shared stylesheet and mounts the React application.
 * Related: index.html, App.tsx, index.css.
 */
// [FE-03-S01] Dependencies: Load React mounting, the root application, and shared styles. File: src/main.tsx; related to App.tsx and index.css.
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// [FE-03-S02] Mount point: Attach the root React application to the HTML element declared in index.html. File: src/main.tsx; related to index.html and App.tsx.
createRoot(document.getElementById('root')!).render(<App />);

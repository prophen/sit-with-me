import '@fontsource/mochiy-pop-one/latin-400.css';
import '@fontsource/zen-maru-gothic/latin-500.css';
import '@fontsource/zen-maru-gothic/latin-700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ConvexProvider } from 'convex/react';
import { client } from './live/useShared';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StrictMode>{client ? <ConvexProvider client={client}><App /></ConvexProvider> : <App />}</StrictMode>);

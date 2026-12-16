import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './App';
import { LocaleProvider } from './i18n/LocaleProvider';
import { PrivacyPage } from './pages/PrivacyPage';
import './index.css';

const queryClient = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        {location.pathname === '/privacy' ? <PrivacyPage /> : <App />}
      </LocaleProvider>
    </QueryClientProvider>
  </StrictMode>,
);

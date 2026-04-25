import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App.jsx';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,   // 5 min — don't refetch unnecessarily
      gcTime: 1000 * 60 * 10,      // keep cache 10 min
      retry: (failureCount, error) => {
        // Never retry auth/permission errors — they won't fix themselves
        const msg = error?.message || '';
        if (msg.includes('JWT') || msg.includes('auth') || error?.status === 401 || error?.code === '42501') return false;
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,  // stop spinning when switching tabs
      refetchOnReconnect: true,
    },
    mutations: { retry: 0 },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);

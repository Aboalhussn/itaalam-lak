import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/alexandria/400.css';
import '@fontsource/alexandria/600.css';
import '@fontsource/alexandria/700.css';
import '@fontsource/alexandria/800.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './styles.css';
import { installThemeVars } from './lib/theme';
import { AppProvider } from './lib/store';
import { Loading } from './components/ui';
import App from './App';
import { captureAuthRedirect } from './lib/account';

installThemeVars();
captureAuthRedirect();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider fallback={<Loading />}>
      <App />
    </AppProvider>
  </StrictMode>,
);

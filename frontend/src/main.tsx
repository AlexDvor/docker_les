import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { SignIn } from './components/SignIn';
import { auth } from './services/auth';
import './styles/main.scss';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {auth ? <SignIn manager={auth} /> : <App />}
  </StrictMode>,
);

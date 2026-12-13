import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import ConfigErrorPage from './pages/ConfigErrorPage'
import { AuthProvider } from './context/AuthContext'
import { isSupabaseConfigured } from './lib/supabase'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    ) : (
      <ConfigErrorPage />
    )}
  </StrictMode>,
)

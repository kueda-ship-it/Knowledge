import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { AuthProvider } from './contexts/AuthContext.tsx'
import './index.css'
import SessionGate from './sessionGate/SessionGate'

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <SessionGate>
            <AuthProvider>
                <App />
            </AuthProvider>
        </SessionGate>
    </React.StrictMode>,
)


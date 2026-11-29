import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, hasToken } from '@/stores/AuthContext'
import { ThemeProvider } from '@/stores/ThemeContext'
import PanelLayout from '@/layouts/PanelLayout'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import Projects from '@/pages/Projects'
import ProjectDetail from '@/pages/ProjectDetail'
import Documents from '@/pages/Documents'
import Chat from '@/pages/Chat'
import Providers from '@/pages/Providers'
import TechnicalSettings from '@/pages/TechnicalSettings'
import Evaluation from '@/pages/Evaluation'
import { type ReactNode } from 'react'

function RequireAuth({ children }: { children: ReactNode }) {
  return hasToken() ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<RequireAuth><PanelLayout /></RequireAuth>}>
              <Route index element={<Dashboard />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/providers" element={<Providers />} />
              <Route path="/evaluation" element={<Evaluation />} />
              <Route path="/settings" element={<TechnicalSettings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

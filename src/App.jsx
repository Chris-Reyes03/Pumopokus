import { Navigate, Route, Routes } from 'react-router'
import AppShell from './components/AppShell'
import Account from './pages/Account'
import Home from './pages/Home'
import ResetPassword from './pages/ResetPassword'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="account" element={<Account />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

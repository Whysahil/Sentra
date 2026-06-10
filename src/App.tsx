import { Routes, Route } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { Dashboard } from './pages/Dashboard';
import { ThreatCenter } from './pages/ThreatCenter';
import { ApkShield } from './pages/ApkShield';
import { UrlShield } from './pages/UrlShield';
import { AiAnalyst } from './pages/AiAnalyst';
import { Reports } from './pages/Reports';
import { ThreatAnalytics } from './pages/ThreatAnalytics';
import { Settings } from './pages/Settings';
import { AuthLog } from './pages/components/AuthLog';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<AuthLog />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/threat-center" element={<ThreatCenter />} />
      <Route path="/apk" element={<ApkShield />} />
      <Route path="/url" element={<UrlShield />} />
      <Route path="/ai" element={<AiAnalyst />} />
      <Route path="/analytics" element={<ThreatAnalytics />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/settings" element={<Settings />} />
    </Routes>
  );
}

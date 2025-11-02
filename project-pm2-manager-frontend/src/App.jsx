import { Routes, Route } from "react-router-dom";
import { Box } from "@mui/material";
import DashboardLayout from "./components/layouts/DashboardLayout";
import AuthLayout from "./components/layouts/AuthLayout";
import ApplicationListPage from "./pages/applications/ApplicationListPage";
import SignInPage from "./pages/auth/SignInPage";
import SettingsPage from "./pages/settings/SettingsPage";
import ApplicationDetailPage from "./pages/applications/ApplicationDetailPage";
import SubSystemDetailPage from "./pages/subsystems/SubSystemDetailPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import LogRotatePage from "./pages/log-rotate/LogRotatePage";
import DashboardPage from "./pages/dashboard/DashboardPage"; // Import new page
import ApplicationLogViewerPage from "./pages/applications/ApplicationLogViewerPage";
import ApplicationEnvPage from "./pages/applications/ApplicationEnvPage"; // Import new page

function App() {
  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Routes>
        <Route path="/auth" element={<AuthLayout />}>
          <Route index element={<SignInPage />} />
          <Route path="signin" element={<SignInPage />} />
        </Route>

        <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          
        
          <Route index element={<DashboardPage />} /> {/* New Default */}
          <Route path="dashboard" element={<DashboardPage />} /> {/* Explicit */}
          <Route path="applications" element={<ApplicationListPage />} /> {/* New path */}
          <Route path="applications/:id" element={<ApplicationDetailPage />} />
          <Route path="applications/:id/logs" element={<ApplicationLogViewerPage />} />
          <Route path="applications/:id/env" element={<ApplicationEnvPage />} /> {/* New Route */}
          <Route path="subsystems/:id" element={<SubSystemDetailPage />} />
         
          <Route path="settings" element={<SettingsPage />} />
          <Route path="log-rotate" element={<LogRotatePage />} />
 
        </Route>
      </Routes>
    </Box>
  );
}

export default App;
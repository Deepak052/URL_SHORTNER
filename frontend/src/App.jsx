import { BrowserRouter, Routes, Route } from "react-router-dom";
import { NotificationProvider } from "./context/NotificationContext.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import PasswordPage from "./pages/PasswordPage.jsx";
import InactivePage from "./pages/InactivePage.jsx";
import PreviewPage from "./pages/PreviewPage.jsx";
import BioPage from "./pages/BioPage.jsx";

export default function App() {
  return (
    <NotificationProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/p/:shortCode" element={<PasswordPage />} />
          <Route path="/preview/:shortCode" element={<PreviewPage />} />
          <Route path="/bio/:slug" element={<BioPage />} />
          <Route path="/inactive" element={<InactivePage />} />
          <Route path="*" element={<InactivePage />} />
        </Routes>
      </BrowserRouter>
    </NotificationProvider>
  );
}

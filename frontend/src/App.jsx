import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage.jsx";
import PasswordPage from "./pages/PasswordPage.jsx";
import InactivePage from "./pages/InactivePage.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/p/:shortCode" element={<PasswordPage />} />
        <Route path="/inactive" element={<InactivePage />} />
        <Route path="*" element={<InactivePage />} />
      </Routes>
    </BrowserRouter>
  );
}

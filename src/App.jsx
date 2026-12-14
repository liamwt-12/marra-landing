import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { CSS } from "./styles";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
// Loaded only when visited, so the home page stays as light as before.
const Calculator = lazy(() => import("./pages/Calculator"));
const Agencies = lazy(() => import("./pages/Agencies"));
const Guide = lazy(() => import("./pages/Guide"));

export default function App() {
  return (
    <>
      <style>{CSS}</style>
      <Suspense fallback={<div style={{ minHeight: "100vh", background: "var(--warm-white)" }} />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/agencies" element={<Agencies />} />
        <Route path="/guide" element={<Guide />} />
        {/* /privacy is served as a static file (public/privacy.html) via netlify.toml */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}

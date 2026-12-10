import { Routes, Route } from "react-router-dom";
import { CSS } from "./styles";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Calculator from "./pages/Calculator";
import Agencies from "./pages/Agencies";
import Guide from "./pages/Guide";

export default function App() {
  return (
    <>
      <style>{CSS}</style>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/agencies" element={<Agencies />} />
        <Route path="/guide" element={<Guide />} />
        {/* /privacy is served as a static file (public/privacy.html) via netlify.toml */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

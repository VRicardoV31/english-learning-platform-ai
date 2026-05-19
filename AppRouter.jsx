import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import ExamenUbicacion from "./ExamenUbicacion";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/bot" element={<App />} />
        <Route path="/examen-ubicacion" element={<ExamenUbicacion />} />
      </Routes>
    </BrowserRouter>
  );
}

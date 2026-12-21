import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Optimizer from './pages/Optimizer.jsx';
import Report from './pages/Report.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/optimizer" element={<Optimizer />} />
      <Route path="/report/:publicId" element={<Report />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

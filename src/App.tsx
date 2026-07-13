import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import BatchDetailPage from './pages/BatchDetailPage';
import BatchListPage from './pages/BatchListPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/batches" replace />} />
        <Route path="/batches" element={<BatchListPage />} />
        <Route path="/batches/:batchId" element={<BatchDetailPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

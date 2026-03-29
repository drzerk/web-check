import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import StreamView from "@/pages/StreamView";
import StreamManagement from "@/pages/StreamManagement";
import Recordings from "@/pages/Recordings";
import Notifications from "@/pages/Notifications";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="stream/:streamId" element={<StreamView />} />
            <Route path="manage" element={<StreamManagement />} />
            <Route path="recordings" element={<Recordings />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;

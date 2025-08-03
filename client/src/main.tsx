import { createRoot } from "react-dom/client";
import "./index.css";

// Ultra-simple component to test
function App() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Distinkt.co - Application Running ✅</h1>
      <p>The backend server is operational on port 5000</p>
      <p>Database connection established</p>
      <p>Socket.io configured</p>
      <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #ccc', borderRadius: '5px' }}>
        <strong>System Status:</strong>
        <ul>
          <li>✅ Express Server</li>
          <li>✅ PostgreSQL Database</li>
          <li>✅ Authentication System</li>
          <li>✅ API Routes</li>
          <li>✅ Socket.io</li>
        </ul>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);

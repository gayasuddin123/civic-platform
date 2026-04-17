import { useState } from 'react';
import ChatUI from './components/ChatUI';
import MapView from './components/MapView';
import AdminDashboard from './components/AdminDashboard';

function App() {
  const [view, setView] = useState('chat'); // chat, map, admin

  return (
    <div className="h-screen w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 overflow-hidden">
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">🏙️</span>
              </div>
              <h1 className="text-white text-xl font-bold">Civic Reporter AI</h1>
            </div>
            
            <nav className="flex space-x-2">
              <button
                onClick={() => setView('chat')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === 'chat'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                Report Issue
              </button>
              <button
                onClick={() => setView('map')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === 'map'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                Heatmap
              </button>
              <button
                onClick={() => setView('admin')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  view === 'admin'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                Dashboard
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="h-[calc(100vh-4rem)]">
        {view === 'chat' && <ChatUI />}
        {view === 'map' && <MapView />}
        {view === 'admin' && <AdminDashboard />}
      </main>
    </div>
  );
}

export default App;
import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ChatContainer from './components/Chat/ChatContainer';
import MoodPage from './pages/MoodPage';
import ResourcesPage from './pages/ResourcesPage';
import { useChatStore } from './store/chatStore';
import Navbar from './components/Layout/Navbar';

export default function App() {
  const { isInitialized, initialize } = useChatStore();

  useEffect(() => {
    if (!isInitialized) {
      initialize();
    }
  }, [isInitialized, initialize]);

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-primary-100 to-calm-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <h1 className="text-xl font-semibold text-primary-700">MindMate</h1>
          <p className="text-sm text-primary-500 mt-2">Initializing...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="flex flex-col h-screen bg-white">
        <Navbar />
        <div className="flex-1 overflow-hidden">
          <Routes>
            <Route path="/" element={<ChatContainer />} />
            <Route path="/mood" element={<MoodPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

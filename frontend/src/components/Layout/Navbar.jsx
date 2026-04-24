import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageSquare, Heart, HelpCircle, Settings } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Chat', icon: MessageSquare },
    { path: '/mood', label: 'Mood', icon: Heart },
    { path: '/resources', label: 'Resources', icon: HelpCircle },
  ];

  return (
    <nav className="bg-white border-b border-primary-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-600 to-calm-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <span className="font-bold text-lg text-primary-700">MindMate</span>
          </Link>

          <div className="flex items-center gap-1">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm transition ${
                  location.pathname === path
                    ? 'bg-primary-100 text-primary-700 font-semibold'
                    : 'text-primary-600 hover:bg-primary-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </div>

          <button className="p-2 hover:bg-primary-50 rounded-lg transition">
            <Settings className="w-5 h-5 text-primary-600" />
          </button>
        </div>
      </div>
    </nav>
  );
}

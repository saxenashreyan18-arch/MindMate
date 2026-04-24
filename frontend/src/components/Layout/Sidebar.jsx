import React from 'react';
import { useChatStore } from '../../store/chatStore';
import { Heart, Trash2, Phone } from 'lucide-react';

export default function Sidebar() {
  const { messages, clearMessages } = useChatStore();

  const moodLabels = ['😢 Overwhelmed', '😰 Anxious', '😔 Sad', '😐 Neutral', '😌 Calm', '😊 Happy'];

  return (
    <div className="hidden lg:flex lg:flex-col w-64 bg-primary-50 border-r border-primary-100 p-4">
      {/* Wellbeing Stats */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-primary-700 mb-3">Today's Wellbeing</h3>
        <div className="space-y-2">
          <div className="bg-white rounded-lg p-3 border border-primary-100">
            <p className="text-xs text-primary-500 mb-1">Chat Messages</p>
            <p className="text-2xl font-bold text-primary-700">{messages.length}</p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-primary-100">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500" />
              <p className="text-xs text-primary-500">Mood Check-in</p>
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-primary-200 my-4" />

      {/* Quick Mood Logger */}
      <div className="mb-6">
        <h4 className="text-xs font-semibold text-primary-600 mb-2 uppercase">Quick Mood</h4>
        <div className="grid grid-cols-3 gap-1">
          {moodLabels.map((label, idx) => (
            <button
              key={idx}
              className="text-xl p-2 hover:bg-white rounded transition"
              title={label}
            >
              {label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Daily Tip */}
      <div className="bg-gradient-to-br from-calm-100 to-primary-50 rounded-lg p-3 mb-6">
        <p className="text-xs font-semibold text-calm-700 mb-2">Daily Tip</p>
        <p className="text-xs text-calm-600 leading-relaxed">
          Take 5 minutes today for deep breathing. Inhale for 4, hold for 4, exhale for 4.
        </p>
      </div>

      {/* Crisis Helpline */}
      <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-lg p-3 mb-4 border border-red-100">
        <div className="flex items-center gap-2 mb-2">
          <Phone className="w-4 h-4 text-red-600" />
          <p className="text-xs font-semibold text-red-700">Crisis Support</p>
        </div>
        <p className="text-xs text-red-600 mb-2">Vandrevala Foundation</p>
        <a
          href="tel:1860-2662-345"
          className="block bg-red-600 text-white text-xs font-bold py-2 px-3 rounded text-center hover:bg-red-700 transition"
        >
          1860-2662-345
        </a>
        <p className="text-xs text-red-600 mt-2">Available 24/7</p>
      </div>

      {/* Actions */}
      <div className="flex-1" />
      <button
        onClick={clearMessages}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-primary-700 bg-white border border-primary-200 rounded-lg hover:bg-primary-50 transition"
      >
        <Trash2 className="w-4 h-4" />
        Clear Chat
      </button>
    </div>
  );
}

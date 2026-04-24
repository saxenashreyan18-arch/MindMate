import React from 'react';
import { Heart, TrendingUp } from 'lucide-react';

export default function MoodPage() {
  const moods = [
    { date: 'Today', value: 4, label: 'Calm' },
    { date: 'Yesterday', value: 3, label: 'Neutral' },
    { date: '2 days ago', value: 2, label: 'Anxious' },
  ];

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-primary-700 flex items-center gap-2">
          <Heart className="w-8 h-8 text-red-500" />
          Mood Tracker
        </h1>
        <p className="text-primary-500 mt-1">Track your emotional wellbeing over time</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 border border-primary-100 shadow-sm">
          <p className="text-sm text-primary-500 mb-1">This Week's Average</p>
          <p className="text-3xl font-bold text-primary-700">3.2</p>
          <p className="text-xs text-primary-400 mt-1">Slightly improving</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-primary-100 shadow-sm">
          <p className="text-sm text-primary-500 mb-1">Entries This Month</p>
          <p className="text-3xl font-bold text-primary-700">12</p>
          <p className="text-xs text-primary-400 mt-1">Keep tracking!</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-primary-100 shadow-sm">
          <p className="text-sm text-primary-500 mb-1">Current Mood</p>
          <p className="text-3xl font-bold text-primary-700">😌</p>
          <p className="text-xs text-primary-400 mt-1">Feeling calm</p>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 border border-primary-100 shadow-sm">
        <h2 className="text-lg font-semibold text-primary-700 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          Recent Entries
        </h2>

        <div className="space-y-3">
          {moods.map((mood, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 bg-primary-50 rounded-lg">
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {['😢', '😰', '😔', '😐', '😌', '😊'][mood.value]}
                </span>
                <div>
                  <p className="font-medium text-primary-700 text-sm">{mood.label}</p>
                  <p className="text-xs text-primary-500">{mood.date}</p>
                </div>
              </div>
              <div className="w-24 h-2 bg-primary-100 rounded-full">
                <div
                  className="h-full bg-primary-600 rounded-full"
                  style={{ width: `${(mood.value / 5) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

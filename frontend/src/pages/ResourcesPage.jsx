import React from 'react';
import { HelpCircle, Phone, BookOpen, AlertCircle } from 'lucide-react';

export default function ResourcesPage() {
  const helplines = [
    {
      name: 'Vandrevala Foundation',
      phone: '1860-2662-345',
      hours: '24/7',
      description: 'Mental health support hotline',
      type: 'crisis',
    },
    {
      name: 'iCall - Youth Helpline',
      phone: '9152987821',
      hours: 'Mon-Sat 8am-10pm',
      description: 'Young people in crisis',
      type: 'support',
    },
    {
      name: 'Emergency',
      phone: '112',
      hours: '24/7',
      description: 'Immediate emergency assistance',
      type: 'crisis',
    },
  ];

  const articles = [
    { title: 'Understanding Anxiety', category: 'anxiety' },
    { title: 'Exam Stress Management', category: 'exam' },
    { title: 'Sleep Hygiene Tips', category: 'sleep' },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-primary-700 flex items-center gap-2">
          <HelpCircle className="w-8 h-8" />
          Resources
        </h1>
        <p className="text-primary-500 mt-1">Find help and support resources</p>
      </div>

      {/* Crisis Helplines */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-primary-700 mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600" />
          Crisis Helplines
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {helplines.map((hl, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-lg border ${
                hl.type === 'crisis'
                  ? 'bg-red-50 border-red-200'
                  : 'bg-blue-50 border-blue-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <Phone
                  className={`w-5 h-5 ${
                    hl.type === 'crisis' ? 'text-red-600' : 'text-blue-600'
                  } flex-shrink-0 mt-1`}
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-sm text-gray-800">{hl.name}</h3>
                  <p className="text-xs text-gray-600 mb-2">{hl.description}</p>
                  <a
                    href={`tel:${hl.phone}`}
                    className={`text-sm font-bold ${
                      hl.type === 'crisis' ? 'text-red-600' : 'text-blue-600'
                    }`}
                  >
                    {hl.phone}
                  </a>
                  <p className="text-xs text-gray-500 mt-1">{hl.hours}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Articles */}
      <div>
        <h2 className="text-xl font-semibold text-primary-700 mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          Wellness Articles
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {articles.map((article, idx) => (
            <div
              key={idx}
              className="p-4 bg-white rounded-lg border border-primary-100 hover:shadow-md transition cursor-pointer"
            >
              <h3 className="font-semibold text-primary-700 text-sm mb-2">
                {article.title}
              </h3>
              <p className="text-xs text-primary-500 mb-3 capitalize">{article.category}</p>
              <button className="text-xs text-primary-600 font-medium hover:text-primary-700">
                Read More →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <p className="text-xs text-amber-800">
          <strong>Important:</strong> MindMate is an AI companion and not a replacement for
          professional mental health treatment. If you're in crisis or having thoughts of self-harm,
          please contact emergency services or a crisis helpline immediately.
        </p>
      </div>
    </div>
  );
}

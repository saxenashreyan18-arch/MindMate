import React, { useState } from 'react';
import { Send, Loader } from 'lucide-react';

export default function InputBar({ onSend, isLoading }) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSend(text);
      setText('');
    }
  };

  const quickPrompts = [
    'I feel anxious',
    'Exam stress',
    'Can\'t sleep',
    'I feel lonely',
  ];

  return (
    <div className="border-t border-primary-100 bg-white p-4">
      {text === '' && (
        <div className="mb-3 flex gap-2 flex-wrap">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              onClick={() => {
                onSend(prompt);
              }}
              className="px-3 py-1 text-xs bg-primary-50 text-primary-600 rounded-full hover:bg-primary-100 transition"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder="Share your thoughts... (Shift+Enter for new line)"
          className="flex-1 resize-none border border-primary-200 rounded-lg p-3 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          rows="3"
          maxLength="500"
          disabled={isLoading}
        />

        <button
          type="submit"
          disabled={isLoading || !text.trim()}
          className="bg-primary-600 text-white rounded-lg p-3 hover:bg-primary-700 disabled:bg-primary-300 disabled:cursor-not-allowed transition"
        >
          {isLoading ? (
            <Loader className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </form>

      <p className="text-xs text-primary-400 mt-2">
        {text.length}/500 • Remember: I'm an AI, not a therapist
      </p>
    </div>
  );
}

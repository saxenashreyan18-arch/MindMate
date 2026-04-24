import React from 'react';

export default function Message({ message }) {
  const isUser = message.role === 'user';
  const isStreaming = message.streaming;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg p-3 rounded-lg ${
          isUser
            ? 'bg-primary-600 text-white rounded-br-none'
            : 'bg-white text-primary-700 shadow-sm rounded-bl-none border border-primary-100'
        }`}
      >
        <p className="text-sm leading-relaxed">{message.content}</p>
        {isStreaming && <span className="animate-pulse ml-1">...</span>}
      </div>
    </div>
  );
}

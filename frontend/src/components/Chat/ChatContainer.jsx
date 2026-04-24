import React, { useEffect, useRef } from 'react';
import { useChatStore } from '../../store/chatStore';
import Message from './Message';
import InputBar from './InputBar';
import RiskBanner from './RiskBanner';
import Sidebar from '../Layout/Sidebar';

export default function ChatContainer() {
  const { messages, isLoading, sendMessage, riskLevel, helplines } = useChatStore();
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (text) => {
    if (!text.trim()) return;

    try {
      // Send message and get response
      await sendMessage(text);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  return (
    <div className="flex h-full bg-gradient-to-br from-primary-50 to-calm-50">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Risk Banner */}
        {riskLevel === 'high' && <RiskBanner level="high" helplines={helplines} />}
        {riskLevel === 'medium' && <RiskBanner level="medium" helplines={helplines} />}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full text-center">
              <div>
                <h2 className="text-2xl font-bold text-primary-600 mb-2">
                  Welcome to MindMate
                </h2>
                <p className="text-primary-500 max-w-sm">
                  I'm here to listen and support you. Feel free to share what's on your mind.
                </p>
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <Message key={msg.id || idx} message={msg} />
          ))}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <InputBar onSend={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
}

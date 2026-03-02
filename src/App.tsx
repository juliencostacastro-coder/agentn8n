import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2 } from 'lucide-react';

const N8N_WEBHOOK_URL = 'https://n8n.srv1440164.hstgr.cloud/webhook/6cdece4b-a776-4051-bd02-f0c195d1b712/chat';

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'ai';
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input.trim(),
      sender: 'user',
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ chatInput: userMessage.text }),
      });

      if (!response.ok) {
        throw new Error('Erreur réseau');
      }

      const contentType = response.headers.get('content-type');
      let aiText = '';
      
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        // Handle common n8n response structures
        if (typeof data === 'string') {
          aiText = data;
        } else if (data.output) {
          aiText = data.output;
        } else if (data.text) {
          aiText = data.text;
        } else if (data.message) {
          aiText = data.message;
        } else if (Array.isArray(data) && data.length > 0 && data[0].output) {
          aiText = data[0].output;
        } else {
          aiText = JSON.stringify(data, null, 2);
        }
      } else {
        aiText = await response.text();
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiText,
        sender: 'ai',
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Erreur:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Désolé, une erreur s'est produite lors de la communication avec l'assistant. Vérifiez que le webhook n8n est actif et qu'il accepte les requêtes CORS (Respond to Options).",
        sender: 'ai',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans">
      {/* Header */}
      <header className="bg-white shadow-sm py-4 px-6 flex items-center justify-center border-b border-slate-200 sticky top-0 z-10">
        <Bot className="w-6 h-6 text-indigo-600 mr-2" />
        <h1 className="text-xl font-semibold text-slate-800">Assistant IA</h1>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 w-full max-w-3xl mx-auto flex flex-col">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 my-auto">
            <div className="bg-indigo-50 p-4 rounded-full mb-4">
              <Bot className="w-12 h-12 text-indigo-400" />
            </div>
            <p className="text-lg font-medium text-slate-600">Bonjour !</p>
            <p className="text-sm mt-1">Comment puis-je vous aider aujourd'hui ?</p>
          </div>
        ) : (
          <div className="space-y-6 flex-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`flex max-w-[85%] sm:max-w-[75%] ${
                    msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center mt-1 ${
                      msg.sender === 'user' ? 'bg-indigo-100 ml-3' : 'bg-slate-200 mr-3'
                    }`}
                  >
                    {msg.sender === 'user' ? (
                      <User className="w-5 h-5 text-indigo-600" />
                    ) : (
                      <Bot className="w-5 h-5 text-slate-600" />
                    )}
                  </div>
                  <div
                    className={`px-4 py-3 rounded-2xl ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed text-[15px]">{msg.text}</p>
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex max-w-[85%] sm:max-w-[75%] flex-row">
                  <div className="flex-shrink-0 h-8 w-8 rounded-full bg-slate-200 mr-3 flex items-center justify-center mt-1">
                    <Bot className="w-5 h-5 text-slate-600" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-slate-500 rounded-tl-sm shadow-sm flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                    <span className="text-sm font-medium">L'IA réfléchit...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} className="h-1" />
          </div>
        )}
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t border-slate-200 p-4 sm:p-6 shrink-0">
        <div className="max-w-3xl mx-auto flex items-end space-x-3">
          <div className="flex-1 bg-slate-100 rounded-2xl border border-transparent focus-within:border-indigo-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-50 transition-all shadow-sm">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Écrivez votre message..."
              className="w-full max-h-32 bg-transparent border-none focus:ring-0 resize-none py-3 px-4 text-slate-800 placeholder-slate-400 outline-none"
              rows={1}
              style={{ minHeight: '48px' }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white rounded-full p-3 transition-colors flex items-center justify-center h-12 w-12 shadow-sm"
            aria-label="Envoyer le message"
          >
            <Send className="w-5 h-5 ml-0.5" />
          </button>
        </div>
        <div className="max-w-3xl mx-auto mt-2 text-center">
          <p className="text-xs text-slate-400">Connecté au webhook n8n</p>
        </div>
      </footer>
    </div>
  );
}

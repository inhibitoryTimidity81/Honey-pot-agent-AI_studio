import React, { useRef, useEffect } from 'react';
import { Message } from '../types';
import { User, Bot, AlertTriangle, Send, Zap, Link } from 'lucide-react';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isProcessing: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, onSendMessage, isProcessing }) => {
  const [inputText, setInputText] = React.useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && !isProcessing) {
      onSendMessage(inputText);
      setInputText('');
    }
  };

  const handleSimulateScam = () => {
    setInputText("Dear user your electricity will be disconnected tonight. Call 9876543210 immediately to pay pending bill.");
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm z-10">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Scam Simulation Channel</h1>
          <p className="text-xs text-slate-500">Protocol: SMS/WhatsApp Bridge • Region: IN</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleSimulateScam}
            className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded border border-slate-300 transition-colors flex items-center gap-1"
            title="Auto-fill a scam message"
          >
            <Zap className="w-3 h-3" /> Preset Scam
          </button>
          <div className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded border border-yellow-200">
            User acts as Scammer
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-100">
        {messages.length === 0 && (
          <div className="text-center mt-20 text-slate-400">
            <p className="mb-2">Evaluation Flow Ready.</p>
            <p className="text-sm">1. Platform sends suspected message</p>
            <p className="text-sm">2. System analyzes intent</p>
            <p className="text-sm">3. Agent Ram Lal activates only on threat</p>
          </div>
        )}
        
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex w-full ${msg.sender === 'system' ? 'justify-center' : msg.sender === 'scammer' ? 'justify-end' : 'justify-start'}`}
          >
            {/* System Message */}
            {msg.sender === 'system' && (
              <div className="bg-slate-200 text-slate-600 text-xs px-3 py-1 rounded-full flex items-center gap-1 my-2 border border-slate-300">
                <AlertTriangle className="w-3 h-3 text-slate-500" /> {msg.text}
              </div>
            )}

            {/* Chat Message */}
            {msg.sender !== 'system' && (
              <div className={`flex max-w-[80%] ${msg.sender === 'scammer' ? 'flex-row-reverse' : 'flex-row'} items-end gap-2`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.sender === 'scammer' ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white'}`}>
                  {msg.sender === 'scammer' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                
                <div className={`flex flex-col ${msg.sender === 'scammer' ? 'items-end' : 'items-start'}`}>
                  {msg.sender === 'scammer' && <span className="text-[10px] text-slate-400 mb-1">Incoming Message (Suspected Scammer)</span>}
                  {msg.sender === 'agent' && <span className="text-[10px] text-emerald-600 font-medium mb-1 flex items-center gap-1">✨ AI Agent (Ram Lal)</span>}
                  
                  <div className={`px-4 py-3 rounded-2xl text-sm shadow-sm flex flex-col gap-2 ${
                    msg.sender === 'scammer' 
                      ? 'bg-white text-slate-800 rounded-tr-none border border-slate-200' 
                      : 'bg-emerald-600 text-white rounded-tl-none'
                  }`}>
                    {msg.imageUrl && (
                        <div className="rounded-lg overflow-hidden border border-white/20 mb-1">
                            <img src={msg.imageUrl} alt="Generated Proof" className="max-w-[200px] h-auto object-cover" />
                        </div>
                    )}
                    {msg.text}
                    
                    {/* Render Grounding Sources if any */}
                    {msg.groundingSources && msg.groundingSources.length > 0 && (
                       <div className="mt-2 pt-2 border-t border-white/20">
                          <p className="text-[10px] opacity-80 mb-1">Fact Check Sources:</p>
                          <div className="flex flex-wrap gap-1">
                             {msg.groundingSources.map((source, idx) => (
                                <a 
                                  key={idx} 
                                  href={source.uri} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded-full flex items-center gap-1 transition-colors truncate max-w-[150px]"
                                >
                                  <Link className="w-2 h-2" /> {source.title || 'Source'}
                                </a>
                             ))}
                          </div>
                       </div>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
              </div>
            )}
          </div>
        ))}
        {isProcessing && (
          <div className="flex justify-start w-full">
             <div className="flex items-end gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-600/20 flex items-center justify-center shrink-0">
                  <div className="w-2 h-2 bg-emerald-600 rounded-full animate-bounce"></div>
                </div>
                <div className="text-xs text-slate-400 italic">Ram Lal is thinking...</div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 bg-white border-t">
        <div className="relative flex items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message as the scammer..."
            className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-3 pr-12 shadow-sm"
            disabled={isProcessing}
          />
          <button 
            type="submit" 
            disabled={!inputText.trim() || isProcessing}
            className="absolute right-2 p-2 text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-2">
          Agentic Honey-Pot Simulator • Problem Statement 2
        </p>
      </form>
    </div>
  );
};

export default ChatInterface;
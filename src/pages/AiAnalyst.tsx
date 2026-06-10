import { useState, useRef, useEffect } from 'react';
import { Terminal, CornerDownLeft, CircleCheckBig, Server, MessageSquare } from 'lucide-react';
import { Layout } from '../components/Layout';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function AiAnalyst() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Sentra Intelligence Assistant ready. Provide security payload, log slice, or configuration snippet for inspection.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input })
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.reply
      }]);
    } catch(e) {
      console.error(e);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <Layout>
      <div className="h-[calc(100vh-8rem)] flex flex-col bg-[#0B1220] rounded-xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="bg-[#111827] px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-[#0B1220] p-1.5 rounded-md border border-slate-800">
              <Terminal className="text-slate-300 w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-200 uppercase tracking-widest">Intelligence Assistant</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                 <p className="text-[10px] text-slate-500 font-medium tracking-widest uppercase font-mono">Engine Online</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#0B1220]">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`flex-shrink-0 w-6 h-6 mt-1 flex items-center justify-center ${
                  msg.role === 'user' ? 'ml-3' : 'mr-3'
                }`}>
                  {msg.role === 'user' ? <MessageSquare className="w-4 h-4 text-slate-500" /> : <Server className="w-4 h-4 text-blue-500" />}
                </div>
                <div className={`px-4 py-3 rounded-lg text-sm font-mono ${
                  msg.role === 'user'
                    ? 'bg-[#111827] text-slate-300 border border-slate-800'
                    : 'bg-transparent text-slate-300'
                }`}>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex">
                <div className="flex-shrink-0 w-6 h-6 mt-1 mr-3 flex items-center justify-center">
                  <Server className="w-4 h-4 text-blue-500" />
                </div>
                <div className="px-4 py-3 flex items-center space-x-1.5">
                  <div className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-pulse" />
                  <div className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-pulse delay-150" />
                  <div className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-pulse delay-300" />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-[#0B1220] border-t border-slate-800">
          <div className="relative">
             <textarea
               value={input}
               onChange={(e) => setInput(e.target.value)}
               onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                     e.preventDefault();
                     handleSubmit();
                  }
               }}
               placeholder="> Input analysis payload..."
               className="w-full bg-[#111827] border border-slate-800 rounded-lg pl-4 pr-12 py-3.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition-colors resize-none min-h-[52px] max-h-[120px]"
               rows={1}
             />
             <div className="absolute right-3 bottom-3">
               <button
                 disabled={!input.trim() || isTyping}
                 onClick={() => handleSubmit()}
                 className="p-1.5 bg-blue-600 text-white rounded hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
               >
                 <CornerDownLeft className="w-3.5 h-3.5" />
               </button>
             </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between px-1">
             <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
               <CircleCheckBig className="w-3.5 h-3.5 text-slate-600" />
               <span className="font-mono text-[10px]">E2E ENCRYPTED QUERY</span>
             </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n';

interface ChatMessage {
  id: string;
  user: string;
  text: string;
  ts: number;
}

interface ChatRoomProps {
  marketId: string;
}

const NAMES = ['Trader_A', 'Whale88', 'degen_king', '0xAlpha', 'MarketMaker'];

function getRandomName() {
  return NAMES[Math.floor(Math.random() * NAMES.length)];
}

export function ChatRoom({ marketId }: ChatRoomProps) {
  const t = useT();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [username] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('chat_username');
      if (saved) return saved;
      const name = getRandomName() + '_' + Math.floor(Math.random() * 1000);
      localStorage.setItem('chat_username', name);
      return name;
    }
    return 'Anonymous';
  });
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const channel = `chat:${marketId}`;

  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4001';
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ action: 'subscribe', channel }));
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === 'chat:message' && msg.data) {
          setMessages((prev) => [...prev.slice(-99), msg.data]);
        }
      } catch {}
    };

    return () => {
      ws.close();
    };
  }, [channel]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    const text = input.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({
      action: 'chat',
      channel,
      user: username,
      text,
    }));
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div className="rounded-xl border border-surface-3 bg-surface-1 flex flex-col h-[360px]">
      <div className="px-3 py-2 border-b border-surface-3 flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-200">{t.chatRoom.title}</span>
        <span className="text-xs text-zinc-500">{t.chatRoom.messages.replace('{n}', String(messages.length))}</span>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-xs text-zinc-600">
            {t.chatRoom.empty}
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="flex items-start gap-2">
            <div className="shrink-0 w-6 h-6 rounded-full bg-brand-600/30 flex items-center justify-center text-[10px] text-brand-400 font-bold">
              {msg.user[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2">
                <span className={cn(
                  'text-xs font-medium truncate',
                  msg.user === username ? 'text-brand-400' : 'text-zinc-300'
                )}>{msg.user}</span>
                <span className="text-[10px] text-zinc-600 shrink-0">{formatTime(msg.ts)}</span>
              </div>
              <p className="text-xs text-zinc-400 break-words">{msg.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="px-3 py-2 border-t border-surface-3 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t.chatRoom.placeholder}
          className="flex-1 rounded-lg border border-surface-3 bg-surface-2 px-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-brand-500"
        />
        <button
          onClick={send}
          disabled={!input.trim()}
          className="rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs text-white hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

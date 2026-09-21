'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useI18n } from '@/i18n';

interface SubscribePopupProps {
  delay?: number;
}

export function SubscribePopup({ delay = 5000 }: SubscribePopupProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const copy = useMemo(() => {
    const idx = Math.floor(Math.random() * t.subscribe.copies.length);
    return t.subscribe.copies[idx];
  }, [t]);

  useEffect(() => {
    const dismissed = localStorage.getItem('polyhub_popup_dismissed');
    if (dismissed) {
      const dismissedDate = new Date(parseInt(dismissed)).toDateString();
      const today = new Date().toDateString();
      if (dismissedDate === today) return; // 当天已关闭，不再弹
    }
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const handleDismiss = () => {
    setVisible(false);
    localStorage.setItem('polyhub_popup_dismissed', Date.now().toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !agreed) return;
    console.log('[Subscribe]', { email, name, copy: copy.title });
    setSubmitted(true);
    setTimeout(() => {
      setVisible(false);
      localStorage.setItem('polyhub_popup_dismissed', Date.now().toString());
    }, 2000);
  };

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* 遮罩 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm"
            onClick={handleDismiss}
          />

          {/* 弹窗 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          >
            <div className="relative w-full max-w-[640px] rounded-2xl overflow-hidden shadow-2xl shadow-brand-500/10">
              {/* 关闭按钮 */}
              <button
                onClick={handleDismiss}
                className="absolute top-4 right-4 z-10 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex flex-col md:flex-row">
                {/* 左侧 — 深色品牌区 */}
                <div className="bg-gradient-to-br from-surface-0 via-surface-1 to-brand-600/20 p-8 md:w-[280px] flex flex-col justify-center border-r border-surface-3">
                  {/* 标题 */}
                  <h2 className="text-3xl font-bold text-zinc-100 leading-tight whitespace-pre-line mb-6">
                    {copy.title}
                  </h2>

                  {/* 三段正文 */}
                  <div className="space-y-3 mb-6">
                    <p className="text-sm text-zinc-400 leading-relaxed">{copy.p1}</p>
                    <p className="text-sm text-zinc-400 leading-relaxed">{copy.p2}</p>
                    <p className="text-sm text-zinc-300 leading-relaxed font-medium">{copy.p3}</p>
                  </div>

                  {/* 结尾语 + slogan */}
                  <div className="border-t border-surface-3 pt-4">
                    <p className="text-sm text-zinc-300 leading-relaxed mb-3">
                      {copy.closing}
                    </p>
                    <p className="text-xs font-semibold tracking-wider text-brand-400">
                      Smart. Faster. Together.
                    </p>
                  </div>
                </div>

                {/* 右侧 — 表单区 */}
                <div className="bg-surface-0 p-8 flex-1">
                  {submitted ? (
                    <div className="flex flex-col items-center justify-center h-full py-8">
                      <div className="text-4xl mb-4">🎉</div>
                      <h3 className="text-lg font-bold text-zinc-100 mb-2">{t.subscribe.welcomeTitle}</h3>
                      <p className="text-sm text-zinc-400 text-center">{t.subscribe.welcomeDesc}</p>
                      <p className="text-xs text-brand-400 mt-3 font-medium tracking-wider">Smart. Faster. Together.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <h3 className="text-base font-semibold text-zinc-200 mb-2">
                        {t.subscribe.cta}
                      </h3>

                      <input
                        type="email"
                        placeholder={t.subscribe.emailPlaceholder}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full rounded-lg border border-surface-3 bg-surface-1 px-4 py-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-brand-500 transition-colors"
                      />
                      <input
                        type="text"
                        placeholder={t.subscribe.namePlaceholder}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-surface-3 bg-surface-1 px-4 py-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-brand-500 transition-colors"
                      />

                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(e) => setAgreed(e.target.checked)}
                          className="h-4 w-4 mt-0.5 rounded border-surface-3 bg-surface-1 text-brand-600 focus:ring-brand-500"
                        />
                        <span className="text-xs text-zinc-400 leading-relaxed">{t.subscribe.agree}</span>
                      </label>

                      <button
                        type="submit"
                        disabled={!email || !agreed}
                        className="w-full rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 text-sm transition-colors"
                      >
                        {t.subscribe.submitBtn}
                      </button>

                      <p className="text-center text-xs text-zinc-600">
                        {t.subscribe.noSpam}
                      </p>
                    </form>
                  )}
                </div>
              </div>

              {/* 底部关闭 */}
              <div className="bg-surface-0 border-t border-surface-3 px-8 py-3 text-right">
                <button
                  onClick={handleDismiss}
                  className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {t.subscribe.dismiss}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

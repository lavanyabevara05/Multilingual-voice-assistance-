import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  Square,
  Sparkles,
  Globe,
  LifeBuoy,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { SUPPORTED_LANGUAGES } from '../utils/languages';
import { UI_TRANSLATIONS } from '../data/translations';
import { DEMO_AI_RESPONSES, EXAMPLE_QUESTIONS } from '../data/demoData';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { speakWithBrowserTTS } from '../services/voiceService';
import { useDemoState } from '../context/DemoStateContext';

function matchDemoResponse(question, langCode) {
  const normalized = question.toLowerCase();
  const hit = DEMO_AI_RESPONSES.find((entry) =>
    entry.keywords.some((kw) => normalized.includes(kw.toLowerCase()))
  );

  if (hit) {
    return {
      text: hit.replies[langCode] || hit.replies.en,
      category: hit.category,
      needsEscalation: false,
    };
  }

  const fallbackReplies = {
    en: 'DEMO RESPONSE: I could not find verified 2027 details for this specific question in the frontend demo knowledge base. You can escalate this query to our Human Helpdesk below so a trained volunteer can assist you.',
    te: 'డెమో సమాధానం: ఈ ప్రత్యేక ప్రశ్నకు సంబంధించిన ధృవీకరించబడిన 2027 వివరాలు ప్రస్తుతం డెమో డేటాలో లేవు. మీరు దిగువ ఉన్న హ్యూమన్ హెల్ప్‌డెస్క్ బటన్‌ను నొక్కి వాలంటీర్ సహాయం పొందవచ్చు.',
    hi: 'डेमो उत्तर: इस विशेष प्रश्न के लिए प्रमाणित 2027 विवरण अभी फ्रंटएंड डेमो डेटाबेस में उपलब्ध नहीं हैं। आप नीचे दिए गए बटन से इसे मानव हेल्पडेस्क स्वयंसेवक को भेज सकते हैं।',
  };

  return {
    text: fallbackReplies[langCode] || fallbackReplies.en,
    category: 'General Inquiry',
    needsEscalation: true,
  };
}

export default function VoiceAssistant() {
  const { language, setLanguage, languageMeta } = useLanguage();
  const t = (UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en).assistant;
  const examples = EXAMPLE_QUESTIONS[language] || EXAMPLE_QUESTIONS.en;
  const { addHelpdeskRequest } = useDemoState();

  const [mode, setMode] = useState('voice');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: t.welcomeMsg,
      language,
      needsEscalation: false,
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [playingId, setPlayingId] = useState(null);
  const [audioNote, setAudioNote] = useState('');
  const [escalatedIds, setEscalatedIds] = useState({});

  const chatEndRef = useRef(null);
  const { isSupported, isListening, error: micError, startListening, stopListening } =
    useSpeechRecognition(languageMeta.speechCode);

  // Update welcome greeting if user switches language before sending a message
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: t.welcomeMsg, language } : m))
    );
  }, [language, t.welcomeMsg]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isThinking]);

  const sendQuestion = (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || isThinking) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'pilgrim',
      text: trimmed,
      language,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    // Simulate realistic frontend response delay (ready to swap for API call)
    setTimeout(() => {
      const reply = matchDemoResponse(trimmed, language);
      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: reply.text,
        language,
        category: reply.category,
        needsEscalation: reply.needsEscalation,
        originalQuestion: trimmed,
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsThinking(false);
    }, 450);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening((transcript) => {
      setInput(transcript);
      sendQuestion(transcript);
    });
  };

  const handleSpeakText = (msgId, text, langCode) => {
    setAudioNote('');
    if (playingId === msgId) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setPlayingId(null);
      return;
    }

    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === langCode) || languageMeta;
    const res = speakWithBrowserTTS(text, langObj.speechCode);
    if (!res.supported) {
      setAudioNote('Text-to-speech playback is not supported in this browser.');
      return;
    }

    setPlayingId(msgId);
    const estimatedMs = Math.min(12000, Math.max(2500, text.length * 55));
    setTimeout(() => {
      setPlayingId((curr) => (curr === msgId ? null : curr));
    }, estimatedMs);
  };

  const handleEscalateToHelpdesk = (msg) => {
    if (escalatedIds[msg.id]) return;
    const created = addHelpdeskRequest({
      pilgrimName: 'Website Pilgrim',
      question: msg.originalQuestion || msg.text,
      category: msg.category || 'General Inquiry',
      language: languageMeta.name,
      channel: 'Website',
    });
    setEscalatedIds((prev) => ({ ...prev, [msg.id]: created.id }));
  };

  return (
    <section className="festival-pattern py-8 sm:py-12">
      <div className="page-container">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Header Banner */}
          <div className="text-center space-y-2">
            <h1 className="font-display text-3xl font-bold text-indigo-950 sm:text-4xl">
              {t.title}
            </h1>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {t.subtitle}
            </p>
          </div>

          {/* Main Reference-2 Inspired Centered Assistant Card */}
          <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-white/95 shadow-soft backdrop-blur-sm">
            {/* Top Bar: Voice / Text Mode + Language Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 bg-gradient-to-r from-[#5b7bf5] via-[#6d5ce8] to-[#ec4899] px-4 py-3.5 text-white sm:px-6">
              <div className="inline-flex rounded-full border border-white/25 bg-white/15 p-1 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setMode('voice')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                    mode === 'voice'
                      ? 'bg-pink-500 text-white shadow-sm'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  Voice
                </button>
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                    mode === 'text'
                      ? 'bg-white text-indigo-950 shadow-sm'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Text
                </button>
              </div>

              {/* Active Language Indicator & Switcher */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30">
                  <Globe className="h-3.5 w-3.5 text-pink-100" />
                  {t.activeLangLabel}: <strong>{languageMeta.nativeName}</strong>
                </span>
                <div className="inline-flex rounded-full border border-white/25 bg-white/15 p-0.5">
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                        lang.code === language
                          ? 'bg-white text-indigo-950 shadow-sm'
                          : 'text-white/90 hover:bg-white/20'
                      }`}
                    >
                      {lang.nativeName}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Large Tactile Voice Control Panel (Reference 2 Focal Hub) */}
            <div className="border-b border-indigo-100 bg-gradient-to-br from-[#eef4ff] via-[#f7f5ff] to-[#ffeef9] px-4 py-6 text-center sm:px-8">
              {mode === 'voice' && (
                <div className="mx-auto mb-6 flex max-w-xl flex-col items-center">
                {/* Large Microphone Button with Listening Animation */}
                <div className="relative flex items-center justify-center">
                  {isListening && (
                    <>
                      <span
                        className="animate-pulse-ring absolute h-28 w-28 rounded-full bg-pink-500/35"
                        aria-hidden="true"
                      />
                      <span
                        className="animate-pulse-ring absolute h-24 w-24 rounded-full bg-blue-400/30"
                        style={{ animationDelay: '0.4s' }}
                        aria-hidden="true"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleMicToggle}
                    aria-label={isListening ? t.micListening : t.micStart}
                    className={`relative flex h-20 w-20 items-center justify-center rounded-full shadow-lg shadow-pink-500/25 transition-all duration-200 focus:ring-4 focus:ring-pink-200 sm:h-24 sm:w-24 ${
                      isListening
                        ? 'scale-105 bg-gradient-to-br from-rose-600 via-pink-600 to-indigo-600 text-white'
                        : 'bg-gradient-to-br from-blue-500 via-indigo-500 to-pink-500 text-white hover:scale-105'
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="h-9 w-9" />
                    ) : (
                      <Mic className="h-9 w-9" />
                    )}
                  </button>
                </div>

                {/* Equalizer Bars when Listening */}
                {isListening && (
                  <div className="mt-4 flex h-8 items-center justify-center gap-1.5" aria-hidden="true">
                    {['h-4', 'h-7', 'h-8', 'h-5', 'h-8', 'h-6', 'h-4'].map((h, i) => (
                      <span
                        key={i}
                        style={{ animationDelay: `${i * 110}ms` }}
                        className={`animate-voice-bar w-1.5 rounded-full bg-pink-500 ${h}`}
                      />
                    ))}
                  </div>
                )}

                <p className="mt-3 text-sm font-bold text-indigo-950">
                  {isListening ? t.micListening : t.micStart}
                </p>
                <p className="text-xs text-stone-500">{t.micHint}</p>

                {!isSupported && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
                    <span>{t.micUnsupported}</span>
                  </div>
                )}

                {micError && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
                    <span>{micError}</span>
                  </div>
                )}
                </div>
              )}

              {/* Example Question Pills */}
              <div>
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                  {t.examplesTitle}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {examples.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      disabled={isThinking}
                      className="rounded-full border border-sandstone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-sm transition-all hover:border-saffron-400 hover:bg-saffron-50 hover:text-saffron-800 disabled:opacity-50 sm:text-sm"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Chat Conversation Stream */}
            <div className="max-h-[420px] min-h-[280px] space-y-4 overflow-y-auto bg-sandstone-50/40 p-4 sm:p-6">
              {messages.map((msg) => {
                const isUser = msg.sender === 'pilgrim';
                const isPlaying = playingId === msg.id;
                const escalatedTicketId = escalatedIds[msg.id];

                return (
                  <div
                    key={msg.id}
                    className={`animate-fade-up flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3.5 shadow-sm sm:max-w-[80%] ${
                        isUser
                          ? 'rounded-br-sm bg-gradient-to-br from-indigo-600 via-blue-600 to-pink-500 text-white'
                          : 'rounded-tl-sm border border-indigo-100 bg-white text-indigo-950'
                      }`}
                    >
                      {!isUser && (
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-saffron-700">
                            PUSHKARA MITRA
                          </span>
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            DEMO
                          </span>
                        </div>
                      )}

                      <p className="text-sm leading-relaxed sm:text-[15px]">{msg.text}</p>

                      {!isUser && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sandstone-100 pt-2.5">
                          <button
                            type="button"
                            onClick={() => handleSpeakText(msg.id, msg.text, msg.language)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              isPlaying
                                ? 'border-saffron-300 bg-saffron-50 text-saffron-800'
                                : 'border-sandstone-200 bg-sandstone-50 text-stone-700 hover:bg-deepteal-50 hover:text-deepteal-800'
                            }`}
                          >
                            {isPlaying ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>{t.stopAudioBtn}</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5 text-deepteal-700" />
                                <span>{t.listenBtn}</span>
                              </>
                            )}
                          </button>

                          {msg.needsEscalation && !escalatedTicketId && (
                            <button
                              type="button"
                              onClick={() => handleEscalateToHelpdesk(msg)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-saffron-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-saffron-700"
                            >
                              <LifeBuoy className="h-3.5 w-3.5" />
                              <span>Forward to Human Helpdesk</span>
                            </button>
                          )}

                          {escalatedTicketId && (
                            <Link
                              to="/helpdesk"
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Sent to Helpdesk ({escalatedTicketId})</span>
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isThinking && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-sandstone-200 bg-white px-4 py-3 text-xs font-semibold text-stone-600 shadow-sm">
                    <Sparkles className="h-4 w-4 animate-spin text-saffron-600" />
                    <span>Preparing demo response...</span>
                  </div>
                </div>
              )}

              {audioNote && (
                <p className="text-center text-xs font-medium text-amber-700">{audioNote}</p>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Text Input Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2.5 border-t border-sandstone-200 bg-white p-4 sm:px-6"
            >
              <label htmlFor="assistant-text-input" className="sr-only">
                {t.inputPlaceholder}
              </label>
              <input
                id="assistant-text-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.inputPlaceholder}
                className="input-field flex-1 py-3 text-sm sm:text-base"
              />
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className="btn-teal shrink-0 px-5 py-3 text-sm"
              >
                <Send className="h-4 w-4" />
                <span>{t.sendBtn}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

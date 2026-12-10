import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  Keyboard,
  PhoneCall,
  MessageCircle,
  Volume2,
  CheckCircle2,
  ExternalLink,
  Info,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

const VOICE_BAR_DELAYS = ['0ms', '150ms', '300ms', '150ms', '0ms'];
const VOICE_BAR_HEIGHTS = ['h-4', 'h-7', 'h-9', 'h-6', 'h-4'];

const SAMPLE_PROMPTS_BY_LANG = {
  en: '“Where is the nearest bathing ghat and drinking water point?”',
  te: '“సమీప స్నాన ఘాట్ మరియు తాగునీటి కేంద్రం ఎక్కడ ఉంది?”',
  hi: '“नज़दीकी स्नान घाट और पीने के पानी की सुविधा कहाँ है?”',
  ta: '“அருகிலுள்ள நீராடும் படித்துறை மற்றும் குடிநீர் வசதி எங்கே உள்ளது?”',
  kn: '“ಹತ್ತಿರದ ಸ್ನಾನಘಟ್ಟ ಮತ್ತು ಕುಡಿಯುವ ನೀರಿನ ವ್ಯವಸ್ಥೆ ಎಲ್ಲಿದೆ?”',
  mr: '“जवळचा स्नान घाट आणि पिण्याच्या पाण्याची सोय कुठे आहे?”',
  or: '“ନିକଟତମ ସ୍ନାନ ଘାଟ ଏବଂ ପାନୀୟ ଜଳ କେନ୍ଦ୍ର କେଉଁଠାରେ ଅଛି?”',
};

export default function SpeakOrTypeShowcase({ whatsappUrl, whatsappNumber, telUrl, helplineNumber }) {
  const { language, languageMeta } = useLanguage();
  const [activeMode, setActiveMode] = useState('speak');
  const [voicePreviewNote, setVoicePreviewNote] = useState(false);

  const samplePrompt = SAMPLE_PROMPTS_BY_LANG[language] || SAMPLE_PROMPTS_BY_LANG.en;

  return (
    <section
      id="speak-or-type"
      className="border-b border-amber-100 bg-gradient-to-b from-amber-50/50 via-white to-white py-12 sm:py-16"
    >
      <div className="page-container space-y-8">
        {/* Section Heading + Simple Mode Switcher */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-500/30 bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-700">
              Simple &amp; Accessible
            </span>
            <h2 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              Speak or Type in Your Language
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              Choose the easiest way to ask for ghat timings, routes, water points, or helpdesk
              assistance—currently previewing in{' '}
              <span className="font-semibold text-deepteal-800">
                {languageMeta.nativeName} ({languageMeta.name})
              </span>
              .
            </p>
          </div>

          <div
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
            role="group"
            aria-label="Highlight interaction mode"
          >
            <button
              type="button"
              onClick={() => setActiveMode('speak')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeMode === 'speak'
                  ? 'bg-saffron-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              Speak
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('type')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeMode === 'type'
                  ? 'bg-deepteal-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              Type
            </button>
          </div>
        </div>

        {/* Two Neat Animated Cards */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Card 1: Animated SPEAK Visual */}
          <div
            className={`card-clean flex flex-col justify-between p-6 transition-all sm:p-7 ${
              activeMode === 'speak'
                ? 'border-saffron-500/60 ring-2 ring-saffron-500/15'
                : 'border-slate-200'
            }`}
          >
            <div className="space-y-5">
              {/* Animated Voice Illustration Panel */}
              <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50/70 to-white p-5">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                  {/* Pulsing Mic Emblem */}
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-16 w-16 items-center justify-center">
                      <span
                        className="absolute inset-0 rounded-full bg-saffron-500/20 animate-ping"
                        style={{ animationDuration: '2.4s' }}
                      />
                      <span className="absolute inset-1.5 rounded-full bg-saffron-500/20 animate-pulse" />
                      <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-saffron-600 text-white shadow-md">
                        <Mic className="h-6 w-6" />
                      </div>
                    </div>

                    <div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-saffron-700">
                        <Volume2 className="h-3.5 w-3.5" />
                        Voice Mode
                      </span>
                      <p className="text-sm font-semibold text-slate-900">
                        Tap to Speak (Preview)
                      </p>
                      <p className="text-xs text-slate-600">
                        {languageMeta.nativeName} voice support planned
                      </p>
                    </div>
                  </div>

                  {/* Animated Audio Equalizer Bars */}
                  <div
                    className="flex h-12 items-center gap-1.5 rounded-xl border border-amber-200/80 bg-white/90 px-4 shadow-sm"
                    aria-hidden="true"
                  >
                    {VOICE_BAR_HEIGHTS.map((heightClass, idx) => (
                      <span
                        key={idx}
                        style={{ animationDelay: VOICE_BAR_DELAYS[idx] }}
                        className={`animate-voice-bar w-1.5 rounded-full bg-saffron-600 ${heightClass}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Floating Sample Question Pill */}
                <div className="animate-float-gentle mt-4 rounded-xl border border-amber-200/70 bg-white/95 px-3.5 py-2.5 text-xs text-slate-700 shadow-sm">
                  <span className="font-semibold text-saffron-700">Example voice query: </span>
                  {samplePrompt}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Speak Naturally Over Voice</h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Ideal for elderly pilgrims and visitors who prefer speaking instead of typing.
                  Speak in Telugu, Hindi, Tamil, Odia, or other supported languages.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setVoicePreviewNote((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-lg bg-saffron-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-saffron-700"
                >
                  <Mic className="h-4 w-4" />
                  Try Voice Preview
                </button>

                {telUrl ? (
                  <a href={telUrl} className="btn-outline px-4 py-2.5 text-sm">
                    <PhoneCall className="h-4 w-4 text-godavari-700" />
                    Call {helplineNumber}
                  </a>
                ) : (
                  <a href="#call-assistance" className="btn-outline px-4 py-2.5 text-sm">
                    <PhoneCall className="h-4 w-4 text-godavari-700" />
                    Phone Helpline Info
                  </a>
                )}
              </div>

              {voicePreviewNote && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-saffron-50 px-3.5 py-2.5 text-xs text-saffron-700">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Voice not implemented yet:</strong> Live microphone speech recognition
                    and BHASHINI/Twilio voice integration will be added in upcoming phases.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Animated TYPE Visual */}
          <div
            className={`card-clean flex flex-col justify-between p-6 transition-all sm:p-7 ${
              activeMode === 'type'
                ? 'border-deepteal-600/60 ring-2 ring-deepteal-700/15'
                : 'border-slate-200'
            }`}
          >
            <div className="space-y-5">
              {/* Animated Typing & Reply Illustration Panel */}
              <div className="relative overflow-hidden rounded-2xl border border-deepteal-100 bg-gradient-to-br from-deepteal-50/70 via-sky-50/50 to-white p-5">
                <div className="space-y-3">
                  {/* Pilgrim Typing Bubble */}
                  <div className="flex items-center justify-end gap-2">
                    <div className="inline-flex items-center gap-2 rounded-2xl rounded-br-sm bg-deepteal-700 px-3.5 py-2 text-xs font-medium text-white shadow-sm">
                      <Keyboard className="h-3.5 w-3.5 text-deepteal-100" />
                      <span className="max-w-[230px] truncate">{samplePrompt}</span>
                    </div>
                  </div>

                  {/* Animated Typing Dots + Assistant Reply */}
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-deepteal-700 shadow-sm ring-1 ring-deepteal-100">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div className="animate-float-gentle space-y-1.5 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-sm">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-deepteal-800">
                          Typing verified reply
                        </span>
                        <span className="flex items-center gap-1" aria-hidden="true">
                          <span
                            className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-deepteal-600"
                            style={{ animationDelay: '0ms' }}
                          />
                          <span
                            className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-deepteal-600"
                            style={{ animationDelay: '180ms' }}
                          />
                          <span
                            className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-deepteal-600"
                            style={{ animationDelay: '360ms' }}
                          />
                        </span>
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-slate-600">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        Sends ghat timings, route guidance, or escalates to helpdesk.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Type on WhatsApp or Web</h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Send a quick text message on WhatsApp without installing any extra app, or browse
                  verified festival topics and emergency contacts directly here.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-teal px-4 py-2.5 text-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp ({whatsappNumber})
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <a href="#whatsapp-assistance" className="btn-teal px-4 py-2.5 text-sm">
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Setup Info
                </a>
              )}

              <Link to="/about" className="btn-outline px-4 py-2.5 text-sm">
                Festival Guide
              </Link>
              <Link to="/emergency" className="btn-outline px-4 py-2.5 text-sm">
                Emergency Help
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

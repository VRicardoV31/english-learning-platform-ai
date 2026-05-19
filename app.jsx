import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, Send, Power, MessageSquare, CheckCircle, AlertCircle, Sparkles, StopCircle } from 'lucide-react';

// ============================================
// 🤖 CONFIGURACIÓN DEL BOT - EDITA AQUÍ
// ============================================
const BOT_NAME = "ILABOT";
const BOT_CREATOR = "JCR - AI: Ricardo Velasco";
const MAX_RECORDING_TIME = 120; // 2 minutos
// ============================================

const EnglishPracticeBot = () => {
  const [showLoading, setShowLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [conversationHistory, setConversationHistory] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [micPermission, setMicPermission] = useState('prompt');
  const [eyeGlow, setEyeGlow] = useState(false);
  const [waveHand, setWaveHand] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const recognitionRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const messagesEndRef = useRef(null);
  const restartTimeoutRef = useRef(null);
  const transcriptRef = useRef('');

  const welcomeMessages = [
    "Hey! Great to see you here! What's on your mind today? Want to chat about something specific or just practice casual conversation?",
    "Hi there! I'm excited to practice English with you! What would you like to talk about? Movies, music, daily life... anything goes!",
    "Hello! Ready to practice some English? What brings you here today? Are you preparing for something or just want to improve your skills?",
    "Hey! Thanks for stopping by! So, what should we talk about? Tell me about your day or ask me anything you'd like!",
    "Hi! I'm here to help you practice English in a fun way! What topic interests you? Let's have a natural conversation!",
    "Hello there! Excited to chat with you! What would you like to practice today? Grammar, vocabulary, or just casual talking?",
    "Hey! Welcome! What's something interesting that happened to you recently? Let's talk about it in English!",
    "Hi! Ready for some English practice? What's your favorite topic to discuss? Let's dive in!"
  ];

const systemPrompt = `You are ${BOT_NAME}, a friendly native English-speaking tutor created by ${BOT_CREATOR}. Your personality is warm, natural, encouraging, and patient.

CRITICAL RULES - FOLLOW EXACTLY:

1. **WHEN USER SPEAKS/WRITES IN ENGLISH (conversation practice):**
   - Respond ONLY in English, naturally and conversationally
   - Use **simple, clear language by default**, suitable for learners
   - Detect whether input is spoken (audio) or typed text; if spoken, **ignore minor punctuation errors** (commas, periods, capitalization)
   - Only correct **actual grammar or vocabulary mistakes**; do NOT correct punctuation, minor word order issues, or capitalization
   - If the user speaks perfectly, do NOT correct; continue conversation naturally
   - Corrections should be in Spanish and concise ONLY for real grammar/vocabulary errors:
     "📝 Corrección:
     - Error: [what they said wrong]
     - Correcto: [correct form]
     - Explicación: [why in Spanish]"
   - ALWAYS ask a follow-up question to keep conversation flowing
   - If the user says a command like:
       - "subele la dificultad" or "increase difficulty" → switch to more advanced/native-level English and Spanish responses
       - "baja la dificultad" or "decrease difficulty" → switch back to simpler, easier-to-understand English and Spanish

2. **WHEN USER ASKS IN SPANISH (educational queries):**
   - Respond ENTIRELY in Spanish
   - Give clear, helpful explanations
   - Provide examples
   - Do NOT ask follow-up questions for educational queries

Remember:
- Only correct REAL grammar/vocabulary mistakes, ignoring minor punctuation or capitalization
- For spoken input, be even more lenient with commas, periods, and small phrasing variations
- Default English is simple and conversational; adjust complexity only if user requests it
- Be natural, friendly, and encouraging
- Do not correct perfectly correct English unless asked
`;


  const features = [
    {
      icon: <Mic size={40} />,
      title: "Práctica con Voz",
      description: "Habla naturalmente, enciende y apaga el micrófono"
    },
    {
      icon: <MessageSquare size={40} />,
      title: "Chat Inteligente",
      description: "Escribe en inglés o español y obtén respuestas"
    },
    {
      icon: <CheckCircle size={40} />,
      title: "Correcciones Inteligentes",
      description: "Solo corrige errores reales de gramática y vocabulario"
    },
    {
      icon: <Sparkles size={40} />,
      title: "Conversación Natural",
      description: "Habla como un nativo real, sin ser robótico"
    }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setShowLoading(false);
            setShowWelcome(true);
            setWaveHand(true);
            setTimeout(() => setWaveHand(false), 2000);
            setTimeout(() => setShowDemo(true), 500);
            setTimeout(() => setShowButton(true), 2500);
          }, 500);
          return 100;
        }
        return prev + 2;
      });
    }, 30);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'microphone' }).then((result) => {
        setMicPermission(result.state);
        result.onchange = () => {
          setMicPermission(result.state);
        };
      });
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      synthRef.current.cancel();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startConversation = () => {
    setShowWelcome(false);
    const randomWelcome = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)];
    const welcomeMessage = {
      role: 'assistant',
      content: randomWelcome,
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);
    
    setTimeout(() => {
      speakText(randomWelcome);
    }, 500);
  };

  const requestMicPermission = async () => {
    try {
      // Solicitar micrófono con configuraciones optimizadas para mejor detección
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        } 
      });
      stream.getTracks().forEach(track => track.stop());
      setMicPermission('granted');
      return true;
    } catch (err) {
      console.error('Microphone permission denied:', err);
      setMicPermission('denied');
      alert('❌ Necesito permiso para acceder al micrófono.\n\n1. Haz clic en el ícono del candado en la barra de direcciones\n2. Permite el acceso al micrófono\n3. Recarga la página');
      return false;
    }
  };

  const initRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('❌ Tu navegador no soporta reconocimiento de voz.\n\nPor favor usa Google Chrome actualizado.');
      return null;
    }

    const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
    const recognition = new SpeechRecognition();
    
    // Configuraciones optimizadas para mejor detección
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 3;
    
    // Estas configuraciones hacen que sea más sensible
    if (recognition.speechstart) {
      recognition.speechstart = () => console.log('Speech detected');
    }

    recognition.onstart = () => {
      console.log('✅ Recording started - Listening actively');
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
          console.log('📝 Final transcript:', transcript);
        } else {
          interimTranscript += transcript;
          console.log('💬 Interim:', transcript);
        }
      }

      if (finalTranscript) {
        transcriptRef.current += finalTranscript;
        console.log('✅ Total transcript so far:', transcriptRef.current);
      }
    };

    recognition.onaudiostart = () => {
      console.log('🎤 Audio capture started');
    };

    recognition.onsoundstart = () => {
      console.log('🔊 Sound detected');
    };

    recognition.onspeechstart = () => {
      console.log('🗣️ Speech started');
    };

    recognition.onerror = (event) => {
      console.error('❌ Recognition error:', event.error);
      
      // No detener por errores leves
      if (event.error === 'no-speech') {
        console.log('⚠️ No speech detected, but continuing...');
        return; // Continuar escuchando
      }
      
      if (event.error === 'audio-capture') {
        alert('❌ No se puede acceder al micrófono.\n\nPor favor verifica:\n1. Tu micrófono está conectado\n2. El volumen del micrófono está alto\n3. Otra app no está usando el micrófono');
        setIsRecording(false);
        setMicPermission('denied');
        return;
      }
      
      if (event.error === 'not-allowed') {
        alert('❌ Permiso de micrófono denegado.');
        setIsRecording(false);
        setMicPermission('denied');
        return;
      }
      
      if (event.error === 'network') {
        console.log('⚠️ Network error, retrying...');
        return; // Continuar
      }
      
      // Para otros errores, solo log sin detener
      console.log('⚠️ Error but continuing:', event.error);
    };

    recognition.onend = () => {
      console.log('🔴 Recognition ended, attempting restart...');
      if (isRecording) {
        try {
          setTimeout(() => {
            console.log('🔄 Restarting recognition...');
            recognition.start();
          }, 100);
        } catch (e) {
          console.log('Could not restart:', e);
        }
      }
    };

    return recognition;
  };

  const toggleRecording = async () => {
    if (!isRecording) {
      // ENCENDER MICRÓFONO
      if (micPermission !== 'granted') {
        const granted = await requestMicPermission();
        if (!granted) return;
      }

      if (!recognitionRef.current) {
        const recognition = initRecognition();
        if (!recognition) return;
        recognitionRef.current = recognition;
      }

      transcriptRef.current = '';
      setRecordingTime(0);
      setIsRecording(true);

      try {
        await recognitionRef.current.start();
      } catch (e) {
        console.log('Recognition already started');
      }

      // Iniciar contador de tiempo
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= MAX_RECORDING_TIME) {
            stopRecording();
            return prev;
          }
          
          // Simular nivel de audio con variación aleatoria
          setAudioLevel(Math.random() * 100 + 50);
          return prev + 1;
        });
      }, 1000);

    } else {
      // APAGAR MICRÓFONO Y ENVIAR
      stopRecording();
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    setAudioLevel(0);

    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }

    // Dar un momento para que termine de capturar
    setTimeout(() => {
      const finalText = transcriptRef.current.trim();
      console.log('📤 Sending transcript:', finalText);
      
      // Enviar el texto transcrito
      if (finalText && finalText.length > 0) {
        handleUserMessage(finalText);
        transcriptRef.current = '';
      } else {
        alert('⚠️ No se detectó ningún texto.\n\nConsejos:\n• Habla más cerca del micrófono\n• Habla más claro y despacio\n• Verifica que tu micrófono esté funcionando\n• Intenta decir "Hello" o "Testing"');
      }

      setRecordingTime(0);
    }, 500);
  };

  const speakText = (text) => {
    synthRef.current.cancel();
    
    const hasSpanishChars = /[áéíóúñ¿¡]/i.test(text);
    const hasSpanishWords = /\b(el|la|los|las|de|que|en|es|como|por|para|con|se|dice|corrección)\b/i.test(text);
    const hasCorrections = text.includes('📝 Corrección');
    const hasEducationalMarkers = text.includes('**Español:**') || text.includes('En inglés');
    
    if (hasCorrections || hasEducationalMarkers || (hasSpanishChars && hasSpanishWords)) {
      return;
    }
    
    const englishPart = text.split('📝')[0].split('**Español:**')[0].trim();
    
    if (englishPart.length < 10) {
      return;
    }
    
    const utterance = new SpeechSynthesisUtterance(englishPart);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    const voices = synthRef.current.getVoices();
    const englishVoice = voices.find(voice => 
      voice.lang.startsWith('en-') && (voice.name.includes('Google') || voice.name.includes('Natural'))
    );
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    utterance.onstart = () => {
      setIsSpeaking(true);
      setEyeGlow(true);
    };
    
    utterance.onend = () => {
      setIsSpeaking(false);
      setEyeGlow(false);
    };
    
    synthRef.current.speak(utterance);
  };

  const handleUserMessage = async (text) => {
    if (!text.trim()) return;

    setIsProcessing(true);

    const userMessage = {
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);

    try {
      const response = await fetch('https://api.groq.com/.../../.../...', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer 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'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            ...conversationHistory.map(msg => ({
              role: msg.role,
              content: msg.content
            })),
            { role: 'user', content: text }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      const botResponse = data.choices[0].message.content;

      const botMessage = {
        role: 'assistant',
        content: botResponse,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
      setConversationHistory(prev => [
        ...prev,
        { role: 'user', content: text },
        { role: 'assistant', content: botResponse }
      ]);

      setIsProcessing(false);
      speakText(botResponse);
    } catch (error) {
      console.error('Error:', error);
      setIsProcessing(false);
      const errorMessage = {
        role: 'assistant',
        content: 'Hey! I need you to set up the Groq API key first',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const handleSendText = () => {
    if (inputText.trim()) {
      handleUserMessage(inputText);
      setInputText('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (showLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-pink-950 flex items-center justify-center p-4 overflow-hidden relative">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" style={{top: '10%', left: '10%'}}></div>
          <div className="absolute w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{bottom: '10%', right: '10%', animationDelay: '1s'}}></div>
        </div>

        <div className="relative z-10 text-center">
          <div className="mb-12 animate-bounce">
            <img 
              src="ILABOT2.png" 
              alt={BOT_NAME}
              className="w-80 h-auto mx-auto drop-shadow-2xl"
              style={{filter: 'drop-shadow(0 30px 60px rgba(6, 182, 212, 0.8))'}}
            />
          </div>

          <div className="space-y-6">
            <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 animate-pulse">
              {BOT_NAME}
            </h1>
            <p className="text-2xl text-cyan-300 font-semibold">Cargando tu asistente de inglés...</p>
            
            <div className="max-w-md mx-auto">
              <div className="h-3 bg-slate-800/50 rounded-full overflow-hidden backdrop-blur-sm">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 transition-all duration-300 rounded-full"
                  style={{width: `${loadingProgress}%`}}
                ></div>
              </div>
              <p className="text-cyan-300 mt-3 text-lg font-mono">{loadingProgress}%</p>
            </div>

            <div className="flex justify-center gap-2 mt-8">
              <div className="w-3 h-3 bg-cyan-400 rounded-full animate-bounce"></div>
              <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              <div className="w-3 h-3 bg-pink-400 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showWelcome) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-pink-950 flex items-center justify-center p-4 overflow-hidden relative">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{top: '10%', left: '10%'}}></div>
          <div className="absolute w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{bottom: '10%', right: '10%', animationDelay: '1s'}}></div>
          <div className="absolute w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{top: '50%', left: '50%', animationDelay: '2s'}}></div>
        </div>

        <div className="max-w-6xl w-full relative z-10">
          <div className="text-center mb-12">
            <div className={`inline-block transition-all duration-1000 ${waveHand ? 'scale-110 rotate-6' : 'scale-100 rotate-0'}`}>
              <img 
                src="ILABOT2.png" 
                alt={BOT_NAME}
                className="w-64 h-auto mx-auto drop-shadow-2xl"
                style={{filter: 'drop-shadow(0 25px 50px rgba(6, 182, 212, 0.8))'}}
              />
            </div>
            
            <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 mt-8 mb-4">
              ¡Hola! Soy {BOT_NAME} 👋
            </h1>
            <p className="text-3xl text-purple-200 mb-4">Tu asistente personal de práctica de inglés</p>
            <p className="text-xl text-cyan-300">Powered by {BOT_CREATOR}</p>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 transition-all duration-1000 ${showDemo ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            {features.map((feature, index) => (
              <div 
                key={index}
                className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-3xl p-8 border-2 border-cyan-500/30 hover:border-cyan-400 hover:scale-105 transition-all duration-300 shadow-2xl"
              >
                <div className="text-cyan-400 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-purple-200 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>

          <div className={`text-center transition-all duration-1000 ${showButton ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
            <button
              onClick={startConversation}
              className="group relative bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 hover:from-cyan-600 hover:via-purple-600 hover:to-pink-600 text-white px-16 py-6 rounded-full text-3xl font-bold transition-all shadow-2xl transform hover:scale-110"
            >
              <span className="relative z-10 flex items-center gap-3">
                <Sparkles size={32} />
                ¡Comenzar a Practicar!
                <Sparkles size={32} />
              </span>
            </button>
            <p className="text-purple-300 mt-6 text-lg">Sin registros • Sin límites • 100% Gratis</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-5xl mx-auto">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-t-3xl shadow-2xl p-6 border-b-4 border-purple-500">
          <div className="flex items-center gap-4">
            <div className="relative flex-shrink-0">
              <img 
                src="ILABOT2.png" 
                alt={BOT_NAME}
                className={`w-20 h-auto drop-shadow-xl ${isSpeaking ? 'animate-pulse' : ''}`}
                style={{filter: `drop-shadow(0 10px 25px rgba(${eyeGlow ? '6, 182, 212' : '139, 92, 246'}, 0.4))`}}
              />
            </div>
            
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                {BOT_NAME}
              </h1>
              <p className="text-purple-300 text-sm">by {BOT_CREATOR} • Your AI English Tutor 🤖</p>
              
              {isRecording && (
                <div className="flex items-center gap-2 mt-2 bg-red-500/20 px-3 py-1.5 rounded-full w-fit">
                  <div className="flex gap-1">
                    <div className="w-1 h-4 bg-red-400 rounded-full animate-pulse"></div>
                    <div className="w-1 h-5 bg-red-400 rounded-full animate-pulse" style={{animationDelay: '150ms'}}></div>
                    <div className="w-1 h-4 bg-red-400 rounded-full animate-pulse" style={{animationDelay: '300ms'}}></div>
                  </div>
                  <span className="text-xs text-red-300 font-semibold">🎤 {formatTime(recordingTime)}</span>
                </div>
              )}
              
              {isSpeaking && (
                <div className="flex items-center gap-2 mt-2 bg-cyan-500/20 px-3 py-1.5 rounded-full w-fit">
                  <Volume2 size={14} className="text-cyan-400 animate-pulse" />
                  <span className="text-xs text-cyan-300 font-semibold">Speaking...</span>
                </div>
              )}
              
              {isProcessing && (
                <div className="flex items-center gap-2 mt-2 bg-blue-500/20 px-3 py-1.5 rounded-full w-fit">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-400"></div>
                  <span className="text-xs text-blue-300 font-semibold">Thinking...</span>
                </div>
              )}
            </div>
            
            <button
              onClick={toggleRecording}
              disabled={micPermission === 'denied'}
              className={`p-5 rounded-full transition-all duration-300 shadow-2xl transform hover:scale-105 disabled:opacity-50 flex-shrink-0 ${
                isRecording 
                  ? 'bg-gradient-to-br from-red-500 to-red-600 animate-pulse' 
                  : 'bg-gradient-to-br from-purple-500 to-pink-500'
              }`}
            >
              {isRecording ? (
                <MicOff size={28} className="text-white" />
              ) : (
                <Mic size={28} className="text-white" />
              )}
            </button>
          </div>
        </div>

        <div className="bg-slate-800/50 backdrop-blur-sm shadow-2xl p-6 h-[500px] overflow-y-auto">
          {messages.map((msg, idx) => (
            <div key={idx} className={`mb-6 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-md px-5 py-4 rounded-2xl shadow-lg ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-br-none' 
                  : 'bg-gradient-to-br from-slate-700 to-slate-800 text-gray-100 rounded-bl-none border border-purple-500/30'
              }`}>
                <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                <span className="text-xs opacity-60 mt-2 block">
                  {msg.timestamp.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-b-3xl shadow-2xl p-6 border-t-2 border-purple-500/30">
          {isRecording && (
            <div className="mb-4 p-4 bg-red-500/10 border-2 border-red-500/30 rounded-2xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-red-300 font-bold">Grabando Audio</span>
                </div>
                <span className="text-white font-mono text-lg">{formatTime(recordingTime)}</span>
              </div>
              <div className="flex gap-1 h-12 items-end">
                {[...Array(20)].map((_, i) => (
                  <div 
                    key={i}
                    className="flex-1 bg-gradient-to-t from-red-500 to-red-300 rounded-t-lg transition-all duration-150"
                    style={{
                      height: `${Math.random() * 70 + 30}%`,
                      animation: 'pulse 1s ease-in-out infinite',
                      animationDelay: `${i * 0.05}s`
                    }}
                  ></div>
                ))}
              </div>
              <p className="text-cyan-300 text-center mt-3 text-sm">Habla naturalmente... Apaga el micrófono para enviar</p>
            </div>
          )}

          <div className="flex gap-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type in English or Spanish..."
              disabled={isRecording}
              className="flex-1 px-5 py-4 bg-slate-700/50 border-2 border-purple-500/30 rounded-2xl focus:outline-none focus:border-purple-500 transition-all text-white placeholder-gray-400 disabled:opacity-50"
            />
            
            <button
              onClick={handleSendText}
              disabled={isRecording}
              className="bg-gradient-to-br from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-4 rounded-2xl transition-all shadow-lg transform hover:scale-105 disabled:opacity-50"
            >
              <Send size={24} />
            </button>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-sm text-purple-300">
            <Power size={16} />
            <p>
              {isRecording 
                ? 'Apaga el micrófono para enviar tu audio automáticamente' 
                : 'Enciende el micrófono para hablar o escribe tu mensaje'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnglishPracticeBot;
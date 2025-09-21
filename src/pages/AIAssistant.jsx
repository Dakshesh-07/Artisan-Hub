import React, { useState, useRef } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { 
  Mic, 
  MicOff, 
  Send, 
  Camera, 
  Image, 
  FileText, 
  Bot,
  User,
  Upload
} from 'lucide-react';
import './AIAssistant.css';
import { generateGeminiText, geminiAvailable } from '../services/aiClient';
import { ARTISAN_SYSTEM_PROMPT } from '../services/aiSystemPrompt';
import { analyzeImage, visionModelAvailable } from '../services/visionClient';
import { buildImageImprovementPrompt } from '../services/visionPrompts';

const AIAssistant = () => {
  const { t } = useLanguage();
  const [messages, setMessages] = useState([{
    id: 1,
    type: 'ai',
    content: 'Hi! What do you want help with today? (pricing, photos, product ideas, SEO, or festival planning) — give me one focus to start.',
    timestamp: new Date()
  }]);
  
  const [inputMessage, setInputMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  // Image Analysis modal state
  const [iaOpen, setIaOpen] = useState(false);
  const [iaUrl, setIaUrl] = useState('');
  const [iaFile, setIaFile] = useState(null);
  const [iaPrompt, setIaPrompt] = useState('');
  const [iaLoading, setIaLoading] = useState(false);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() && !selectedFile) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage || 'Uploaded a file for analysis',
      timestamp: new Date(),
      file: selectedFile
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setSelectedFile(null);
    setIsProcessing(true);

    try {
      // If an image was attached, prefer the Vision analysis path
      if (userMessage.file) {
        if (visionModelAvailable()) {
          const visionPrompt = buildImageImprovementPrompt(inputMessage);
          const result = await analyzeImage({ image: userMessage.file, prompt: visionPrompt, maxOutputTokens: 720, temperature: 0.25 });
          const aiResponse = {
            id: Date.now() + 1,
            type: 'ai',
            content: result?.text || 'No analysis produced.',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, aiResponse]);
        } else {
          // No API key configured; provide a helpful fallback
          await new Promise(r => setTimeout(r, 600));
          setMessages(prev => [...prev, { id: Date.now() + 1, type: 'ai', content: 'Image analysis is unavailable (missing VITE_GEMINI_API_KEY). Add your key to enable Vision analysis.', timestamp: new Date() }]);
        }
      } else {
        // Text-only path (Gemini text generation)
        const live = geminiAvailable();
        if (live) {
          const prompt = buildPrompt(userMessage);
          const text = await generateGeminiText(prompt + '\n\nPlease follow the Response Format described in the system instructions.', {
            systemInstruction: ARTISAN_SYSTEM_PROMPT,
            temperature: 0.6,
            maxOutputTokens: 480,
            tone: 'practical, concise advisor for handmade commerce',
            minParagraphs: 2,
            bullets: true,
            variation: 0.25
          });
          const aiResponse = {
            id: Date.now() + 1,
            type: 'ai',
            content: text,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, aiResponse]);
        } else {
          // Fallback mock response for text
          await new Promise(r => setTimeout(r, 1200));
          const aiResponse = generateAIResponse(userMessage);
          setMessages(prev => [...prev, aiResponse]);
        }
      }
    } catch (e) {
      console.error('AI error', e);
      setMessages(prev => [...prev, { id: Date.now() + 2, type: 'ai', content: 'AI service error: ' + (e.message || 'Unknown issue. Check your API key and network.'), timestamp: new Date() }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const generateAIResponse = (userMessage) => {
    const bank = {
      price: [
        'Estimated optimal price range: $45–65; test two tiers (core vs. premium finish) to capture both value & margin.',
        'Consider a cost-plus baseline then add 30–40% artisan value premium; bundle complementary small items to raise AOV.',
        'Check 5 comparable listings: undercut top price by ~10% initially, then raise after 20 sales + 4.8★ rating.'
      ],
      marketing: [
        'Lead with process storytelling (materials, technique). Repurpose one timelapse into 3 short vertical clips weekly.',
        'Create a 4‑post carousel: origin story, material close‑up, making in progress, finished piece in context.',
        'Build an email mini‑sequence: Welcome → Craft Journey → Limited Drop → Social Proof → Last Chance.'
      ],
      festival: [
        'List limited “festival palette” variants; open pre-orders 3 weeks prior; tease behind‑the‑scenes every 3 days.',
        'Bundle a small accessory as a seasonal gift add‑on; highlight scarcity (“Batch of 25 only”).',
        'Upgrade packaging with a festive tag + story card; photograph early to seed social channels.'
      ],
      image: [
        'Improve diffuse lighting (45° soft source + white bounce opposite). Add a neutral textured backdrop for depth.',
        'Shoot a hero, detail macro, scale shot (hand or ruler), and lifestyle placement; this set boosts conversion.',
        'Lower ISO, use tripod, and bracket exposures; composite highlights + shadows for crisp handcrafted detail.'
      ],
      default: [
        'I can help with pricing, marketing funnels, seasonal planning, photography, or growth experiments—what area first?',
        'Need guidance on price testing, product positioning, image upgrades, or festival prep? Just specify the focus.',
        'Ask about pricing strategy, keyword optimization, packaging, upsells, or upcoming seasonal opportunities.'
      ]
    };
    const c = userMessage.content.toLowerCase();
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    let bucket = 'default';
    if (c.match(/price|cost|pricing|margin/)) bucket = 'price';
    else if (c.match(/market|sell|promotion|advert|traffic|social/)) bucket = 'marketing';
    else if (c.match(/festival|holiday|diwali|christmas|season/)) bucket = 'festival';
    else if (userMessage.file || c.match(/image|photo|picture|lighting|photography/)) bucket = 'image';
    return {
      id: Date.now() + 1,
      type: 'ai',
      content: pick(bank[bucket]),
      timestamp: new Date()
    };
  };

  const buildPrompt = (userMessage) => {
    const baseContext = `You are an AI assistant helping artisan sellers with pricing, marketing, festival planning, product imagery, and business insights. Provide concise, actionable advice.`;
    const fileNote = userMessage.file ? `The user also attached a file named ${userMessage.file.name}. You cannot see it; respond based on text only.` : '';
    return `${baseContext}\nUser message: ${userMessage.content}\n${fileNote}`;
  };

  const handleVoiceToggle = () => {
    if (isListening) {
      // Stop listening
      setIsListening(false);
      // TODO: Integrate with Google Cloud Speech-to-Text API
      console.log('Stopping voice recording');
    } else {
      // Start listening
      setIsListening(true);
      // TODO: Integrate with Google Cloud Speech-to-Text API
      console.log('Starting voice recording');
      
      // Simulate voice recognition
      setTimeout(() => {
        setInputMessage('How can I price my handwoven scarves competitively?');
        setIsListening(false);
      }, 3000);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleCameraCapture = () => {
    // Open file selector for quick image analysis
    fileInputRef.current?.click();
  };

  const formatTimestamp = (timestamp) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="ai-assistant-page">
      <div className="ai-container">
        <div className="ai-header">
          <div className="ai-title">
            <Bot size={32} />
            <div>
              <h1>AI assistant</h1>
              <p>Your intelligent business companion</p>
            </div>
          </div>
          <div className="ai-mode-indicator" style={{marginLeft:'auto', display:'flex', gap:'8px'}}>
            <span className={`mode-chip ${geminiAvailable() ? 'live' : 'mock'}`}>
              {geminiAvailable() ? 'Live: Gemini' : 'Mock Mode'}
            </span>
          </div>
          
          <div className="ai-capabilities">
            <div className="capability-chip">
              <Mic size={16} />
              Voice Commands
            </div>
            <button
              type="button"
              className="capability-chip"
              onClick={() => {
                if (!visionModelAvailable()) {
                  alert('Missing VITE_GEMINI_API_KEY for image analysis.');
                  return;
                }
                setIaUrl('');
                setIaFile(null);
                setIaPrompt('');
                setIaOpen(true);
              }}
              style={{ cursor: 'pointer' }}
            >
              <Camera size={16} />
              Image Analysis
            </button>
            <div className="capability-chip">
              <FileText size={16} />
              Business Insights
            </div>
          </div>
        </div>

        {iaOpen && (
          <div className="ai-modal-overlay" role="dialog" aria-modal="true">
            <div className="ai-modal" style={{ maxWidth: 560 }}>
              <div className="ai-modal-header">
                <h4>Image Analysis</h4>
                <button className="ai-close" onClick={() => !iaLoading && setIaOpen(false)}>×</button>
              </div>
              <div className="ai-chat-window" style={{ gap: '10px' }}>
                <div className="chat-msg ai" style={{ whiteSpace: 'normal' }}>
                  Paste an image URL or upload a file. I’ll analyze objects, materials, colors, style, lighting, and quality.
                </div>
                <input
                  type="url"
                  placeholder="https://example.com/your-image.jpg"
                  value={iaUrl}
                  onChange={(e) => setIaUrl(e.target.value)}
                  style={{ width: '100%' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="file" accept="image/*" onChange={(e) => setIaFile(e.target.files?.[0] || null)} />
                  {iaFile && <span style={{ fontSize: 12, opacity: 0.8 }}>{iaFile.name}</span>}
                </div>
                <input
                  type="text"
                  placeholder="Optional focus (e.g., lighting critique, style detection)"
                  value={iaPrompt}
                  onChange={(e) => setIaPrompt(e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
              <div className="ai-modal-actions">
                <button className="cancel-btn" onClick={() => !iaLoading && setIaOpen(false)}>Cancel</button>
                <button
                  className="apply-btn"
                  disabled={iaLoading || (!iaUrl && !iaFile)}
                  onClick={async () => {
                    try {
                      if (!visionModelAvailable()) {
                        alert('Missing VITE_GEMINI_API_KEY for image analysis.');
                        return;
                      }
                      setIaLoading(true);
                      const image = iaFile || (iaUrl ? iaUrl.trim() : null);
                      if (!image) {
                        alert('Please select a file or paste an image URL.');
                        setIaLoading(false);
                        return;
                      }
                      const focus = buildImageImprovementPrompt(iaPrompt);
                      // Echo user intent in chat
                      setMessages((prev) => [
                        ...prev,
                        {
                          id: Date.now(),
                          type: 'user',
                          content: `Analyze this image${iaUrl ? `: ${iaUrl}` : iaFile ? `: ${iaFile.name}` : ''}${iaPrompt ? `\nFocus: ${iaPrompt}` : ''}`,
                          timestamp: new Date()
                        }
                      ]);
                      const res = await analyzeImage({ image, prompt: focus, maxOutputTokens: 640, temperature: 0.3 });
                      const analysis = res?.text || 'No analysis produced.';
                      setMessages((prev) => [
                        ...prev,
                        { id: Date.now() + 1, type: 'ai', content: analysis, timestamp: new Date() }
                      ]);
                      setIaOpen(false);
                    } catch (err) {
                      console.error('Image analysis failed', err);
                      setMessages((prev) => [
                        ...prev,
                        {
                          id: Date.now() + 2,
                          type: 'ai',
                          content: `Image analysis failed: ${err.message || 'Unknown error'}`,
                          timestamp: new Date()
                        }
                      ]);
                    } finally {
                      setIaLoading(false);
                    }
                  }}
                >
                  {iaLoading ? 'Analyzing…' : 'Analyze'}
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="chat-container">
          <div className="messages-area">
            {messages.map(message => (
              <div key={message.id} className={`message ${message.type}`}>
                <div className="message-avatar">
                  {message.type === 'ai' ? <Bot size={20} /> : <User size={20} />}
                </div>
                <div className="message-content">
                  <div className="message-text">
                    {message.content}
                  </div>
                  {message.file && (
                    <div className="message-file">
                      <Image size={16} />
                      <span>{message.file.name}</span>
                    </div>
                  )}
                  <div className="message-time">
                    {formatTimestamp(message.timestamp)}
                  </div>
                </div>
              </div>
            ))}
            
            {isProcessing && (
              <div className="message ai">
                <div className="message-avatar">
                  <Bot size={20} />
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="input-area">
            {selectedFile && (
              <div className="selected-file">
                <Image size={16} />
                <span>{selectedFile.name}</span>
                <button onClick={() => setSelectedFile(null)}>×</button>
              </div>
            )}
            
            <div className="input-controls">
              <button 
                className={`voice-btn ${isListening ? 'listening' : ''}`}
                onClick={handleVoiceToggle}
                title={t('voiceAssistant')}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              
              <button 
                className="camera-btn"
                onClick={handleCameraCapture}
                title="Capture Image"
              >
                <Camera size={20} />
              </button>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                hidden
              />
              <button 
                className="upload-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Upload Image"
              >
                <Upload size={20} />
              </button>
              
              <div className="text-input-container">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask me anything about your business..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                />
                <button 
                  className="send-btn"
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() && !selectedFile}
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="ai-suggestions">
          <h3>Quick Actions</h3>
          <div className="suggestions-grid">
            <button 
              className="suggestion-btn"
              onClick={() => setInputMessage('Help me price my products')}
            >
              💰 Pricing Help
            </button>
            <button 
              className="suggestion-btn"
              onClick={() => setInputMessage('Marketing strategies for artisan products')}
            >
              📈 Marketing Tips
            </button>
            <button 
              className="suggestion-btn"
              onClick={() => setInputMessage('Upcoming festival opportunities')}
            >
              🎉 Festival Planning
            </button>
            <button 
              className="suggestion-btn"
              onClick={() => setInputMessage('Analyze my sales data')}
            >
              📊 Sales Analysis
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;

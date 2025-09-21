import React, { useState } from 'react';
import { Globe, Check, Sparkles } from 'lucide-react';
import './LanguageSelector.css';

const LanguageSelector = ({ onLanguageSelect }) => {
  const [selectedLanguage, setSelectedLanguage] = useState('en');

  const languages = [
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      flag: '🇺🇸',
      description: 'Global language',
      texts: {
        chooseLanguage: 'Choose Your Language',
        selectPreferred: 'Select your preferred language to continue your artisan journey',
        continueToApp: 'Continue to ArtisanHub',
        welcomeMessage: 'Welcome to the AI-Powered Marketplace for Local Artisans'
      }
    },
    {
      code: 'hi',
      name: 'Hindi',
      nativeName: 'हिंदी',
      flag: '🇮🇳',
      description: 'भारतीय भाषा',
      texts: {
        chooseLanguage: 'अपनी भाषा चुनें',
        selectPreferred: 'अपनी कारीगरी यात्रा जारी रखने के लिए अपनी पसंदीदा भाषा चुनें',
        continueToApp: 'ArtisanHub पर जाएं',
        welcomeMessage: 'स्थानीय कारीगरों के लिए AI-संचालित मार्केटप्लेस में आपका स्वागत है'
      }
    },
    {
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
      flag: '🇪🇸',
      description: 'Idioma hispano',
      texts: {
        chooseLanguage: 'Elige Tu Idioma',
        selectPreferred: 'Selecciona tu idioma preferido para continuar tu viaje artesanal',
        continueToApp: 'Continuar a ArtisanHub',
        welcomeMessage: 'Bienvenido al Mercado con IA para Artesanos Locales'
      }
    }
  ];

  const currentTexts = languages.find(lang => lang.code === selectedLanguage)?.texts || languages[0].texts;

  const handleLanguageSelect = (languageCode) => {
    if (languageCode !== selectedLanguage) {
      setSelectedLanguage(languageCode);
    }
  };

  const handleContinue = () => {
    onLanguageSelect(selectedLanguage);
  };

  return (
    <div className="language-selector-overlay">
  <div className={`language-selector-modal`}>
        <div className="modal-header">
          <div className="logo-section">
            <Globe size={52} className="globe-icon" />
            <h1>ArtisanHub</h1>
          </div>
          <h2>{currentTexts.chooseLanguage}</h2>
          <p>{currentTexts.selectPreferred}</p>
        </div>

        <div className="languages-grid">
          {languages.map((language, index) => (
            <div
              key={language.code}
              className={`language-card ${selectedLanguage === language.code ? 'selected' : ''}`}
              onClick={() => handleLanguageSelect(language.code)}
              style={{ animationDelay: `${index * 100}ms` }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleLanguageSelect(language.code);
                }
              }}
            >
              <div className="language-flag">
                {language.flag}
              </div>
              <div className="language-info">
                <h3>{language.name}</h3>
                <p>{language.nativeName}</p>
                <span className="language-description">{language.description}</span>
              </div>
              {selectedLanguage === language.code && (
                <div className="check-icon">
                  <Check size={22} />
                </div>
              )}
            </div>
          ))}
        </div>

        <button 
          className="continue-btn"
          onClick={handleContinue}
        >
          <Sparkles size={18} />
          {currentTexts.continueToApp}
        </button>

        <div className="welcome-text">
          <p>{currentTexts.welcomeMessage}</p>
        </div>
      </div>
    </div>
  );
};

export default LanguageSelector;

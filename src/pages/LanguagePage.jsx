import React from 'react';
import LanguageSelector from '../components/LanguageSelector';
import { useLanguage } from '../hooks/useLanguage';
import { useNavigate } from 'react-router-dom';

const LanguagePage = () => {
  const { selectInitialLanguage } = useLanguage();
  const navigate = useNavigate();

  const handleSelect = (code) => {
    selectInitialLanguage(code);
    // After choosing language, proceed to auth as the main entry flow
    navigate('/auth');
  };

  return (
    <div style={{minHeight:'100vh'}}>
      <LanguageSelector onLanguageSelect={handleSelect} />
    </div>
  );
};

export default LanguagePage;

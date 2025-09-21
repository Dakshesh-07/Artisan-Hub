import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';
import './Landing.css';

const Landing = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="brand">ArtisanHub</div>
        <div className="nav-ctas">
          <button className="btn ghost" onClick={() => navigate('/language')}>{t('selectLanguage')}</button>
          <button className="btn primary" onClick={() => navigate('/auth')}>{t('signIn')} / {t('register')}</button>
        </div>
      </header>

      <main className="landing-hero">
        <div className="copy">
          <p className="eyebrow">{t('landingTagline')}</p>
          <h1>{t('landingHeadline')}</h1>
          <p className="subtitle">{t('landingSub')}</p>
          <div className="cta-row">
            <button className="btn primary" onClick={() => navigate('/auth')}>{t('signIn')} / {t('register')}</button>
            <button className="btn ghost" onClick={() => navigate('/language')}>{t('chooseLanguage')}</button>
          </div>
        </div>
        <div className="art">
          <div className="blob a" />
          <div className="blob b" />
          <div className="grid" />
        </div>
      </main>

      <footer className="landing-foot">
        <span>© {new Date().getFullYear()} ArtisanHub</span>
      </footer>
    </div>
  );
};

export default Landing;

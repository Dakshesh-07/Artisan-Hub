import React, { createContext, useState } from 'react';

const LanguageContext = createContext();

export { LanguageContext };

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');
  const [isLanguageSelected, setIsLanguageSelected] = useState(false);

  const translations = {
    en: {
      home: 'Home',
      profile: 'Profile',
      auth: 'Sign In',
      ai: 'AI Assistant',
      search: 'Search products...',
      cart: 'Cart',
      orders: 'Orders',
      brandName: 'Brand Name',
      logo: 'Logo',
      story: 'Brand Story',
      tools: 'Tools',
      festiveCalendar: 'Festive Calendar',
      sales: 'Sales Analytics',
      sellOnPlatforms: 'Sell on Other Platforms',
      addProduct: 'Add Product',
      enhanceImage: 'Enhance Product Image',
      priceAI: 'AI Price Suggestion',
      voiceAssistant: 'Voice Assistant',
      multiModalAI: 'Multi-Modal AI',
      signIn: 'Sign In',
      register: 'Register',
      email: 'Email',
      password: 'Password',
      name: 'Name',
      selectLanguage: 'Select Language',
      chooseLanguage: 'Choose Your Language',
      selectPreferred: 'Select your preferred language to continue',
      continueToApp: 'Continue to ArtisanHub',
      welcomeMessage: 'Welcome to the AI-Powered Marketplace for Local Artisans'
      ,landingTagline: 'AI-powered marketplace'
      ,landingHeadline: 'Discover Authentic Artisan Crafts'
      ,landingSub: 'Connect with local artisans, enhance product imagery with AI, and plan seasonal sales with our smart tools.'
      ,dashboard: 'Dashboard'
      ,logout: 'Logout'
      ,discoverShop: 'Discover & Shop'
      ,brandBoost: 'Brand Boost'
      ,upcomingFestivals: 'Upcoming Festivals'
      ,customerNote: 'If you are a customer, please head to our Discover section.'
      ,goToDiscover: 'Go to Discover'
      ,dismiss: 'Dismiss'
      ,add: 'Add'
      ,noProducts: 'No products match this filter.'
      ,noItems: 'No items'
      ,total: 'Total'
      ,clear: 'Clear'
    },
    hi: {
      home: 'होम',
      profile: 'प्रोफाइल',
      auth: 'साइन इन',
      ai: 'AI सहायक',
      search: 'उत्पाद खोजें...',
      cart: 'कार्ट',
      orders: 'ऑर्डर',
      brandName: 'ब्रांड नाम',
      logo: 'लोगो',
      story: 'ब्रांड कहानी',
      tools: 'उपकरण',
      festiveCalendar: 'त्योहारी कैलेंडर',
      sales: 'बिक्री विश्लेषण',
      sellOnPlatforms: 'अन्य प्लेटफॉर्म पर बेचें',
      addProduct: 'उत्पाद जोड़ें',
      enhanceImage: 'उत्पाद छवि बेहतर बनाएं',
      priceAI: 'AI मूल्य सुझाव',
      voiceAssistant: 'आवाज सहायक',
      multiModalAI: 'मल्टी-मोडल AI',
      signIn: 'साइन इन',
      register: 'रजिस्टर',
      email: 'ईमेल',
      password: 'पासवर्ड',
      name: 'नाम',
      selectLanguage: 'भाषा चुनें',
      chooseLanguage: 'अपनी भाषा चुनें',
      selectPreferred: 'जारी रखने के लिए अपनी पसंदीदा भाषा चुनें',
      continueToApp: 'ArtisanHub पर जाएं',
      welcomeMessage: 'स्थानीय कारीगरों के लिए AI-संचालित मार्केटप्लेस में आपका स्वागत है'
      ,landingTagline: 'AI-संचालित मार्केटप्लेस'
      ,landingHeadline: 'खोजें असली हस्तशिल्प कृतियाँ'
      ,landingSub: 'स्थानीय कारीगरों से जुड़ें, AI की मदद से उत्पाद छवियाँ बेहतर करें और मौसमी बिक्री की योजना बनाएं।'
      ,dashboard: 'डैशबोर्ड'
      ,logout: 'लॉगआउट'
      ,discoverShop: 'डिस्कवर और खरीदें'
      ,brandBoost: 'ब्रांड बूस्ट'
      ,upcomingFestivals: 'आगामी त्यौहार'
      ,customerNote: 'यदि आप ग्राहक हैं, कृपया हमारे डिस्कवर सेक्शन पर जाएं।'
      ,goToDiscover: 'डिस्कवर पर जाएं'
      ,dismiss: 'हटाएँ'
      ,add: 'जोड़ें'
      ,noProducts: 'इस फ़िल्टर से कोई उत्पाद मेल नहीं खाता।'
      ,noItems: 'कोई वस्तु नहीं'
      ,total: 'कुल'
      ,clear: 'साफ़ करें'
    },
    es: {
      home: 'Inicio',
      profile: 'Perfil',
      auth: 'Iniciar Sesión',
      ai: 'Asistente IA',
      search: 'Buscar productos...',
      cart: 'Carrito',
      orders: 'Pedidos',
      brandName: 'Nombre de Marca',
      logo: 'Logo',
      story: 'Historia de Marca',
      tools: 'Herramientas',
      festiveCalendar: 'Calendario Festivo',
      sales: 'Análisis de Ventas',
      sellOnPlatforms: 'Vender en Otras Plataformas',
      addProduct: 'Agregar Producto',
      enhanceImage: 'Mejorar Imagen del Producto',
      priceAI: 'Sugerencia de Precio IA',
      voiceAssistant: 'Asistente de Voz',
      multiModalAI: 'IA Multi-Modal',
      signIn: 'Iniciar Sesión',
      register: 'Registrarse',
      email: 'Correo',
      password: 'Contraseña',
      name: 'Nombre',
      selectLanguage: 'Seleccionar Idioma',
      chooseLanguage: 'Elige Tu Idioma',
      selectPreferred: 'Selecciona tu idioma preferido para continuar',
      continueToApp: 'Continuar a ArtisanHub',
      welcomeMessage: 'Bienvenido al Mercado con IA para Artesanos Locales'
      ,landingTagline: 'Mercado impulsado por IA'
      ,landingHeadline: 'Descubre Artesanías Auténticas'
      ,landingSub: 'Conecta con artesanos locales, mejora imágenes de producto con IA y planifica ventas estacionales con nuestras herramientas.'
      ,dashboard: 'Panel'
      ,logout: 'Cerrar sesión'
      ,discoverShop: 'Descubrir y Comprar'
      ,brandBoost: 'Impulso de Marca'
      ,upcomingFestivals: 'Próximos Festivos'
      ,customerNote: 'Si eres cliente, ve a la sección Descubrir.'
      ,goToDiscover: 'Ir a Descubrir'
      ,dismiss: 'Cerrar'
      ,add: 'Agregar'
      ,noProducts: 'Ningún producto coincide con este filtro.'
      ,noItems: 'Sin artículos'
      ,total: 'Total'
      ,clear: 'Limpiar'
    }
  };

  const t = (key) => translations[language][key] || key;

  const changeLanguage = (newLanguage) => {
    setLanguage(newLanguage);
    setIsLanguageSelected(true);
  };

  const selectInitialLanguage = (selectedLanguage) => {
    setLanguage(selectedLanguage);
    setIsLanguageSelected(true);
  };

  return (
    <LanguageContext.Provider value={{ 
      language, 
      changeLanguage, 
      selectInitialLanguage,
      isLanguageSelected,
      t 
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

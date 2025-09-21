import React, { useState, useEffect } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { useProducts } from '../context/productContextCore';
import { generateGeminiText, geminiAvailable } from '../services/aiClient';
import { generateImageDataUrl, imageModelAvailable } from '../services/imageClient';
import { BRAND_NAME_SYSTEM, buildSingleBrandNamePrompt } from '../services/aiBrandPrompts';
import { 
  Edit, 
  Upload, 
  Calendar, 
  TrendingUp, 
  ExternalLink, 
  Plus, 
  Image, 
  DollarSign,
  Sparkles,
  BarChart3,
  Settings
} from 'lucide-react';
import './Profile.css';

const Profile = () => {
  const { t, language, changeLanguage } = useLanguage();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('brand');
  
  
  // Brand information state
  const [brandInfo, setBrandInfo] = useState({
    name: '',
    logo: null,
    story: ''
  });

  // AI generation states
  // Separate chat instances for Brand Name and Brand Story
  const [showNameAIModal, setShowNameAIModal] = useState(false);
  const [nameChatInput, setNameChatInput] = useState('');
  const [nameChatMessages, setNameChatMessages] = useState([]); // {role:'user'|'ai', text}
  const [nameChatLoading, setNameChatLoading] = useState(false);

  const [showStoryAIModal, setShowStoryAIModal] = useState(false);
  const [storyChatInput, setStoryChatInput] = useState('');
  const [storyChatMessages, setStoryChatMessages] = useState([]);
  const [storyChatLoading, setStoryChatLoading] = useState(false);
  const [logoGenLoading, setLogoGenLoading] = useState(false);
  const [showLogoPrompt, setShowLogoPrompt] = useState(false);
  const [logoPrompt, setLogoPrompt] = useState('');

  // Product management
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
  image: null,
  category: 'Textiles'
  });
  const { addProduct: addGlobalProduct } = useProducts();

  // Mock Sales Snapshot
  const [salesSnapshot, setSalesSnapshot] = useState({
    units: 0,
    revenue: 0,
    profitMargin: 0,
    orders: 0,
    aov: 0,
    conversion: 0,
    yoy: 0,
    topProduct: null,
    currency: '$',
  });

  const fmtInt = (n) => Math.round(n).toLocaleString();
  const fmtCurrency = (n) => (salesSnapshot.currency || '$') + Math.round(n).toLocaleString();
  const fmtPercent = (n, digits = 0) => `${n.toFixed(digits)}%`;

  const parseNumericPrice = (val) => {
    if (val == null) return 0;
    const str = String(val);
    const num = parseFloat(str.replace(/[^0-9.]/g, ''));
    return Number.isFinite(num) ? num : 0;
  };

  const generateSalesSnapshot = () => {
    const pCount = products?.length || 0;
    const units = Math.max(12, Math.floor((pCount || 3) * 7 + Math.random() * 24));

    // Detect currency preference: INR if any price has '₹' or average is distinctly high
    const sumRaw = pCount > 0 ? products.reduce((acc, p) => acc + parseNumericPrice(p.price), 0) : 0;
    const avgRaw = pCount > 0 ? sumRaw / pCount : 0;
    const hasRupeeSymbol = pCount > 0 ? products.some(p => typeof p.price === 'string' && p.price.includes('₹')) : false;
    const isINR = hasRupeeSymbol || avgRaw > 200; // simple heuristic

    let avgPrice;
    if (isINR) {
      avgPrice = avgRaw || (1200 + Math.random() * 3000); // ₹1200 - ₹4200 fallback
      avgPrice = Math.min(Math.max(avgPrice, 500), 7000);
    } else {
      avgPrice = avgRaw || (32 + Math.random() * 58); // $32 - $90 fallback
      avgPrice = Math.min(Math.max(avgPrice, 12), 120);
    }

    const revenue = Math.round(units * avgPrice * (0.92 + Math.random() * 0.16));
    const orders = Math.max(10, Math.floor(units * (0.68 + Math.random() * 0.28)));
    const aov = revenue / Math.max(1, orders);
    const profitMargin = 24 + Math.random() * 18; // 24% - 42%
    const conversion = 1.1 + Math.random() * 3.2; // 1.1% - 4.3%
    const yoy = -4 + Math.random() * 36; // -4% to +32%
    const topProduct = pCount > 0 ? products[(units + orders) % pCount] : null;

    setSalesSnapshot({
      units,
      revenue,
      profitMargin,
      orders,
      aov,
      conversion,
      yoy,
      topProduct,
      currency: isINR ? '₹' : '$',
    });
  };

  useEffect(() => {
    // Generate lightweight mock metrics whenever products or user changes
    generateSalesSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, user]);

  // Settings states
  const [settings, setSettings] = useState({
    sellOnOtherPlatforms: false,
    autoSync: false,
    notifications: true,
    marketingEmails: true,
    theme: 'light'
  });

  // Basic account preferences (would normally come from backend)
  const [accountPrefs, setAccountPrefs] = useState({
    displayName: user?.name || 'Artisan',
    email: user?.email || 'user@example.com'
  });

  // Apply theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
    } else {
      root.removeAttribute('data-theme');
      document.body.classList.remove('dark');
    }
  }, [settings.theme]);

  const updateAccountPref = (field, value) => {
    setAccountPrefs(prev => ({ ...prev, [field]: value }));
  };

  const handleSettingsToggle = (field) => {
    setSettings(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleThemeChange = () => {
    setSettings(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const saveAccountPrefs = () => {
    // Placeholder save (would call API)
    alert('Preferences saved');
  };

  const handleBrandInfoChange = (field, value) => {
    setBrandInfo(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Openers for separate AI modals
  const openNameAI = () => {
    setShowNameAIModal(true);
    if (nameChatMessages.length === 0) {
      setNameChatMessages([
        { role: 'ai', text: 'Describe what you sell, your style, materials, audience, or inspiration. I will craft concise, memorable brand name ideas for you.' }
      ]);
    }
  };

  const openStoryAI = () => {
    setShowStoryAIModal(true);
    if (storyChatMessages.length === 0) {
      setStoryChatMessages([
        { role: 'ai', text: 'Tell me about your craft, traditions, materials, and the feelings you want to evoke. I will write an expressive, sensory brand story for you.' }
      ]);
    }
  };

  // Send handlers for each chat
  const sendNameChat = async () => {
    if (!nameChatInput.trim()) return;
    const userMsg = { role: 'user', text: nameChatInput.trim() };
    setNameChatMessages(prev => [...prev, userMsg]);
    setNameChatInput('');
    setNameChatLoading(true);
    try {
      const systemInstruction = BRAND_NAME_SYSTEM;
      const prompt = buildSingleBrandNamePrompt(userMsg.text);
      let aiText;
      if (geminiAvailable()) {
        aiText = await generateGeminiText(prompt, {
          systemInstruction,
          maxOutputTokens: 20,
          temperature: 0.85,
          tone: 'brand naming strategist',
          minParagraphs: 1,
          variation: 0.2,
          bullets: false,
        });
      } else {
        aiText = 'Handmade Haven, Crafted Origins, Heritage Looms, Artisan Essence, Timeless Roots';
      }
      setNameChatMessages(prev => [...prev, { role: 'ai', text: aiText }]);
    } catch (e) {
      setNameChatMessages(prev => [...prev, { role: 'ai', text: 'Error: ' + e.message }]);
    } finally {
      setNameChatLoading(false);
    }
  };

  const sendStoryChat = async () => {
    if (!storyChatInput.trim()) return;
    const userMsg = { role: 'user', text: storyChatInput.trim() };
    setStoryChatMessages(prev => [...prev, userMsg]);
    setStoryChatInput('');
    setStoryChatLoading(true);
    try {
      const promptBase = 'Write an expressive artisan brand story in 3–4 short paragraphs: 1) Origin & inspiration, 2) Craft process & materials, 3) Values & customer promise, 4) Optional vision. Use vivid, sensory language with specific imagery; avoid clichés and marketing buzzwords; keep sentences varied and flowing.';
      const prompt = `${promptBase}\nUser description: ${userMsg.text}`;
      let aiText;
      if (geminiAvailable()) {
        aiText = await generateGeminiText(prompt, {
          maxOutputTokens: 650,
          temperature: 0.9,
          tone: 'evocative, warm, sensory brand storyteller',
          minParagraphs: 3,
          variation: 0.4,
          bullets: false,
        });
      } else {
        aiText = 'Under the soft glow of a single lamp, our first piece took shape—linen whispering under steady hands, the room scented with warm wood and resin. What began as a way to honor the quiet beauty of handmade work grew into a promise: to make objects that carry time in their seams.\n\nWe work slowly. Natural fibers, raw edges, and kiln-fired glazes hold tiny, intentional variations—the kind of details that invite touch and tell of human presence. Every curve is guided by the eye, every stitch anchored by memory: grandparents’ tools, markets at dawn, the hush before a festival begins.\n\nWe believe objects can steady a home. Our pieces are made to live with you—aging gracefully, mending well, whispering stories rather than shouting for attention. When you choose our work, you welcome in something gentle and lasting—crafted with care, meant for everyday rituals, and yours to pass on.';
      }
      setStoryChatMessages(prev => [...prev, { role: 'ai', text: aiText }]);
    } catch (e) {
      setStoryChatMessages(prev => [...prev, { role: 'ai', text: 'Error: ' + e.message }]);
    } finally {
      setStoryChatLoading(false);
    }
  };

  // Apply handlers
  const applyNameAIResult = (text) => {
    if (!text) return;
    const cleaned = text.replace(/["'`]/g, '').replace(/[\s\u200B]+$/, '').replace(/\.$/, '').trim();
    handleBrandInfoChange('name', cleaned);
    setShowNameAIModal(false);
  };

  const applyStoryAIResult = (text) => {
    if (!text) return;
    handleBrandInfoChange('story', text.trim());
    setShowStoryAIModal(false);
  };

  const handleAddProduct = () => {
    if (newProduct.name && newProduct.price) {
      const product = {
        id: Date.now(),
        ...newProduct,
  imageUrl: newProduct.image ? URL.createObjectURL(newProduct.image) : null,
        dateAdded: new Date().toISOString()
      };
      setProducts(prev => [...prev, product]);
  addGlobalProduct(product);
      setNewProduct({ name: '', description: '', price: '', image: null, category: 'Textiles' });
    }
  };

  const renderBrandSection = () => (
    <div className="profile-section">
      <h3>Brand Information</h3>
      
      <div className="brand-field">
        <label>{t('brandName')}</label>
        <div className="ai-input-group">
          <input
            type="text"
            value={brandInfo.name}
            onChange={(e) => handleBrandInfoChange('name', e.target.value)}
            placeholder="Enter your brand name or generate with AI"
          />
          <button 
            className="ai-generate-btn"
            type="button"
            onClick={() => openNameAI()}
          >
            <Sparkles size={16} />
            AI Generate
          </button>
        </div>
      </div>

      <div className="brand-field">
        <label>{t('logo')}</label>
        <div className="logo-upload single">
          <input
            type="file"
            accept="image/*"
            id="logo-upload"
            hidden
            onChange={(e) => {
              const file = e.target.files && e.target.files[0];
              if (file) handleBrandInfoChange('logo', file);
            }}
          />
          <label htmlFor="logo-upload" className={`logo-preview ${brandInfo.logo ? 'has-image' : ''}`}>
            {brandInfo.logo ? (
              <img src={URL.createObjectURL(brandInfo.logo)} alt="Logo preview" />
            ) : (
              <Upload size={32} />
            )}
          </label>
          <button className="ai-generate-btn alt" type="button" disabled={logoGenLoading} onClick={()=>{
            setLogoPrompt('');
            setShowLogoPrompt(true);
          }}>
            <Sparkles size={16} />
            {logoGenLoading ? 'Generating…' : 'Generate with AI'}
          </button>
        </div>
      </div>

      <div className="brand-field">
        <label>{t('story')}</label>
        <div className="story-input-group">
          <textarea
            value={brandInfo.story}
            onChange={(e) => handleBrandInfoChange('story', e.target.value)}
            placeholder="Tell your brand story or generate with AI"
            rows={4}
          />
          <button 
            className="ai-generate-btn"
            type="button"
            onClick={() => openStoryAI()}
          >
            <Sparkles size={16} />
            AI Generate
          </button>
        </div>
      </div>
    </div>
  );

  const renderToolsSection = () => (
    <div className="profile-section">
      <h3>{t('tools')} (Seller Only)</h3>
      
      <div className="tools-grid">
        <div className="tool-card">
          <div className="tool-header">
            <Calendar size={24} />
            <h4>{t('festiveCalendar')}</h4>
          </div>
          <p>AI tracks upcoming festivals and creates sales strategies</p>
          <div className="tool-content">
            <div className="upcoming-events">
              <h5>Upcoming Opportunities:</h5>
              <ul>
                <li>🎃 Halloween - Oct 31 (15 days)</li>
                <li>🪔 Diwali - Nov 12 (27 days)</li>
                <li>🎄 Christmas - Dec 25 (70 days)</li>
              </ul>
            </div>
            <button className="tool-action-btn">
              <Sparkles size={16} />
              Generate Strategy
            </button>
          </div>
        </div>

        <div className="tool-card">
          <div className="tool-header">
            <TrendingUp size={24} />
            <h4>{t('sales')}</h4>
          </div>
          <p>AI-powered sales analytics and insights</p>
          <div className="tool-content">
            <div className="sales-stats">
              <div className="stat">
                <span className="stat-label">This Month</span>
                <span className="stat-value">{fmtInt(salesSnapshot.units)} products sold</span>
              </div>
              <div className="stat">
                <span className="stat-label">Revenue</span>
                <span className="stat-value">{fmtCurrency(salesSnapshot.revenue)}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Avg Profit</span>
                <span className="stat-value">{fmtPercent(salesSnapshot.profitMargin)}</span>
              </div>
            </div>
            <div className="mini-stats" style={{display:'grid',gridTemplateColumns:'repeat(4, minmax(0,1fr))',gap:'10px',marginTop:'10px'}}>
              <div className="mini" style={{display:'flex',flexDirection:'column'}}>
                <span className="stat-label">Orders</span>
                <strong>{fmtInt(salesSnapshot.orders)}</strong>
              </div>
              <div className="mini" style={{display:'flex',flexDirection:'column'}}>
                <span className="stat-label">AOV</span>
                <strong>{fmtCurrency(salesSnapshot.aov)}</strong>
              </div>
              <div className="mini" style={{display:'flex',flexDirection:'column'}}>
                <span className="stat-label">Conversion</span>
                <strong>{fmtPercent(salesSnapshot.conversion, 1)}</strong>
              </div>
              <div className="mini" style={{display:'flex',flexDirection:'column'}}>
                <span className="stat-label">YoY</span>
                <strong>{salesSnapshot.yoy >= 0 ? '+' : ''}{fmtPercent(Math.abs(salesSnapshot.yoy), 0)}</strong>
              </div>
            </div>
            {salesSnapshot.topProduct && (
              <div className="top-product-hint" style={{marginTop:'10px',fontSize:'12px',opacity:0.85}}>
                Top product: <strong>{salesSnapshot.topProduct.name}</strong>
              </div>
            )}
            <button className="tool-action-btn">
              <BarChart3 size={16} />
              View Analytics
            </button>
            <div style={{marginTop:'8px', display:'flex', gap:'8px'}}>
              <button className="tool-action-btn" onClick={generateSalesSnapshot}>
                <Sparkles size={16} />
                Refresh Mock Data
              </button>
            </div>
          </div>
        </div>

        <div className="tool-card">
          <div className="tool-header">
            <ExternalLink size={24} />
            <h4>{t('sellOnPlatforms')}</h4>
          </div>
          <p>Automatically sync products to other platforms</p>
          <div className="tool-content">
            <div className="platform-toggle inline">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.sellOnOtherPlatforms}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    sellOnOtherPlatforms: e.target.checked
                  }))}
                />
                <span className="toggle-slider" aria-hidden="true"></span>
              </label>
              <div className="toggle-text">
                <strong>Multi-Platform Sync</strong>
                <span className="toggle-sub">Push listings to Etsy & more automatically.</span>
              </div>
            </div>
            <div className="connected-platforms">
              <span>Connected: Etsy, Amazon Handmade</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderProductsSection = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Product Management</h3>
        <button className="add-product-btn" onClick={() => setActiveTab('add-product')}>
          <Plus size={16} />
          {t('addProduct')}
        </button>
      </div>
      
      <div className="products-grid">
        {products.map(product => (
          <div key={product.id} className="product-item">
            <div className="product-image-placeholder">
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'6px'}} />
              ) : (
                <Image size={32} />
              )}
            </div>
            <div className="product-details">
              <h4>{product.name}</h4>
              <p>₹{product.price}</p>
              <span className="product-date">
                Added: {new Date(product.dateAdded).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))}
        
        {products.length === 0 && (
          <div className="empty-products">
            <p>No products added yet. Start by adding your first product!</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderAddProductSection = () => (
    <div className="profile-section">
      <h3>Add New Product</h3>
      
      <div className="add-product-form">
        <div className="form-group">
          <label>Product Name</label>
          <input
            type="text"
            value={newProduct.name}
            onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter product name"
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            value={newProduct.description}
            onChange={(e) => setNewProduct(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Describe your product"
            rows={3}
          />
        </div>

        <div className="form-group">
          <label>Category</label>
          <select
            value={newProduct.category}
            onChange={(e) => setNewProduct(prev => ({ ...prev, category: e.target.value }))}
          >
            <option value="Textiles">Textiles</option>
            <option value="Pottery">Pottery</option>
            <option value="Woodwork">Woodwork</option>
            <option value="Jewelry">Jewelry</option>
            <option value="Custom">Custom</option>
          </select>
        </div>

        <div className="form-group">
          <label>Product Image</label>
          <div className="image-upload-section">
            <input 
              type="file" 
              accept="image/*" 
              id="product-image" 
              hidden 
              onChange={(e) => {
                const file = e.target.files && e.target.files[0];
                if(file){
                  setNewProduct(prev => ({ ...prev, image: file }));
                }
              }}
            />
            <label htmlFor="product-image" className="product-image-upload" title="Upload product image" style={{position:'relative', overflow:'hidden'}}>
              {newProduct.image ? (
                <img src={URL.createObjectURL(newProduct.image)} alt="Preview" style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover'}} />
              ) : (
                <Upload size={28} />
              )}
            </label>
            <button className="enhance-btn">
              <Image size={16} />
              {t('enhanceImage')}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>Price</label>
          <div className="price-input-group">
            <input
              type="number"
              value={newProduct.price}
              onChange={(e) => setNewProduct(prev => ({ ...prev, price: e.target.value }))}
              placeholder="0.00"
              step="0.01"
            />
            <button 
              className="ai-price-btn"
              onClick={() => alert('AI pricing coming soon')}
            >
              <DollarSign size={16} />
              {t('priceAI')}
            </button>
          </div>
        </div>

        <div className="form-actions">
          <button className="cancel-btn" onClick={() => setActiveTab('products')}>
            Cancel
          </button>
          <button className="save-btn" onClick={handleAddProduct}>
            Add Product
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-header">
          <h1>Profile Dashboard</h1>
          <p>Welcome back, {user?.name || 'Artisan'}!</p>
        </div>

        <div className="profile-tabs">
          <button 
            className={`tab-btn ${activeTab === 'brand' ? 'active' : ''}`}
            onClick={() => setActiveTab('brand')}
          >
            Brand Info
          </button>
          <button 
            className={`tab-btn ${activeTab === 'tools' ? 'active' : ''}`}
            onClick={() => setActiveTab('tools')}
          >
            {t('tools')}
          </button>
          <button 
            className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            Products
          </button>
          <button 
            className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={16} />
            Settings
          </button>
        </div>

        <div className="profile-content">
          {activeTab === 'brand' && renderBrandSection()}
          {activeTab === 'tools' && renderToolsSection()}
          {activeTab === 'products' && renderProductsSection()}
          {activeTab === 'add-product' && renderAddProductSection()}
          {activeTab === 'settings' && (
            <div className="profile-section settings-panel">
              <h3>Settings</h3>

              <div className="settings-grid">
                {/* Account */}
                <div className="settings-card">
                  <div className="settings-card-header">
                    <h4>Account</h4>
                    <span className="settings-sub">Profile & identity</span>
                  </div>
                  <div className="settings-field">
                    <label htmlFor="displayName">Display Name</label>
                    <input
                      id="displayName"
                      type="text"
                      value={accountPrefs.displayName}
                      onChange={(e) => updateAccountPref('displayName', e.target.value)}
                      placeholder="Your public name"
                    />
                  </div>
                  <div className="settings-field">
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" value={accountPrefs.email} disabled />
                    <small className="field-hint">Email changes require support request.</small>
                  </div>
                  <div className="settings-actions">
                    <button type="button" className="save-btn small" onClick={saveAccountPrefs}>Save</button>
                  </div>
                </div>

                {/* Preferences */}
                <div className="settings-card">
                  <div className="settings-card-header">
                    <h4>Preferences</h4>
                    <span className="settings-sub">Localization & appearance</span>
                  </div>
                  <div className="settings-field inline">
                    <label htmlFor="languageSelect">Language</label>
                    <select
                      id="languageSelect"
                      value={language}
                      onChange={(e) => changeLanguage(e.target.value)}
                    >
                      <option value="en">English</option>
                      <option value="hi">हिन्दी</option>
                      <option value="es">Español</option>
                    </select>
                  </div>
                  <div className="settings-field toggle-row">
                    <div className="toggle-text-block">
                      <label>Dark Theme</label>
                      <span className="toggle-sub">Switch interface theme</span>
                    </div>
                    <label className="toggle-switch small">
                      <input
                        type="checkbox"
                        checked={settings.theme === 'dark'}
                        onChange={handleThemeChange}
                      />
                      <span className="toggle-slider" aria-hidden="true" />
                    </label>
                  </div>
                </div>

                {/* Notifications */}
                <div className="settings-card">
                  <div className="settings-card-header">
                    <h4>Notifications</h4>
                    <span className="settings-sub">Stay informed</span>
                  </div>
                  <div className="settings-field toggle-row">
                    <div className="toggle-text-block">
                      <label>Platform Updates</label>
                      <span className="toggle-sub">Product & feature announcements</span>
                    </div>
                    <label className="toggle-switch small">
                      <input
                        type="checkbox"
                        checked={settings.notifications}
                        onChange={() => handleSettingsToggle('notifications')}
                      />
                      <span className="toggle-slider" aria-hidden="true" />
                    </label>
                  </div>
                  <div className="settings-field toggle-row">
                    <div className="toggle-text-block">
                      <label>Marketing Emails</label>
                      <span className="toggle-sub">Occasional tips to grow sales</span>
                    </div>
                    <label className="toggle-switch small">
                      <input
                        type="checkbox"
                        checked={settings.marketingEmails}
                        onChange={() => handleSettingsToggle('marketingEmails')}
                      />
                      <span className="toggle-slider" aria-hidden="true" />
                    </label>
                  </div>
                </div>

                {/* Integrations */}
                <div className="settings-card">
                  <div className="settings-card-header">
                    <h4>Integrations</h4>
                    <span className="settings-sub">External platforms</span>
                  </div>
                  <div className="settings-field toggle-row">
                    <div className="toggle-text-block">
                      <label>Multi-Platform Sync</label>
                      <span className="toggle-sub">Sync listings to Etsy & more</span>
                    </div>
                    <label className="toggle-switch small">
                      <input
                        type="checkbox"
                        checked={settings.sellOnOtherPlatforms}
                        onChange={() => handleSettingsToggle('sellOnOtherPlatforms')}
                      />
                      <span className="toggle-slider" aria-hidden="true" />
                    </label>
                  </div>
                  <div className="settings-field toggle-row">
                    <div className="toggle-text-block">
                      <label>Auto Sync</label>
                      <span className="toggle-sub">Push updates automatically</span>
                    </div>
                    <label className="toggle-switch small">
                      <input
                        type="checkbox"
                        checked={settings.autoSync}
                        onChange={() => handleSettingsToggle('autoSync')}
                      />
                      <span className="toggle-slider" aria-hidden="true" />
                    </label>
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="settings-card danger">
                  <div className="settings-card-header">
                    <h4>Danger Zone</h4>
                    <span className="settings-sub">Irreversible actions</span>
                  </div>
                  <p className="danger-text">Delete account will remove all products and data. This cannot be undone.</p>
                  <button
                    type="button"
                    className="danger-btn"
                    onClick={() => window.confirm('Are you sure? This cannot be undone.') && alert('Deletion flow not implemented')}>
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Floating quick-add product button (artisan only) */}
      {user?.userType === 'artisan' && activeTab !== 'add-product' && (
        <button
          className="floating-add-btn"
          aria-label="Quick add product"
          onClick={() => setActiveTab('add-product')}
        >
          <Plus size={24} />
        </button>
      )}
      {showNameAIModal && (
        <div className="ai-modal-overlay" role="dialog" aria-modal="true">
          <div className="ai-modal">
            <div className="ai-modal-header">
              <h4>AI Brand Name Assistant</h4>
              <button className="ai-close" onClick={() => setShowNameAIModal(false)}>×</button>
            </div>
            <div className="ai-chat-window">
              {nameChatMessages.map((m,i)=>(
                <div key={i} className={`chat-msg ${m.role}`}>{m.text}</div>
              ))}
              {nameChatLoading && <div className="chat-msg ai">Thinking...</div>}
            </div>
            <div className="ai-chat-input">
              <input
                type="text"
                placeholder={'Describe your crafts to get name ideas...'}
                value={nameChatInput}
                onChange={e=>setNameChatInput(e.target.value)}
                onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); sendNameChat(); } }}
              />
              <button onClick={sendNameChat} disabled={nameChatLoading || !nameChatInput.trim()}>Send</button>
            </div>
            <div className="ai-modal-actions">
              <button className="apply-btn" disabled={nameChatMessages.filter(m=>m.role==='ai').length===0} onClick={()=>{
                const lastAI = [...nameChatMessages].reverse().find(m=>m.role==='ai');
                applyNameAIResult(lastAI?.text || '');
              }}>Use Result</button>
              <button className="cancel-btn" onClick={()=>setShowNameAIModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showStoryAIModal && (
        <div className="ai-modal-overlay" role="dialog" aria-modal="true">
          <div className="ai-modal">
            <div className="ai-modal-header">
              <h4>AI Brand Story Assistant</h4>
              <button className="ai-close" onClick={() => setShowStoryAIModal(false)}>×</button>
            </div>
            <div className="ai-chat-window">
              {storyChatMessages.map((m,i)=>(
                <div key={i} className={`chat-msg ${m.role}`}>{m.text}</div>
              ))}
              {storyChatLoading && <div className="chat-msg ai">Thinking...</div>}
            </div>
            <div className="ai-chat-input">
              <input
                type="text"
                placeholder={'Describe your brand to craft a story...'}
                value={storyChatInput}
                onChange={e=>setStoryChatInput(e.target.value)}
                onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); sendStoryChat(); } }}
              />
              <button onClick={sendStoryChat} disabled={storyChatLoading || !storyChatInput.trim()}>Send</button>
            </div>
            <div className="ai-modal-actions">
              <button className="apply-btn" disabled={storyChatMessages.filter(m=>m.role==='ai').length===0} onClick={()=>{
                const lastAI = [...storyChatMessages].reverse().find(m=>m.role==='ai');
                applyStoryAIResult(lastAI?.text || '');
              }}>Use Result</button>
              <button className="cancel-btn" onClick={()=>setShowStoryAIModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {showLogoPrompt && (
        <div className="ai-modal-overlay" role="dialog" aria-modal="true">
          <div className="ai-modal">
            <div className="ai-modal-header">
              <h4>Generate Logo with AI</h4>
              <button className="ai-close" onClick={()=>!logoGenLoading && setShowLogoPrompt(false)}>×</button>
            </div>
            <div className="ai-chat-window" style={{gap:'10px'}}>
              <div className="chat-msg ai" style={{whiteSpace:'normal'}}>
                Describe the image you need (style, symbol, mood, colors). Example: "Minimal line-art lotus icon, warm clay palette, high contrast, no text".
              </div>
              <textarea
                rows={3}
                value={logoPrompt}
                onChange={e=>setLogoPrompt(e.target.value)}
                placeholder={`e.g., Minimal line-art lotus icon, warm terracotta & cream, high contrast, no text\nSuggestion: Clean minimal flat circular logo icon for "${(brandInfo.name||'artisan brand').toString().trim()}"`}
                style={{
                  width: '100%',
                  backgroundColor: '#0f172a',
                  color: '#e5e7eb',
                  border: '1px solid #334155',
                  padding: '10px',
                  borderRadius: '6px'
                }}
                autoFocus
              />
            </div>
            <div className="ai-modal-actions">
              <button className="cancel-btn" onClick={()=>!logoGenLoading && setShowLogoPrompt(false)}>Cancel</button>
              <button className="apply-btn" disabled={logoGenLoading} onClick={async()=>{
                try {
                  if(!imageModelAvailable()){
                    alert('Missing VITE_GEMINI_API_KEY for image generation.');
                    return;
                  }
                  setLogoGenLoading(true);
                  const brand = (brandInfo.name||'artisan brand').toString().trim();
                  const context = (brandInfo.story||'').toString().slice(0,180);
                  const userLine = logoPrompt?.toString().trim();
                  const prompt = [
                    `Create a ${userLine || 'clean minimal flat circular logo icon'} for "${brand}"`,
                    'Rules: artisan/handcrafted feel; simple geometric; high contrast; centered symbol; no text; single icon; square aspect preferred.',
                    context ? `Context: ${context}` : ''
                  ].filter(Boolean).join('\n');
                  const { dataUrl, mimeType } = await generateImageDataUrl(prompt);
                  const resp = await fetch(dataUrl);
                  const blob = await resp.blob();
                  const ext = (mimeType?.split('/')[1]) || 'png';
                  const file = new File([blob], `logo.${ext}`, { type: mimeType||'image/png' });
                  handleBrandInfoChange('logo', file);
                  setShowLogoPrompt(false);
                } catch(e){
                  console.error('Logo generation failed', e);
                  alert('Logo generation failed: ' + (e.message||'Unknown error'));
                } finally {
                  setLogoGenLoading(false);
                }
              }}>{logoGenLoading ? 'Generating…' : 'Generate'}</button>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default Profile;

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useProducts } from '../context/productContextCore';
import { useCart } from '../hooks/useCart';
import AIAssistant from './AIAssistant';
import { ShoppingCart, Bot, Plus, Compass, X, Upload, Sparkles, Calendar as CalIcon, Wand2, BarChart3, ExternalLink } from 'lucide-react';
import { calendarAvailable, fetchCalendarEvents } from '../services/calendarClient';
import { useNavigate } from 'react-router-dom';
import './ArtisanDashboard.css';

// Simple INR formatter shared locally
const formatINR = (value) => {
  const num = Number(value) || 0;
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num); } catch { return '₹' + num.toFixed(2); }
};

const categories = ['Textiles','Pottery','Woodwork','Jewelry','Custom'];

const ArtisanDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { products, addProduct } = useProducts();
  const { addToCart, cartItems, removeFromCart, updateQuantity, clearCart } = useCart();
  const [active, setActive] = useState('ai'); // 'ai' | 'discover' | 'add' | 'tool'
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All'); // new filter state
  const [newProduct, setNewProduct] = useState({ name:'', price:'', category:'Textiles', image:null, imageUrl:'' });
  // Inline enhancement states for Add Product form (separate from standalone enhancer tool)
  const [inlineEnhancedUrl, setInlineEnhancedUrl] = useState(null);
  const [inlineEnhancing, setInlineEnhancing] = useState(false);
  const [inlineApplied, setInlineApplied] = useState(false);
  const [enhanceSrc, setEnhanceSrc] = useState(null);
  const [enhancedSrc, setEnhancedSrc] = useState(null);
  const [enhancing, setEnhancing] = useState(false);
  const [enhancePrompt, setEnhancePrompt] = useState('');
  const [toolDrawerOpen, setToolDrawerOpen] = useState(false);
  const [selectedTool, setSelectedTool] = useState('calendar'); // calendar | enhancer | sales | brand
  const [festiveEvents, setFestiveEvents] = useState(null); // null = unknown, [] = none
  const [festiveLoading, setFestiveLoading] = useState(false);
  const [festiveError, setFestiveError] = useState('');
  const [showCustomerNote, setShowCustomerNote] = useState(true);

  // Mock Sales Snapshot (INR-focused)
  const [salesSnap, setSalesSnap] = useState({ units: 0, revenue: 0, orders: 0, aov: 0, margin: 0, conversion: 0, yoy: 0 });
  const parseNumericPrice = (val) => {
    if (val == null) return 0;
    const num = parseFloat(String(val).replace(/[^0-9.]/g, ''));
    return Number.isFinite(num) ? num : 0;
  };
  const computeSalesSnapshot = useCallback(() => {
    const pCount = products?.length || 0;
    const units = Math.max(8, Math.floor((pCount || 2) * 6 + Math.random() * 20));
    const avgRaw = pCount > 0 ? (products.reduce((s, p) => s + parseNumericPrice(p.price), 0) / pCount) : (1200 + Math.random() * 3000);
    const avgINR = Math.min(Math.max(avgRaw, 200), 9000);
    const revenue = Math.round(units * avgINR * (0.9 + Math.random() * 0.2));
    const orders = Math.max(6, Math.floor(units * (0.65 + Math.random() * 0.3)));
    const aov = revenue / Math.max(1, orders);
    const margin = 24 + Math.random() * 18; // 24% - 42%
    const conversion = 1.1 + Math.random() * 3.2; // 1.1% - 4.3%
    const yoy = -4 + Math.random() * 36; // -4% to +32%
    setSalesSnap({ units, revenue, orders, aov, margin, conversion, yoy });
  }, [products]);
  useEffect(() => { computeSalesSnapshot(); }, [computeSalesSnapshot]);

  // Fetch Google Calendar events when the Festive Calendar tool is selected (unconditional hook call)
  useEffect(() => {
    const run = async () => {
      if (selectedTool !== 'calendar') return;
      if (!calendarAvailable()) { setFestiveEvents([]); return; }
      try {
        setFestiveLoading(true); setFestiveError('');
        const events = await fetchCalendarEvents({ maxResults: 12 });
        setFestiveEvents(events);
      } catch (e) {
        console.error('Calendar fetch failed', e);
        setFestiveError(e.message || 'Failed to fetch calendar');
        setFestiveEvents([]);
      } finally {
        setFestiveLoading(false);
      }
    };
    run();
  }, [selectedTool]);

  // Dashboard is now accessible to all authenticated users; no role gate.

  const staticProducts = [
    { id:'s1', name:'Handwoven Silk Scarf', price:45.99, image:'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=300', category:'Textiles' },
    { id:'s2', name:'Ceramic Pottery Set', price:89.99, image:'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300', category:'Pottery' },
    { id:'s3', name:'Wooden Carved Bowl', price:32.5, image:'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300', category:'Woodwork' },
    { id:'s4', name:'Silver Jewelry Set', price:156, image:'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=300', category:'Jewelry' }
  ];

  const allProducts = [
    ...products.map(p => ({ id:p.id, name:p.name, price:parseFloat(p.price)||0, image: p.imageUrl || (p.image ? URL.createObjectURL(p.image) : 'https://via.placeholder.com/300x200?text=Product'), category: p.category || 'Custom' })),
    ...staticProducts
  ];

  // Apply category and text filtering
  const filtered = allProducts
    .filter(p => categoryFilter==='All' || p.category.toLowerCase() === categoryFilter.toLowerCase())
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()));

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProduct.name.trim() || !newProduct.price) return;
    addProduct({
      id: Date.now(),
      name: newProduct.name.trim(),
      price: newProduct.price,
      category: newProduct.category,
      image: newProduct.image,
      imageUrl: newProduct.imageUrl
    });
    setNewProduct({ name:'', price:'', category:'Textiles', image:null, imageUrl:'' });
    setActive('discover');
  };

  

  return (
    <div className="artisan-shell">
      <aside className="artisan-sidebar" aria-label="Artisan tools">
        <div className="logo">AH</div>
        <button className={`side-btn ${active==='ai'?'active':''}`} onClick={()=>setActive('ai')} title="AI Assistant"><Bot size={20} /></button>
        <button className={`side-btn ${active==='discover'?'active':''}`} onClick={()=>setActive('discover')} title="Discover / Shop"><Compass size={20} /></button>
        <div 
          className={`tool-drawer-trigger-wrapper ${toolDrawerOpen ? 'open' : ''}`}
          onMouseEnter={()=>setToolDrawerOpen(true)} 
          onMouseLeave={()=>setToolDrawerOpen(false)}
        >
          <button
            className={`side-btn ${(active==='tool')?'active':''}`}
            onClick={()=>{ setActive('tool'); setToolDrawerOpen(true); }}
            title="Seller Tools"
          >
            <Sparkles size={20} />
          </button>
          <div className={`tool-drawer ${toolDrawerOpen?'open':''}`}> 
            <h4>Tools</h4>
            <ul>
              <li className={selectedTool==='calendar'?'sel':''}
                  onClick={()=>{setSelectedTool('calendar'); setActive('tool'); setToolDrawerOpen(false);}}>Festive Calendar</li>
              <li className={selectedTool==='enhancer'?'sel':''}
                  onClick={()=>{setSelectedTool('enhancer'); setActive('tool'); setToolDrawerOpen(false);}}>Image Enhancer</li>
              <li className={selectedTool==='sales'?'sel':''}
                  onClick={()=>{setSelectedTool('sales'); setActive('tool'); setToolDrawerOpen(false);}}>Sales Snapshot</li>
              <li className={selectedTool==='brand'?'sel':''}
                  onClick={()=>{setSelectedTool('brand'); setActive('tool'); setToolDrawerOpen(false);}}>Brand Boost</li>
            </ul>
            <p className="drawer-hint">Hover to open • Click a tool</p>
          </div>
        </div>
        <button className={`side-btn ${active==='add'?'active':''}`} onClick={()=>setActive('add')} title="Add Product"><Plus size={20} /></button>
        <div className="grow" />
        <div
          className="sidebar-profile"
          title={(user?.displayName || user?.email || 'Profile') + ' • Click for profile'}
          onClick={()=>navigate('/profile')}
          role="button"
          tabIndex={0}
          onKeyDown={(e)=>{ if(e.key==='Enter' || e.key===' ') { e.preventDefault(); navigate('/profile'); } }}
        >
          {user?.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || 'User'} />
          ) : (
            <span className="initials">{(user?.displayName || user?.email || 'U').charAt(0).toUpperCase()}</span>
          )}
          <span className="profile-cart-badge" aria-label="Cart item count">{cartItems.reduce((s,i)=>s+i.quantity,0)}</span>
        </div>
      </aside>
      <main className="artisan-main">
        {active === 'ai' && (
          <div className="panel ai-panel">
            <h2 className="panel-title">AI Assistant</h2>
            {showCustomerNote && (
              <div
                role="note"
                aria-live="polite"
                style={{
                  margin:'0 0 12px 0',
                  padding:'12px 14px',
                  background:'#13202e',
                  border:'1px solid #223246',
                  borderRadius:'10px',
                  color:'#cfe6ff',
                  display:'flex',
                  alignItems:'center',
                  justifyContent:'space-between',
                  gap:'12px'
                }}
              >
                <span>{t('customerNote')}</span>
                <div style={{display:'flex',gap:'8px'}}>
                  <button
                    type="button"
                    onClick={() => { setActive('discover'); setShowCustomerNote(false); }}
                    style={{
                      background:'#21b1ff',
                      color:'#0b0f14',
                      border:'none',
                      borderRadius:'8px',
                      padding:'8px 12px',
                      fontWeight:600,
                      cursor:'pointer'
                    }}
                  >{t('goToDiscover')}</button>
                  <button
                    type="button"
                    onClick={() => setShowCustomerNote(false)}
                    style={{
                      background:'transparent',
                      color:'#9db3c7',
                      border:'1px solid #2a3a4f',
                      borderRadius:'8px',
                      padding:'8px 12px',
                      cursor:'pointer'
                    }}
                  >{t('dismiss')}</button>
                </div>
              </div>
            )}
            <div className="panel-body ai-wrapper">
              <AIAssistant />
            </div>
          </div>
        )}
        {active === 'discover' && (
          <div className="panel discover-panel">
            <div className="panel-header-row">
              <h2 className="panel-title">{t('discoverShop')}</h2>
              <div style={{display:'flex', gap:'12px', alignItems:'center', flexWrap:'wrap'}}>
                <div className="search-box"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t('search')} /></div>
                <select
                  value={categoryFilter}
                  onChange={e=>setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  style={{
                    background:'#1b2029',
                    border:'1px solid #262d38',
                    color:'#d1dae3',
                    padding:'10px 12px',
                    borderRadius:'10px',
                    cursor:'pointer',
                    fontSize:'14px',
                    minWidth:'150px'
                  }}
                >
                  {['All','Wood Carvings','Clothes','Pottery','Jewelry','Other'].map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="products-grid">
              {filtered.map(p => (
                <div key={p.id} className="p-card">
                  <img src={p.image} alt={p.name} />
                  <div className="p-info">
                    <h4>{p.name}</h4>
                    <span className="price">{formatINR(p.price)}</span>
                    <span className="cat">{p.category}</span>
                    <button className="add-cart" onClick={()=>addToCart(p)}><ShoppingCart size={16}/> {t('add')}</button>
                  </div>
                </div>
              ))}
              {filtered.length===0 && (
                <div style={{gridColumn:'1 / -1', textAlign:'center', padding:'40px 20px', color:'#7a8896', background:'#161a21', border:'1px dashed #262d38', borderRadius:'16px'}}>
                  {t('noProducts')}
                </div>
              )}
            </div>
            <div className="cart-panel">
              <h3>{t('cart')}</h3>
              {cartItems.length===0 && <p className="empty">{t('noItems')}</p>}
              {cartItems.map(item => (
                <div key={item.id} className="cart-line">
                  <div className="c-left">
                    <strong>{item.name}</strong>
                    <span>{formatINR(item.price)} × {item.quantity}</span>
                  </div>
                  <div className="c-actions">
                    <button onClick={()=>updateQuantity(item.id, item.quantity-1)}>-</button>
                    <button onClick={()=>updateQuantity(item.id, item.quantity+1)}>+</button>
                    <button className="rm" onClick={()=>removeFromCart(item.id)}><X size={14}/></button>
                  </div>
                </div>
              ))}
              {cartItems.length>0 && (
                <div className="cart-footer">
                  <div>{t('total')}: {formatINR(cartItems.reduce((s,i)=>s+i.price*i.quantity,0))}</div>
                  <button onClick={clearCart} className="clear-btn">{t('clear')}</button>
                </div>
              )}
            </div>
          </div>
        )}
        {active === 'add' && (
          <div className="panel add-panel">
            <h2 className="panel-title">Add Product</h2>
            <form className="add-form" onSubmit={handleAddProduct}>
              <label>Name
                <input value={newProduct.name} onChange={e=>setNewProduct(p=>({...p,name:e.target.value}))} required />
              </label>
              <label>Price (INR)
                <input type="number" step="0.01" value={newProduct.price} onChange={e=>setNewProduct(p=>({...p,price:e.target.value}))} required />
              </label>
              <label>Category
                <select value={newProduct.category} onChange={e=>setNewProduct(p=>({...p,category:e.target.value}))}>
                  {categories.map(c=> <option key={c}>{c}</option> )}
                </select>
              </label>
              <label className="img-input">Image
                <div className="img-picker">
                  <input type="file" accept="image/*" id="artisan-image" style={{display:'none'}} onChange={e=>{
                    const file = e.target.files?.[0];
                    if(file){
                      const objUrl = URL.createObjectURL(file);
                      setNewProduct(p=>({...p,image:file,imageUrl:objUrl}));
                      // reset inline enhancement state when a new image is chosen
                      setInlineEnhancedUrl(null);
                      setInlineEnhancing(false);
                      setInlineApplied(false);
                    }
                  }} />
                  <button type="button" onClick={()=>document.getElementById('artisan-image').click()} className="upload-btn"><Upload size={16}/> Choose</button>
                  {newProduct.imageUrl && (
                    <>
                      <img src={inlineApplied && inlineEnhancedUrl ? inlineEnhancedUrl : newProduct.imageUrl} alt="preview" className="preview" />
                      <div style={{display:'flex',flexDirection:'column',gap:'6px',minWidth:'140px'}}>
                        <div style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
                          <button
                            type="button"
                            className="upload-btn"
                            disabled={inlineEnhancing || !newProduct.imageUrl}
                            onClick={()=>{
                              if(!newProduct.imageUrl) return; setInlineEnhancing(true);
                              const img = new Image();
                              img.crossOrigin='anonymous';
                              img.onload=()=>{
                                try {
                                  const canvas=document.createElement('canvas');
                                  canvas.width=img.width; canvas.height=img.height;
                                  const ctx=canvas.getContext('2d');
                                  ctx.drawImage(img,0,0);
                                  const imgData=ctx.getImageData(0,0,canvas.width,canvas.height);
                                  const d=imgData.data;
                                  for(let i=0;i<d.length;i+=4){
                                    d[i]=Math.min(255,d[i]*1.08+5);
                                    d[i+1]=Math.min(255,d[i+1]*1.08+5);
                                    d[i+2]=Math.min(255,d[i+2]*1.08+5);
                                  }
                                  ctx.putImageData(imgData,0,0);
                                  const out = canvas.toDataURL('image/jpeg');
                                  setInlineEnhancedUrl(out);
                                } finally {
                                  setInlineEnhancing(false);
                                }
                              };
                              img.src = newProduct.imageUrl;
                            }}
                          >{inlineEnhancing ? 'Enhancing…' : (inlineEnhancedUrl ? 'Re-Enhance' : 'Enhance')}</button>
                          {inlineEnhancedUrl && !inlineApplied && (
                            <button
                              type="button"
                              className="upload-btn"
                              onClick={()=>{ setInlineApplied(true); setNewProduct(p=>({...p,imageUrl:inlineEnhancedUrl})); }}
                            >Use Enhanced</button>
                          )}
                          {inlineEnhancedUrl && inlineApplied && (
                            <button
                              type="button"
                              className="upload-btn"
                              onClick={()=>{ setInlineApplied(false); setNewProduct(p=>({...p,imageUrl:newProduct.image ? URL.createObjectURL(p.image) : p.imageUrl})); }}
                            >Use Original</button>
                          )}
                          {inlineEnhancedUrl && (
                            <button
                              type="button"
                              className="upload-btn"
                              onClick={()=>{ setInlineEnhancedUrl(null); setInlineApplied(false); setInlineEnhancing(false); setNewProduct(p=>({...p,imageUrl: newProduct.image ? URL.createObjectURL(p.image) : p.imageUrl })); }}
                            >Reset</button>
                          )}
                        </div>
                        {inlineEnhancedUrl && (
                          <div style={{display:'flex',gap:'8px'}}>
                            <img src={newProduct.imageUrl} alt="orig" style={{width:60,height:50,objectFit:'cover',borderRadius:8,border:'1px solid #262d38'}} />
                            <img src={inlineEnhancedUrl} alt="enhanced" style={{width:60,height:50,objectFit:'cover',borderRadius:8,border:inlineApplied?'2px solid #21b1ff':'1px solid #262d38'}} />
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </label>
              <div className="actions-row">
                <button type="submit" className="primary" disabled={!newProduct.name.trim() || !newProduct.price}>Save Product</button>
                <button type="button" onClick={()=>setActive('discover')} className="secondary">Cancel</button>
              </div>
            </form>
          </div>
        )}
        {active === 'tool' && (
          <div className="panel tools-panel">
            <h2 className="panel-title">
              {selectedTool === 'calendar' && 'Festive Calendar'}
              {selectedTool === 'enhancer' && 'Image Enhancer'}
              {selectedTool === 'sales' && 'Sales Snapshot'}
              {selectedTool === 'brand' && 'Brand Boost'}
            </h2>
            {selectedTool === 'calendar' && (
              <div className="tool-card dark single">
                <div className="tool-head"><CalIcon size={18} /> <span>Upcoming Festivals</span></div>
                {festiveLoading && <p style={{opacity:0.8}}>Loading events…</p>}
                {!festiveLoading && festiveError && (
                  <p className="mini-hint" style={{color:'#ff9a9a'}}>Calendar error: {festiveError}</p>
                )}
                <ul className="festive-list">
                  {(() => {
                    const items = (festiveEvents && festiveEvents.length) ? festiveEvents.map(ev => ({
                      key: ev.id,
                      label: ev.summary,
                      date: ev.start ? ev.start.toISOString().slice(0,10) : null,
                      link: ev.htmlLink
                    })) : [
                      { key:'s1', label:'Diwali', date:'2025-10-20' },
                      { key:'s2', label:'Christmas', date:'2025-12-25' },
                      { key:'s3', label:'New Year', date:'2025-12-31' }
                    ];
                    return items.map(ev => {
                      const ts = ev.date ? new Date(ev.date).getTime() : Date.now();
                      const days = Math.max(0, Math.ceil((ts- Date.now())/86400000));
                      return (
                        <li key={ev.key}>
                          <strong>{ev.label}</strong>
                          <span>{days}d</span>
                          {ev.link && (
                            <a href={ev.link} target="_blank" rel="noreferrer" className="ext" title="Open in Google Calendar"><ExternalLink size={14}/></a>
                          )}
                        </li>
                      );
                    });
                  })()}
                </ul>
                <p className="mini-hint">
                  {calendarAvailable()
                    ? 'Events shown from your Google Calendar.'
                    : 'Using demo dates. To enable live events, set VITE_FESTIVE_USE_GCAL=1 and provide VITE_GOOGLE_CALENDAR_API_KEY + VITE_GCAL_CALENDAR_ID.'}
                </p>
              </div>
            )}
            {selectedTool === 'enhancer' && (
              <div className="tool-card dark single">
                <div className="tool-head"><Wand2 size={18}/> <span>Image Enhancer</span></div>
                <div className="image-enhancer">
                  {!enhanceSrc && (
                    <button className="upload-zone" type="button" onClick={()=>document.getElementById('enhance-file').click()}>Upload Product Image</button>
                  )}
                  <input id="enhance-file" type="file" accept="image/*" style={{display:'none'}} onChange={e=>{
                    const f = e.target.files?.[0];
                    if(f){
                      const url = URL.createObjectURL(f);
                      setEnhanceSrc(url);
                      setEnhancedSrc(null);
                      setEnhancePrompt('');
                    }
                  }} />
                  {enhanceSrc && (
                    <div className="enhance-previews">
                      <div>
                        <span className="tag">Original</span>
                        <img src={enhanceSrc} alt="original" />
                      </div>
                      <div>
                        <span className="tag">Enhanced</span>
                        {enhancedSrc ? <img src={enhancedSrc} alt="enhanced" /> : <div className="enhanced-wait">{enhancing ? 'Enhancing...' : 'No preview yet'}</div>}
                      </div>
                    </div>
                  )}
                  {enhanceSrc && (
                    <div style={{marginTop:12, display:'grid', gap:8}}>
                      <label style={{fontSize:13, opacity:0.9}}>Describe how to enhance (e.g., "plain white background, crop to square, brighten and sharpen")</label>
                      <textarea
                        value={enhancePrompt}
                        onChange={e=>setEnhancePrompt(e.target.value)}
                        placeholder="Make the background plain white, crop to a square, brighten and sharpen"
                        style={{
                          width:'100%', minHeight:70, background:'#141a23', color:'#dfe9f5',
                          border:'1px solid #273247', borderRadius:10, padding:'10px 12px', resize:'vertical'
                        }}
                      />
                      <div style={{display:'flex', flexWrap:'wrap', gap:8}}>
                        {[
                          'plain white background, crop to square, brighten and sharpen',
                          'light neutral background, crop to square, increase contrast',
                          'blur background, brighten slightly',
                          'cool tone and sharpen',
                          'warm tone and increase contrast'
                        ].map((txt, idx) => (
                          <button key={idx} type="button" onClick={()=>setEnhancePrompt(txt)}
                            style={{
                              background:'#0f141c', border:'1px solid #253149', color:'#b8cbe2',
                              borderRadius:999, padding:'6px 10px', fontSize:12, cursor:'pointer'
                            }}>
                            {txt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="enhance-actions">
                    <button type="button" disabled={!enhanceSrc || enhancing} onClick={()=>{
                      if(!enhanceSrc) return; setEnhancing(true);
                      const optsFromText = (text)=>{
                        const s=(text||'').toLowerCase();
                        return {
                          plainWhite: /white background|plain white|catalog|studio|professional background/.test(s),
                          plainLight: /light grey|light gray|neutral background|plain background/.test(s),
                          blurBg: /blur background|bokeh/.test(s),
                          square: /crop to square|square/.test(s),
                          brighten: /brighten|exposure|lighten/.test(s),
                          contrast: /contrast/.test(s),
                          warm: /warm|golden|sunny/.test(s),
                          cool: /cool|bluish|blueish/.test(s),
                          sharpen: /sharpen|crisp/.test(s)
                        };
                      };

                      const img = new Image();
                      img.crossOrigin='anonymous';
                      img.onload=()=>{
                        const opts = optsFromText(enhancePrompt);
                        const pad = 40;
                        let outW = img.width, outH = img.height;
                        if(opts.square){
                          const size = Math.max(img.width, img.height) + pad*2;
                          outW = outH = Math.min(size, 2048);
                        }
                        const canvas=document.createElement('canvas');
                        canvas.width=outW; canvas.height=outH;
                        const ctx=canvas.getContext('2d');

                        // Background
                        if(opts.plainWhite || opts.plainLight){
                          ctx.fillStyle = opts.plainLight ? '#f3f6fa' : '#ffffff';
                          ctx.fillRect(0,0,outW,outH);
                        } else if(opts.blurBg){
                          const bgScale=Math.max(outW/img.width, outH/img.height);
                          const bw=img.width*bgScale, bh=img.height*bgScale;
                          const bx=(outW-bw)/2, by=(outH-bh)/2;
                          ctx.filter='blur(28px) brightness(1.05) saturate(1.06)';
                          ctx.drawImage(img,bx,by,bw,bh);
                          ctx.filter='none';
                        } else if(opts.square){
                          ctx.fillStyle = '#f8fafc';
                          ctx.fillRect(0,0,outW,outH);
                        }

                        // Foreground placement (contain)
                        const scale = Math.min((outW - pad*2)/img.width, (outH - pad*2)/img.height);
                        const dw = img.width*scale; const dh = img.height*scale;
                        const dx = (outW-dw)/2; const dy=(outH-dh)/2;

                        ctx.save();
                        ctx.shadowColor='rgba(0,0,0,0.12)';
                        ctx.shadowBlur=22; ctx.shadowOffsetY=8;
                        ctx.drawImage(img,dx,dy,dw,dh);
                        ctx.restore();

                        // Pixel adjustments
                        let imgData = ctx.getImageData(0,0,outW,outH);
                        let d = imgData.data;

                        const applyBC = (brightFactor, add, contrastFactor)=>{
                          // contrastFactor: 1 = no change
                          for(let i=0;i<d.length;i+=4){
                            let r=d[i], g=d[i+1], b=d[i+2];
                            // brightness
                            r = Math.min(255, r*brightFactor + add);
                            g = Math.min(255, g*brightFactor + add);
                            b = Math.min(255, b*brightFactor + add);
                            // contrast simple
                            r = Math.max(0, Math.min(255, (r-128)*contrastFactor + 128));
                            g = Math.max(0, Math.min(255, (g-128)*contrastFactor + 128));
                            b = Math.max(0, Math.min(255, (b-128)*contrastFactor + 128));
                            d[i]=r; d[i+1]=g; d[i+2]=b;
                          }
                        };

                        if(opts.brighten || opts.contrast){
                          const bf = opts.brighten ? 1.08 : 1.0;
                          const add = opts.brighten ? 6 : 0;
                          const cf = opts.contrast ? 1.08 : 1.0;
                          applyBC(bf, add, cf);
                        }

                        if(opts.warm || opts.cool){
                          for(let i=0;i<d.length;i+=4){
                            if(opts.warm){ d[i]+=8; d[i+2]-=6; }
                            if(opts.cool){ d[i]-=6; d[i+2]+=8; }
                          }
                        }

                        ctx.putImageData(imgData,0,0);

                        // Sharpen (simple 3x3 kernel)
                        if(opts.sharpen){
                          const src = ctx.getImageData(0,0,outW,outH);
                          const sd = src.data;
                          const out = ctx.createImageData(outW,outH);
                          const od = out.data;
                          const w = outW, h = outH;
                          const k = [0,-1,0,-1,5,-1,0,-1,0];
                          for(let y=1;y<h-1;y++){
                            for(let x=1;x<w-1;x++){
                              let r=0,g=0,b=0;
                              let idx=(y*w+x)*4;
                              for(let ky=-1;ky<=1;ky++){
                                for(let kx=-1;kx<=1;kx++){
                                  const ki=(ky+1)*3+(kx+1);
                                  const si=((y+ky)*w + (x+kx))*4;
                                  const kv=k[ki];
                                  r+=sd[si]*kv; g+=sd[si+1]*kv; b+=sd[si+2]*kv;
                                }
                              }
                              od[idx]=Math.min(255, Math.max(0, r));
                              od[idx+1]=Math.min(255, Math.max(0, g));
                              od[idx+2]=Math.min(255, Math.max(0, b));
                              od[idx+3]=255;
                            }
                          }
                          ctx.putImageData(out,0,0);
                        }

                        setEnhancedSrc(canvas.toDataURL('image/jpeg', 0.92));
                        setEnhancing(false);
                      };
                      img.src=enhanceSrc;
                    }}>Enhance</button>
                    <button type="button" disabled={!enhanceSrc} onClick={()=>{setEnhanceSrc(null);setEnhancedSrc(null);setEnhancePrompt('');}}>Reset</button>
                  </div>
                </div>
                <p className="mini-hint">Client-side quick enhancement (demo).</p>
              </div>
            )}
            {selectedTool === 'sales' && (
              <div className="tool-card dark single">
                <div className="tool-head"><BarChart3 size={18}/> <span>Sales Snapshot</span></div>
                <div className="stats-grid">
                  <div className="stat-box"><span className="label">Products</span><span className="value">{products.length}</span></div>
                  <div className="stat-box"><span className="label">Cart Value</span><span className="value">{formatINR(cartItems.reduce((s,i)=>s+i.price*i.quantity,0))}</span></div>
                  <div className="stat-box"><span className="label">Avg Price</span><span className="value">{products.length?formatINR(products.reduce((s,p)=>s+parseFloat(p.price||0),0)/products.length):'₹0'}</span></div>
                </div>
                <div className="stats-grid" style={{marginTop:'10px'}}>
                  <div className="stat-box"><span className="label">Units Sold</span><span className="value">{salesSnap.units}</span></div>
                  <div className="stat-box"><span className="label">Revenue</span><span className="value">{formatINR(salesSnap.revenue)}</span></div>
                  <div className="stat-box"><span className="label">Orders</span><span className="value">{salesSnap.orders}</span></div>
                  <div className="stat-box"><span className="label">AOV</span><span className="value">{formatINR(salesSnap.aov)}</span></div>
                  <div className="stat-box"><span className="label">Conversion</span><span className="value">{salesSnap.conversion.toFixed(1)}%</span></div>
                  <div className="stat-box"><span className="label">YoY</span><span className="value">{salesSnap.yoy>=0?'+':''}{Math.round(salesSnap.yoy)}%</span></div>
                </div>
                <div style={{marginTop:'8px', display:'flex', gap:'8px'}}>
                  <button
                    type="button"
                    onClick={computeSalesSnapshot}
                    style={{
                      background:'#0f141c', border:'1px solid #253149', color:'#b8cbe2',
                      borderRadius:8, padding:'8px 12px', cursor:'pointer', fontWeight:600
                    }}
                  >
                    Refresh Mock Data
                  </button>
                </div>
                <p className="mini-hint">Demo metrics shown. Replace with live analytics later.</p>
              </div>
            )}
            {selectedTool === 'brand' && (
              <div className="tool-card dark single">
                <div className="tool-head"><Sparkles size={18}/> <span>Brand Boost</span></div>
                <div className="brand-tools">
                  <button type="button" onClick={()=>setActive('ai')} className="brand-btn">Brand Name Ideas</button>
                  <button type="button" onClick={()=>setActive('ai')} className="brand-btn">Brand Story Help</button>
                  <button type="button" onClick={()=>setActive('add')} className="brand-btn">Add New Product</button>
                </div>
                <p className="mini-hint">Use AI tab for deeper guidance.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default ArtisanDashboard;

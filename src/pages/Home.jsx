import React, { useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { useCart } from '../hooks/useCart';
import { useProducts } from '../context/productContextCore';
import { Search, ShoppingCart, Package, Star, Filter } from 'lucide-react';
import './Home.css';

const Home = () => {
  const { t } = useLanguage();
  const { addToCart, cartItems, orders } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');

  // Static sample products + user-added session products
  const staticProducts = [
    {
      id: 1,
      name: 'Handwoven Silk Scarf',
      price: 45.99,
      image: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=300',
      rating: 4.8,
      artisan: 'Maya Textiles',
      category: 'Textiles'
    },
    {
      id: 2,
      name: 'Ceramic Pottery Set',
      price: 89.99,
      image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300',
      rating: 4.9,
      artisan: 'Clay Crafters',
      category: 'Pottery'
    },
    {
      id: 3,
      name: 'Wooden Carved Bowl',
      price: 32.50,
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300',
      rating: 4.7,
      artisan: 'Forest Artisans',
      category: 'Woodwork'
    },
    {
      id: 4,
      name: 'Silver Jewelry Set',
      price: 156.00,
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=300',
      rating: 4.9,
      artisan: 'Silver Dreams',
      category: 'Jewelry'
    }
  ];
  const { products: addedProducts } = useProducts();
  const products = [
    ...addedProducts.map(p => ({
      id: p.id,
      name: p.name,
      price: parseFloat(p.price) || 0,
      image: p.imageUrl || (p.image ? URL.createObjectURL(p.image) : 'https://via.placeholder.com/300x200?text=Product'),
      rating: 5,
      artisan: 'You',
      category: p.category || 'Custom'
    })),
    ...staticProducts
  ];

  const formatINR = (value) => {
    const num = Number(value) || 0;
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(num);
    } catch {
      return '₹' + num.toFixed(2);
    }
  };

  const filteredProducts = products
    .filter(product => !selectedCategory || product.category === selectedCategory)
    .filter(product =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.artisan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleAddToCart = (product) => {
    addToCart(product);
    alert(`${product.name} added to cart!`);
  };

  return (
    <div className="home">
      <div className="hero-section">
        <div className="hero-content">
          <h1>Discover Authentic Artisan Crafts</h1>
          <p>Connect with local artisans and discover unique, handmade treasures</p>
          
          <div className="search-container">
            <div className="search-bar">
              <Search size={20} />
              <input
                type="text"
                placeholder={t('search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="filter-btn">
                <Filter size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="top-actions">
          <button 
            className="action-btn"
            onClick={() => setShowOrders(!showOrders)}
          >
            <Package size={20} />
            {t('orders')} ({orders.length})
          </button>
          
          <button 
            className="action-btn cart-btn"
            onClick={() => setShowCart(!showCart)}
          >
            <ShoppingCart size={20} />
            {t('cart')} ({cartItems.length})
          </button>
        </div>

        {showCart && (
          <div className="cart-section">
            <h3>Shopping Cart</h3>
            {cartItems.length === 0 ? (
              <p>Your cart is empty</p>
            ) : (
              <div className="cart-items">
                {cartItems.map(item => (
                  <div key={item.id} className="cart-item">
                    <img src={item.image} alt={item.name} />
                    <div className="item-details">
                      <h4>{item.name}</h4>
                      <p>{formatINR(item.price)} x {item.quantity}</p>
                    </div>
                    <div className="item-total">
                      {formatINR(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
                <div className="cart-total">
                  Total: {formatINR(cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0))}
                </div>
              </div>
            )}
          </div>
        )}

        {showOrders && (
          <div className="orders-section">
            <h3>Your Orders</h3>
            {orders.length === 0 ? (
              <p>No orders yet</p>
            ) : (
              <div className="orders-list">
                {orders.map(order => (
                  <div key={order.id} className="order-item">
                    <h4>Order #{order.id}</h4>
                    <p>Status: {order.status}</p>
                    <p>Total: {formatINR(order.total)}</p>
                    <p>Date: {new Date(order.date).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <section className="products-section">
          <h2>Personalized Recommendations</h2>
          <div className="products-grid">
            {filteredProducts.map(product => (
              <div key={product.id} className="product-card">
                <div className="product-image">
                  <img src={product.image} alt={product.name} />
                  <div className="product-overlay">
                    <button 
                      className="add-to-cart-btn"
                      onClick={() => handleAddToCart(product)}
                    >
                      <ShoppingCart size={18} />
                      Add to Cart
                    </button>
                  </div>
                </div>
                <div className="product-info">
                  <h3>{product.name}</h3>
                  <p className="artisan">by {product.artisan}</p>
                  <div className="product-rating">
                    <Star size={16} fill="#ffd700" color="#ffd700" />
                    <span>{product.rating}</span>
                  </div>
                  <div className="product-price">
                    {formatINR(product.price)}
                  </div>
                  <div className="product-category-badge">{product.category}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="categories-section">
          <h2>Shop by Category</h2>
          <div className="categories-grid">
            {[
              { key: 'Textiles', desc: 'Handwoven fabrics and garments' },
              { key: 'Pottery', desc: 'Beautiful ceramic creations' },
              { key: 'Woodwork', desc: 'Carved wooden masterpieces' },
              { key: 'Jewelry', desc: 'Handcrafted precious accessories' }
            ].map(cat => (
              <div
                key={cat.key}
                className={`category-card ${selectedCategory === cat.key ? 'active' : ''}`}
                onClick={() => setSelectedCategory(prev => prev === cat.key ? '' : cat.key)}
                role="button"
                tabIndex={0}
                aria-pressed={selectedCategory === cat.key}
                onKeyDown={(e) => { if(e.key==='Enter' || e.key===' ') { e.preventDefault(); setSelectedCategory(prev => prev === cat.key ? '' : cat.key); } }}
              >
                <h3>{cat.key}</h3>
                <p>{cat.desc}</p>
              </div>
            ))}
          </div>
          {selectedCategory && (
            <div style={{textAlign:'center', marginTop:'18px'}}>
              <button
                onClick={() => setSelectedCategory('')}
                style={{background:'none',border:'none',color:'#667eea',cursor:'pointer',fontWeight:600}}
                aria-label="Clear category filter"
              >Clear Filter</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Home;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import './Cart.css';

// Currency formatter (INR) to replace hardcoded dollar signs
const formatINR = (value) => {
  const num = Number(value) || 0;
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(num);
  } catch {
    return '₹' + num.toFixed(2);
  }
};

const Cart = () => {
  const { cartItems, cartTotal, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();
  return (
    <div className="cart-page">
      <h2>Your Cart</h2>
      {cartItems.length === 0 ? (
        <p className="empty">Cart is empty.</p>
      ) : (
        <>
          <ul className="cart-items">
            {cartItems.map(item => (
              <li key={item.id} className="cart-item">
                <div className="ci-info">
                  <strong>{item.name}</strong>
                  <span>{formatINR(item.price)}</span>
                </div>
                <div className="ci-actions">
                  <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>-</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
                  <button className="remove" onClick={() => removeFromCart(item.id)}>×</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="cart-summary">
            <span>Total: {formatINR(cartTotal)}</span>
            <div style={{display:'flex', gap:'10px'}}>
              <button onClick={clearCart}>Clear</button>
              <button className="proceed" onClick={()=>navigate('/checkout')}>Proceed to Pay</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
export default Cart;

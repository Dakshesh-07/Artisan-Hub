import React from 'react';
import { useCart } from '../hooks/useCart';
import './Cart.css';

const formatINR = (value) => {
  const num = Number(value) || 0;
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(num);
  } catch {
    return '₹' + num.toFixed(2);
  }
};

const Checkout = () => {
  const { cartItems, cartTotal, clearCart } = useCart();

  if (cartItems.length === 0) {
    return (
      <div className="cart-page">
        <h2>Checkout</h2>
        <p className="empty">Your cart is empty.</p>
      </div>
    );
  }

  const handlePay = async () => {
    // Placeholder: integrate payment gateway here (Razorpay/Stripe/UPI link)
    // For now, simulate success and clear cart.
    await new Promise((r) => setTimeout(r, 600));
    alert('Payment successful (demo). Order placed!');
    clearCart();
  };

  return (
    <div className="cart-page">
      <h2>Checkout</h2>
      <ul className="cart-items">
        {cartItems.map((item) => (
          <li key={item.id} className="cart-item">
            <div className="ci-info">
              <strong>{item.name}</strong>
              <span>{formatINR(item.price)}</span>
            </div>
            <div className="ci-actions">
              <span>Qty: {item.quantity}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="cart-summary">
        <span>Total: {formatINR(cartTotal)}</span>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a className="secondary" href="/cart">Back to Cart</a>
          <button className="proceed" onClick={handlePay}>Pay Now</button>
        </div>
      </div>
      <p className="mini-hint">Note: This is a demo checkout. Replace with your preferred payment gateway.</p>
    </div>
  );
};

export default Checkout;

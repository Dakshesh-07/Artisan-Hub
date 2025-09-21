// Context and provider definition isolated for Fast Refresh compatibility.
// Hook moved to separate file `productContextCore.js` to avoid mixed exports triggering warnings.
import React, { useState } from 'react';
import { ProductContext } from './productContextCore';

export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);

  const addProduct = (product) => setProducts(prev => [...prev, product]);

  const value = { products, addProduct };
  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
};

// Note: useProducts hook is defined in productContextCore.js

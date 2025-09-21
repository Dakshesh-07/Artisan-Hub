import { createContext, useContext } from 'react';

// Pure context (no React components here besides the context object itself)
export const ProductContext = createContext(null);

export const useProducts = () => {
	const ctx = useContext(ProductContext);
	if(!ctx) throw new Error('useProducts must be used within ProductProvider');
	return ctx;
};


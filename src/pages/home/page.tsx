import { useState } from 'react';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import BannerCarousel from './components/BannerCarousel';
import ProductGrid from './components/ProductGrid';
import ContentSection from './components/ContentSection';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import PurchaseNotification from '../../components/PurchaseNotification';
import { products, featuredProducts } from '../../mocks/products';

type Category = 'todos' | 'infantil';

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<Category>('todos');

  const filteredProducts = activeCategory === 'infantil'
    ? products.filter((p) => p.category === 'infantil')
    : products;

  const filteredFeatured = activeCategory === 'infantil'
    ? featuredProducts.filter((p) => p.category === 'infantil')
    : featuredProducts;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <HeroSection />
      <BannerCarousel />
      <ProductGrid products={filteredProducts} />
      {filteredFeatured.length > 0 && (
        <ProductGrid products={filteredFeatured} featured />
      )}
      <ContentSection />
      <ScrollToTop />
      <Footer />
      <PurchaseNotification />
    </div>
  );
}

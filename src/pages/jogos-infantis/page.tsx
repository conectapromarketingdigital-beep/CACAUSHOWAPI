import Header from '../home/components/Header';
import Footer from '../home/components/Footer';
import ProductCard from '../home/components/ProductCard';
import { jogosInfantis } from '../../mocks/jogos';

export default function JogosInfantisPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />

      <main className="flex-1">
        {/* Category header */}
        <div className="bg-white border-b border-gray-100">
          <div className="container mx-auto px-4 py-8 md:py-10">
            <div className="max-w-3xl">
              <h1 className="text-3xl md:text-5xl font-bold text-[#8B4513] mb-4 tracking-tight">
                Jogos Infantis
              </h1>
              <p className="text-sm md:text-base text-gray-600 leading-relaxed max-w-2xl">
                Diversão e sabor combinados! Nossos jogos infantis de chocolate são a combinação
                perfeita para entreter e adoçar a vida das crianças. Peças comestíveis, embalagens
                coloridas e muito chocolate de qualidade para tornar cada momento especial.
              </p>
            </div>
          </div>
        </div>

        {/* Product grid */}
        <div className="container mx-auto px-4 py-6 md:py-8">
          <div
            className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5"
            data-product-shop
          >
            {jogosInfantis.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

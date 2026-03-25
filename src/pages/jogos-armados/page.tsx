import Header from '../home/components/Header';
import Footer from '../home/components/Footer';
import ProductCard from '../home/components/ProductCard';
import { jogosArmados } from '../../mocks/jogos';

export default function JogosArmadosPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />

      <main className="flex-1">
        {/* Category header */}
        <div className="bg-white border-b border-gray-100">
          <div className="container mx-auto px-4 py-8 md:py-10">
            <div className="max-w-3xl">
              <h1 className="text-3xl md:text-5xl font-bold text-[#8B4513] mb-4 tracking-tight">
                Jogos Armados
              </h1>
              <p className="text-sm md:text-base text-gray-600 leading-relaxed max-w-2xl">
                Kits montados com carinho e perfeitos para presentear em qualquer ocasião. Cada caixa
                é cuidadosamente preparada com seleções exclusivas de chocolates premium, trufas e
                bombons que encantam e surpreendem quem recebe.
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
            {jogosArmados.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

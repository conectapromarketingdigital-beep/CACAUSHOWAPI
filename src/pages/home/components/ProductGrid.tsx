import ProductCard from './ProductCard';

interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  image: string;
}

interface ProductGridProps {
  products: Product[];
  featured?: boolean;
}

export default function ProductGrid({ products, featured = false }: ProductGridProps) {
  return (
    <div className="container mx-auto px-4 py-6 md:py-8" style={{ position: 'relative', zIndex: 10 }}>
      {featured && (
        <div className="flex items-center gap-3 md:gap-4 my-6 md:my-8">
          <div className="flex-1 h-px bg-[#D2691E]/20"></div>
          <div className="flex items-center gap-2 px-4 py-2 bg-[#8B4513]/10 border border-[#D2691E]/30 rounded-full">
            <i className="ri-star-fill text-[#D2691E] text-sm"></i>
            <span className="text-[#8B4513] text-xs md:text-sm font-semibold whitespace-nowrap">
              Mais Vendidos
            </span>
            <i className="ri-star-fill text-[#D2691E] text-sm"></i>
          </div>
          <div className="flex-1 h-px bg-[#D2691E]/20"></div>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 items-stretch" data-product-shop>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

import { useNavigate } from 'react-router-dom';
import { useCart, CartProduct } from '../../../contexts/CartContext';

interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  image: string;
}

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const handleAddToCart = () => {
    const cartProduct: CartProduct = {
      id: product.id,
      name: product.name,
      price: product.price,
      originalPrice: product.originalPrice,
      discount: product.discount,
      image: product.image,
    };
    addItem(cartProduct);
    navigate('/carrinho');
  };

  const formatPrice = (value: number) =>
    value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="relative bg-white rounded-lg group border border-gray-100 hover:border-[#D2691E]/30 transition-all duration-300 flex flex-col h-full">
      {/* Discount badge */}
      {product.discount && (
        <div className="absolute top-2 left-2 bg-[#8B4513] text-white text-xs font-bold px-2 py-1 rounded-md z-10 whitespace-nowrap">
          {product.discount}
        </div>
      )}

      {/* Product image */}
      <div className="relative w-full h-36 sm:h-48 md:h-56 bg-gray-50 overflow-hidden rounded-t-lg flex-shrink-0">
        <img
          alt={product.name}
          className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-300 p-2"
          src={product.image}
        />
      </div>

      {/* Card body */}
      <div className="p-3 md:p-4 flex flex-col flex-1">
        <h3 className="text-xs md:text-sm font-medium text-gray-800 mb-2 line-clamp-2 min-h-[32px] md:min-h-[40px] leading-snug">
          {product.name}
        </h3>

        {/* Frete Grátis tag */}
        <div className="inline-flex items-center gap-1 bg-green-50 border border-green-200 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full mb-2">
          <i className="ri-truck-line text-xs"></i>
          <span>Frete Grátis</span>
        </div>

        {/* Pricing */}
        <div className="mb-3">
          {product.originalPrice && (
            <p className="text-xs text-gray-400 line-through">
              R$ {formatPrice(product.originalPrice)}
            </p>
          )}
          <p className="text-base md:text-lg font-bold text-[#8B4513]">
            R$ {formatPrice(product.price)}
          </p>
        </div>

        {/* CTA button — mt-auto empurra pro fundo */}
        <button
          onClick={handleAddToCart}
          className="mt-auto w-full bg-[#28a745] hover:bg-[#218838] active:scale-95 active:bg-[#1e7e34] text-white font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
          style={{ minHeight: '44px', padding: '0 8px', boxShadow: '0 4px 12px rgba(40,167,69,0.40)' }}
        >
          <i className="ri-shopping-cart-line text-sm flex-shrink-0"></i>
          <span className="text-xs font-bold sm:hidden whitespace-nowrap">Comprar</span>
          <span className="text-sm font-bold hidden sm:inline whitespace-nowrap">Adicionar ao Carrinho</span>
        </button>
      </div>
    </div>
  );
}

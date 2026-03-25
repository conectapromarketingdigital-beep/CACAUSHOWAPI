import { useNavigate } from 'react-router-dom';
import { useCart } from '../../../contexts/CartContext';

export default function Header() {
  const navigate = useNavigate();
  const { totalItems } = useCart();

  return (
    <header className="bg-[#2d2d2d] text-white sticky top-0 z-50">
      {/* Main bar */}
      <div className="py-3 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Logo */}
          <a className="flex-shrink-0" href="/">
            <img
              alt="Cacau Show"
              className="h-9 md:h-12 brightness-0 invert"
              src="https://www.cacaushow.com.br/on/demandware.static/Sites-CacauShow-Site/-/default/dw2248b93d/svg/logo_cacau_show.svg"
            />
          </a>

          {/* Cart icon */}
          <button
            onClick={() => navigate('/carrinho')}
            className="relative flex items-center justify-center w-10 h-10 cursor-pointer"
            aria-label="Carrinho de compras"
          >
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-shopping-cart-line text-2xl text-white leading-none"></i>
            </div>
            <span className="absolute -top-1 -right-1 bg-[#FF3B30] text-white text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full leading-none px-[3px]">
              {totalItems > 99 ? '99+' : totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import Header from '../home/components/Header';
import Footer from '../home/components/Footer';

interface CartProduct {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  image: string;
  quantity: number;
}

export default function CarrinhoPage() {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, clearCart } = useCart();
  const [showOrderBump, setShowOrderBump] = useState(false);
  const [bumpAccepted, setBumpAccepted] = useState(false);

  const bumpPrice = 27.90;
  const deliveryDays = '8 a 12 dias úteis';

  const productTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalComBump = productTotal + bumpPrice;

  const formatPrice = (value: number) =>
    value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleFinalizarPedido = () => {
    setShowOrderBump(true);
  };

  const handleAceitarBump = () => {
    setBumpAccepted(true);
    navigate('/checkout/dados-pessoais', {
      state: {
        product: items[0],
        orderBump: true,
        bumpPrice,
        cartTotal: totalComBump,
        cartItems: items,
      },
    });
  };

  const handleRecusarBump = () => {
    navigate('/checkout/dados-pessoais', {
      state: {
        product: items[0],
        orderBump: false,
        bumpPrice: 0,
        cartTotal: productTotal,
        cartItems: items,
      },
    });
  };

  // ───── EMPTY CART STATE ─────
  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
          <div className="w-20 h-20 flex items-center justify-center bg-gray-100 rounded-full mb-6">
            <i className="ri-shopping-cart-2-line text-4xl text-gray-400"></i>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Seu carrinho está vazio.</h2>
          <p className="text-gray-500 text-sm mb-8 text-center max-w-xs">
            Adicione produtos ao carrinho para continuar sua compra.
          </p>
          <button
            onClick={() => navigate('/')}
            className="bg-[#28a745] hover:bg-[#218838] text-white font-bold py-3 px-8 rounded-lg transition-colors text-base whitespace-nowrap cursor-pointer"
          >
            Adicionar Produto
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  // Primary product for the checkout flow
  const primaryProduct = items[0];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />

      <main className="flex-1 pt-6 pb-12">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="mb-5 sm:mb-8 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-1 sm:mb-2">
                Meu Carrinho
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Revise seu pedido antes de finalizar a compra
              </p>
            </div>
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="flex items-center gap-1.5 text-xs sm:text-sm text-red-500 hover:text-red-700 border border-red-300 hover:border-red-500 px-3 py-2 rounded-lg transition-colors duration-200 whitespace-nowrap cursor-pointer"
              >
                <i className="ri-delete-bin-2-line"></i>
                <span>Esvaziar carrinho</span>
              </button>
            )}
          </div>

          {/* Banner Frete Grátis */}
          <div className="mb-5 bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex items-center gap-2">
            <i className="ri-truck-line text-green-600 text-lg flex-shrink-0"></i>
            <p className="text-sm text-green-800 font-medium">
              <strong>Frete Grátis</strong> para todo o Brasil nesta compra!
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 sm:gap-8">
            {/* Lista de Produtos */}
            <div className="lg:col-span-2 order-1">
              <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                <h2 className="text-base sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">
                  Produto{items.length > 1 ? 's Selecionados' : ' Selecionado'}
                </h2>

                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 sm:gap-6 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                      <div className="relative w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 rounded-lg overflow-hidden bg-gray-50">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain p-1"
                        />
                        {item.discount && (
                          <span className="absolute -top-1 -right-1 bg-[#8B4513] text-white text-xs font-bold px-1.5 py-0.5 rounded-md shadow">
                            {item.discount}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold text-gray-900 mb-2 leading-snug line-clamp-3">
                          {item.name}
                        </h3>

                        <div className="inline-flex items-center gap-1.5 bg-green-50 border border-green-200 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full mb-2">
                          <i className="ri-truck-line text-xs"></i>
                          <span>Frete Grátis</span>
                        </div>

                        <div className="flex flex-col mb-3">
                          {item.originalPrice && (
                            <span className="text-xs text-gray-400 line-through">
                              R$ {formatPrice(item.originalPrice)}
                            </span>
                          )}
                          <span className="text-xl sm:text-2xl font-bold text-[#8B4513]">
                            R$ {formatPrice(item.price * item.quantity)}
                          </span>
                          {item.quantity > 1 && (
                            <span className="text-xs text-gray-500">
                              R$ {formatPrice(item.price)} cada
                            </span>
                          )}
                        </div>

                        {/* Quantity controls */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center bg-white rounded-md text-gray-700 hover:bg-red-50 hover:text-red-500 transition-colors font-bold text-base cursor-pointer shadow-sm"
                            >
                              <i className="ri-subtract-line text-sm leading-none"></i>
                            </button>
                            <span className="w-6 text-center text-sm font-bold text-gray-900">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center bg-white rounded-md text-gray-700 hover:bg-green-50 hover:text-green-600 transition-colors font-bold text-base cursor-pointer shadow-sm"
                            >
                              <i className="ri-add-line text-sm leading-none"></i>
                            </button>
                          </div>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-xs text-red-500 hover:text-red-700 cursor-pointer flex items-center gap-1 transition-colors"
                          >
                            <i className="ri-delete-bin-line"></i>
                            Remover
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Resumo do Pedido */}
            <div className="lg:col-span-1 order-2">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 sm:p-6 lg:sticky lg:top-24">
                <h2 className="text-base sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">
                  Resumo do Pedido
                </h2>

                <div className="space-y-3 sm:space-y-4 mb-4 sm:mb-6">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center">
                      <span className="text-xs text-gray-600 flex-1 mr-2 line-clamp-1">
                        {item.name} {item.quantity > 1 ? `(x${item.quantity})` : ''}
                      </span>
                      <span className="font-semibold text-[#8B4513] text-sm whitespace-nowrap">
                        R$ {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}

                  {bumpAccepted && (
                    <div className="flex justify-between items-center">
                      <span className="text-gray-700 text-xs sm:text-sm">Ovo Dubai Pistache 400g:</span>
                      <span className="font-semibold text-gray-900 text-sm">
                        R$ {formatPrice(bumpPrice)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pb-3 sm:pb-4 border-b border-gray-300">
                    <span className="text-xs sm:text-sm text-gray-700">Frete:</span>
                    <span className="font-semibold text-green-600 text-sm">Grátis</span>
                  </div>

                  <div className="flex justify-between items-center pt-1 sm:pt-2">
                    <span className="text-base sm:text-lg font-bold text-gray-900">Total:</span>
                    <span className="text-xl sm:text-2xl font-bold text-[#28a745]">
                      R$ {formatPrice(bumpAccepted ? totalComBump : productTotal)}
                    </span>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
                  <div className="flex items-start gap-2">
                    <i className="ri-percent-line text-amber-600 text-lg sm:text-xl flex-shrink-0 mt-0.5"></i>
                    <p className="text-xs sm:text-sm text-gray-700">
                      <span className="font-semibold">65% de desconto</span> aplicado + frete grátis
                      para todo o Brasil!
                    </p>
                  </div>
                </div>

                {!showOrderBump && (
                  <button
                    onClick={handleFinalizarPedido}
                    className="w-full bg-[#28a745] hover:bg-[#218838] active:scale-95 active:bg-[#1e7e34] text-white font-extrabold py-4 px-6 rounded-xl transition-all duration-200 text-base sm:text-lg whitespace-nowrap mb-3 sm:mb-4 cursor-pointer shadow-lg hover:shadow-xl"
                    style={{ minHeight: '52px', boxShadow: '0 4px 14px rgba(40,167,69,0.4)' }}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-shield-check-line text-lg"></i>
                      Garantir meu pedido agora
                    </span>
                  </button>
                )}

                {showOrderBump && (
                  <button
                    onClick={handleRecusarBump}
                    className="w-full bg-[#28a745] hover:bg-[#218838] active:scale-95 text-white font-extrabold py-4 px-6 rounded-xl transition-all duration-200 text-base sm:text-lg whitespace-nowrap mb-3 sm:mb-4 cursor-pointer shadow-lg"
                    style={{ minHeight: '52px', boxShadow: '0 4px 14px rgba(40,167,69,0.4)' }}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-arrow-right-line text-lg"></i>
                      Continuar sem adicional
                    </span>
                  </button>
                )}

                <button
                  onClick={() => navigate('/')}
                  className="w-full bg-gray-800 hover:bg-gray-900 text-white font-semibold py-2.5 sm:py-3 px-6 rounded-lg transition-all duration-300 text-sm sm:text-base whitespace-nowrap cursor-pointer flex items-center justify-center gap-2"
                >
                  <i className="ri-arrow-left-line text-base sm:text-lg"></i>
                  Continuar comprando
                </button>
              </div>
            </div>

            {/* Informações de Entrega */}
            <div className="lg:col-span-2 order-3">
              <div className="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
                <h2 className="text-base sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">
                  Entrega
                </h2>
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
                  <div className="flex items-center gap-3 sm:gap-4 mb-3">
                    <img
                      src="https://static.readdy.ai/image/ddd27c74337d78412f71885615407497/aad260084ff20c5c2802c2b246bb66c1.png"
                      alt="Correios PAC"
                      className="h-8 sm:h-12 object-contain"
                    />
                    <div>
                      <p className="font-bold text-gray-900 text-sm sm:text-base">PAC - Correios</p>
                      <p className="text-xs sm:text-sm text-gray-600">Entrega para todo o Brasil</p>
                    </div>
                    <span className="ml-auto bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap">
                      GRÁTIS
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-green-200">
                    <span className="text-xs sm:text-sm text-gray-700">Prazo de entrega:</span>
                    <span className="font-semibold text-gray-900 text-sm sm:text-base">
                      {deliveryDays}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ORDER BUMP MODAL */}
          {showOrderBump && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
              style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
            >
              <div className="w-full max-w-sm bg-white rounded-2xl overflow-hidden mx-3">
                <div className="bg-red-600 px-4 py-2.5 sm:py-3 text-center">
                  <p className="text-white font-extrabold text-xs sm:text-sm tracking-widest uppercase">
                    ⚡ OFERTA EXCLUSIVA — SÓ AGORA!
                  </p>
                </div>
                <div className="p-4 sm:p-6 text-center">
                  <div className="inline-block bg-yellow-400 text-yellow-900 font-extrabold text-xs sm:text-sm px-4 py-1 sm:px-5 sm:py-1.5 rounded-full mb-3 sm:mb-4 uppercase tracking-wide">
                    52% DE DESCONTO
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-1 leading-tight">
                    Adicione mais um produto?
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm mb-4 sm:mb-5">
                    Aproveite esta oferta especial antes de finalizar!
                  </p>
                  <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-3 sm:p-4 flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5 text-left">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden">
                      <img
                        src="https://static.readdy.ai/image/ddd27c74337d78412f71885615407497/68f8043d00ea9da06c98a2877f8dd39f.webp"
                        alt="Ovo de Páscoa Dreams Dubai Pistache 400g"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-xs sm:text-sm leading-tight mb-1">
                        Ovo de Páscoa Dreams<br />Dubai Pistache 400g
                      </p>
                      <p className="text-gray-400 line-through text-xs">R$ 57,20</p>
                      <p className="text-red-500 font-extrabold text-lg sm:text-xl">R$ 27,90</p>
                      <span className="inline-block bg-red-100 text-red-500 text-xs font-bold px-2 py-0.5 rounded-full mt-0.5 sm:mt-1">
                        Economia de R$ 30,00
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleAceitarBump}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-extrabold py-3.5 sm:py-4 px-6 rounded-xl transition-all duration-300 text-sm sm:text-base whitespace-nowrap cursor-pointer flex items-center justify-center gap-2 mb-2 sm:mb-3"
                  >
                    <span className="text-base sm:text-lg">⊕</span>
                    SIM! Quero adicionar por R$ 27,90
                  </button>
                  <button
                    onClick={handleRecusarBump}
                    className="w-full bg-white hover:bg-red-50 text-red-500 hover:text-red-600 font-bold py-3 sm:py-3.5 px-4 rounded-xl border-2 border-red-300 hover:border-red-400 transition-all duration-200 text-sm sm:text-base whitespace-normal cursor-pointer leading-snug"
                  >
                    ✕ Não, obrigado. Continuar sem o adicional.
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Benefícios */}
          <div className="mt-6 sm:mt-10 bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3 sm:mb-4">
              Por que comprar aqui?
            </h3>
            <div className="grid sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="flex items-start gap-3">
                <i className="ri-percent-line text-[#8B4513] text-xl sm:text-2xl flex-shrink-0"></i>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 text-sm sm:text-base">65% de Desconto</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Promoção exclusiva com preços imperdíveis</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <i className="ri-truck-line text-[#28a745] text-xl sm:text-2xl flex-shrink-0"></i>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 text-sm sm:text-base">Frete Grátis</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Entrega gratuita para qualquer estado</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <i className="ri-shield-check-line text-[#28a745] text-xl sm:text-2xl flex-shrink-0"></i>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 text-sm sm:text-base">Entrega Segura</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Enviado via Correios PAC com rastreamento</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

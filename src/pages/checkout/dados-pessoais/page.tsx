import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import PurchaseNotification from '../../../components/PurchaseNotification';
import Header from '../../home/components/Header';
import Footer from '../../home/components/Footer';
import { callEdgeFunction } from '../../../lib/supabaseEdge';
import { useCart } from '../../../contexts/CartContext';

function validarCPF(cpf: string): boolean {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(clean[i]) * (10 - i);
  let rest = (sum * 10) % 11;
  if (rest === 10 || rest === 11) rest = 0;
  if (rest !== parseInt(clean[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(clean[i]) * (11 - i);
  rest = (sum * 10) % 11;
  if (rest === 10 || rest === 11) rest = 0;
  if (rest !== parseInt(clean[10])) return false;
  return true;
}

function formatarCPF(value: string): string {
  const clean = value.replace(/\D/g, '').slice(0, 11);
  return clean
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function formatarCelular(value: string): string {
  const clean = value.replace(/\D/g, '').slice(0, 11);
  return clean
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}

function formatarCEP(value: string): string {
  const clean = value.replace(/\D/g, '').slice(0, 8);
  return clean.replace(/(\d{5})(\d{1,3})$/, '$1-$2');
}

interface Product {
  id: number;
  name: string;
  image: string;
  price?: number;
  originalPrice?: number;
  discount?: string;
}

export default function DadosPessoaisPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { items } = useCart();
  const product: Product = location.state?.product || {
    id: 1,
    name: 'Ovo de Páscoa Cacau Show Premium',
    image: 'https://static.readdy.ai/image/ddd27c74337d78412f71885615407497/b7e4c0216cbdf9b1efac75e969780eee.jpeg',
    price: 49.90,
    originalPrice: 142.57,
    discount: '65% OFF',
  };

  const orderBump = location.state?.orderBump || false;
  const bumpPrice = location.state?.bumpPrice || 0;
  const productPrice = product.price ?? 49.90;
  // Use cartTotal from cart if available, fallback to product price calculation
  const total = location.state?.cartTotal ?? (orderBump ? productPrice + bumpPrice : productPrice);

  const bumpProduct = {
    name: 'Ovo de Páscoa Dreams Dubai Pistache 400g',
    image: 'https://static.readdy.ai/image/ddd27c74337d78412f71885615407497/68f8043d00ea9da06c98a2877f8dd39f.webp',
  };

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [personalData, setPersonalData] = useState({
    nome: '', email: '', cpf: '', celular: '',
  });

  const [addressData, setAddressData] = useState({
    cep: '', endereco: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '',
  });

  const [errors, setErrors] = useState<{ cpf?: string; cep?: string }>({});

  const formatPrice = (value: number) =>
    value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleCPFChange = (value: string) => {
    const formatted = formatarCPF(value);
    setPersonalData({ ...personalData, cpf: formatted });
    if (errors.cpf) setErrors({ ...errors, cpf: undefined });
  };

  const handleCelularChange = (value: string) => {
    setPersonalData({ ...personalData, celular: formatarCelular(value) });
  };

  const handleContinuar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validarCPF(personalData.cpf)) {
      setErrors({ ...errors, cpf: 'CPF inválido. Verifique os números digitados.' });
      return;
    }
    setErrors({ ...errors, cpf: undefined });

    // ── Salvar lead imediatamente ao completar dados pessoais ──────────────
    const cartPayload = items.length > 0
      ? items
      : [{ id: product.id, name: product.name, price: product.price ?? 49.90, quantity: 1, image: product.image }];

    callEdgeFunction('save-lead', {
      nome: personalData.nome,
      email: personalData.email,
      telefone: personalData.celular,
      cpf: personalData.cpf,
      cartItems: cartPayload,
    }).then((res: unknown) => {
      const r = res as { leadId?: string; cartId?: string };
      if (r?.leadId) sessionStorage.setItem('cs_lead_id', r.leadId);
      if (r?.cartId) sessionStorage.setItem('cs_cart_id', r.cartId);
    }).catch(() => { /* silencioso — não bloqueia o fluxo */ });

    setShowAddressForm(true);
    setTimeout(() => {
      document.getElementById('address-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleCepChange = async (value: string) => {
    const formatted = formatarCEP(value);
    const clean = formatted.replace(/\D/g, '');
    setAddressData({ ...addressData, cep: formatted, endereco: '', bairro: '', cidade: '', estado: '' });
    if (errors.cep) setErrors({ ...errors, cep: undefined });
    if (clean.length === 8) {
      setLoading(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
        const data = await response.json();
        if (data.erro) {
          setErrors({ ...errors, cep: 'CEP não encontrado. Verifique e tente novamente.' });
        } else {
          setErrors({ ...errors, cep: undefined });
          setAddressData(prev => ({
            ...prev,
            cep: formatted,
            endereco: data.logradouro || '',
            bairro: data.bairro || '',
            cidade: data.localidade || '',
            estado: data.uf || '',
          }));
        }
      } catch {
        setErrors({ ...errors, cep: 'Erro ao buscar CEP. Verifique sua conexão.' });
      } finally {
        setLoading(false);
      }
    }
  };

  const handlePagarAgora = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCep = addressData.cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) {
      setErrors({ ...errors, cep: 'Digite um CEP válido com 8 dígitos.' });
      return;
    }
    if (errors.cep) return;

    navigate('/checkout/pagamento', {
      state: {
        product,
        dadosPessoais: {
          nomeCompleto: personalData.nome,
          email: personalData.email,
          cpf: personalData.cpf,
          celular: personalData.celular,
        },
        endereco: addressData,
        orderBump,
        bumpPrice,
        cartTotal: total,
      },
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Formulários */}
          <div className="lg:col-span-2">
            {/* Dados Pessoais */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mb-6">
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-[#8B4513] text-white rounded-full flex items-center justify-center font-bold text-sm sm:text-base">
                  1
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">Dados Pessoais</h2>
              </div>

              <form onSubmit={handleContinuar}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nome completo</label>
                    <input
                      type="text"
                      required
                      value={personalData.nome}
                      onChange={(e) => setPersonalData({ ...personalData, nome: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                      placeholder="Digite seu nome completo"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">E-mail</label>
                    <input
                      type="email"
                      required
                      value={personalData.email}
                      onChange={(e) => setPersonalData({ ...personalData, email: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                      placeholder="seu@email.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">CPF</label>
                    <input
                      type="text"
                      required
                      value={personalData.cpf}
                      onChange={(e) => handleCPFChange(e.target.value)}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm ${errors.cpf ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                      placeholder="000.000.000-00"
                      maxLength={14}
                    />
                    {errors.cpf && (
                      <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                        <i className="ri-error-warning-line"></i>
                        {errors.cpf}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Celular</label>
                    <input
                      type="tel"
                      required
                      value={personalData.celular}
                      onChange={(e) => handleCelularChange(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                    />
                  </div>
                </div>

                {!showAddressForm && (
                  <button
                    type="submit"
                    className="w-full mt-6 bg-[#28a745] hover:bg-[#218838] active:scale-95 active:bg-[#1e7e34] text-white font-extrabold py-4 px-6 rounded-xl transition-all duration-200 text-base sm:text-lg whitespace-nowrap cursor-pointer"
                    style={{ minHeight: '52px', boxShadow: '0 4px 14px rgba(40,167,69,0.4)' }}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-arrow-right-line text-lg"></i>
                      Continuar para Endereço
                    </span>
                  </button>
                )}
              </form>
            </div>

            {/* Endereço */}
            {showAddressForm && (
              <div
                id="address-section"
                className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mb-6"
                style={{ animation: 'fadeIn 0.4s ease-in-out' }}
              >
                <div className="flex items-center gap-3 mb-4 sm:mb-6">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 bg-[#8B4513] text-white rounded-full flex items-center justify-center font-bold text-sm sm:text-base">
                    2
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">Endereço de Entrega</h2>
                </div>

                <form onSubmit={handlePagarAgora}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">CEP</label>
                      <input
                        type="text"
                        required
                        value={addressData.cep}
                        onChange={(e) => handleCepChange(e.target.value)}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm ${errors.cep ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                        placeholder="00000-000"
                        maxLength={9}
                      />
                      {errors.cep && (
                        <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                          <i className="ri-error-warning-line"></i>
                          {errors.cep}
                        </p>
                      )}
                      {loading && (
                        <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                          <i className="ri-loader-4-line animate-spin"></i>
                          Buscando endereço...
                        </p>
                      )}
                      {!errors.cep && addressData.cidade && (
                        <p className="mt-1.5 text-sm text-green-600 flex items-center gap-1">
                          <i className="ri-checkbox-circle-line"></i>
                          Endereço encontrado!
                        </p>
                      )}
                      <a
                        href="https://buscacepinter.correios.com.br"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-[#8B4513] hover:underline mt-1 inline-block cursor-pointer"
                      >
                        Não sei meu CEP
                      </a>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Endereço</label>
                      <input
                        type="text"
                        required
                        value={addressData.endereco}
                        onChange={(e) => setAddressData({ ...addressData, endereco: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                        placeholder="Rua, Avenida..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Número</label>
                        <input
                          type="text"
                          required
                          value={addressData.numero}
                          onChange={(e) => setAddressData({ ...addressData, numero: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                          placeholder="123"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Complemento</label>
                        <input
                          type="text"
                          value={addressData.complemento}
                          onChange={(e) => setAddressData({ ...addressData, complemento: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                          placeholder="Apto, Bloco..."
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Bairro</label>
                      <input
                        type="text"
                        required
                        value={addressData.bairro}
                        onChange={(e) => setAddressData({ ...addressData, bairro: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                        placeholder="Nome do bairro"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Cidade</label>
                        <input
                          type="text"
                          required
                          value={addressData.cidade}
                          onChange={(e) => setAddressData({ ...addressData, cidade: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                          placeholder="Cidade"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
                        <input
                          type="text"
                          required
                          value={addressData.estado}
                          onChange={(e) => setAddressData({ ...addressData, estado: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8B4513] focus:border-transparent text-sm"
                          placeholder="UF"
                          maxLength={2}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-6 bg-[#28a745] hover:bg-[#218838] active:scale-95 active:bg-[#1e7e34] text-white font-extrabold py-4 px-6 rounded-xl transition-all duration-200 text-base sm:text-lg whitespace-nowrap cursor-pointer"
                    style={{ minHeight: '52px', boxShadow: '0 4px 14px rgba(40,167,69,0.4)' }}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-shield-check-line text-lg"></i>
                      Ir para Pagamento
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mb-6 lg:sticky lg:top-24">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-4">Resumo do pedido</h3>

              {/* Itens do carrinho com quantidade */}
              {items.length > 0 ? (
                <div className="space-y-3 mb-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain p-1"
                        />
                        {item.quantity > 1 && (
                          <span className="absolute top-0.5 right-0.5 bg-[#8B4513] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center leading-none">
                            {item.quantity}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 leading-tight line-clamp-2">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {item.discount && (
                            <span className="text-xs font-bold text-[#8B4513] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              {item.discount}
                            </span>
                          )}
                          {item.quantity > 1 && (
                            <span className="text-xs text-gray-500">
                              {item.quantity}x R$ {formatPrice(item.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Fallback: produto único via location state */
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 leading-tight line-clamp-2">
                      {product.name}
                    </p>
                    {product.discount && (
                      <span className="inline-block mt-1 text-xs font-bold text-[#8B4513] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        {product.discount}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Order Bump */}
              {orderBump && (
                <div className="flex items-center gap-3 mb-3 pb-3 border-b border-gray-100">
                  <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-gray-100">
                    <img
                      src={bumpProduct.image}
                      alt={bumpProduct.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 leading-tight line-clamp-2">
                      {bumpProduct.name}
                    </p>
                    <span className="inline-block mt-1 text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                      52% OFF
                    </span>
                  </div>
                </div>
              )}

              {/* Valores */}
              <div className="space-y-2 mb-4 mt-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Produto</span>
                  <span className="font-semibold text-[#8B4513]">
                    R$ {formatPrice(productPrice)}
                  </span>
                </div>
                {orderBump && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Dubai Pistache</span>
                    <span className="font-semibold text-gray-900">
                      R$ {formatPrice(bumpPrice)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Frete</span>
                  <span className="font-semibold text-green-600">Grátis</span>
                </div>
              </div>

              <div className="border-t pt-3 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-base font-bold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-[#28a745]">
                    R$ {formatPrice(total)}
                  </span>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-xs text-green-800 font-medium text-center flex items-center justify-center gap-1.5">
                  <i className="ri-truck-line text-green-600"></i>
                  Frete Grátis incluído no pedido
                </p>
              </div>
            </div>

            {showAddressForm && (
              <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                <h3 className="text-base font-bold text-gray-900 mb-4">Entrega</h3>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
                    <img
                      src="https://static.readdy.ai/image/ddd27c74337d78412f71885615407497/7b10e981fcbf941489ab4693f94b75cc.png"
                      alt="Correios"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">Correios PAC</p>
                    <p className="text-xs text-gray-600">Prazo: até 12 dias úteis</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-600 mt-2">
                  <i className="ri-shield-check-line text-green-600"></i>
                  <span>Entrega rastreável e segura</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <PurchaseNotification />
      <Footer />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

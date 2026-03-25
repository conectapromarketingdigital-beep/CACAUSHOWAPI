import { useState, useEffect, useCallback, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { getEdgeFunction } from '../../lib/supabaseEdge';

interface CartItem { nome_produto: string; quantidade: number; preco_unitario: number; }
interface Cart { id: string; status: string; cart_items: CartItem[]; }
interface Order { id: string; total: number; status: string; created_at: string; }
interface Lead {
  id: string;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  created_at: string;
  carts: Cart[];
  orders: Order[];
}

function getProdutoInteresse(lead: Lead): string {
  const items = lead.carts?.flatMap(c => c.cart_items ?? []) ?? [];
  if (items.length > 0) return items[0].nome_produto;
  return '';
}

function gerarMensagem(lead: Lead): string {
  const nome = lead.nome?.trim();
  const produto = getProdutoInteresse(lead) || 'um dos nossos produtos de Páscoa';
  const saudacao = nome ? `Oi, ${nome}, tudo bom? ` : 'Olá, tudo bom? ';
  return `${saudacao}Meu nome é Beatriz, faço parte da equipe da Cacau Show. Vi que você demonstrou interesse em ${produto}. Estou entrando em contato para a gente poder finalizar. Ficou alguma dúvida pra gente poder concluir agora?`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: 'bg-amber-100 text-amber-700',
    abandoned: 'bg-red-100 text-red-700',
    converted: 'bg-green-100 text-green-700',
    pending: 'bg-amber-100 text-amber-700',
    completed: 'bg-green-100 text-green-700',
    canceled: 'bg-red-100 text-red-700',
  };
  const label: Record<string, string> = {
    active: 'Ativo', abandoned: 'Abandonado', converted: 'Convertido',
    pending: 'Pendente', completed: 'Concluído', canceled: 'Cancelado',
  };
  return (
    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${map[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {label[status] ?? status}
    </span>
  );
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { token, isAuthenticated, logout } = useAdminAuth();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Export leads do dia
  const todayStr = new Date().toISOString().split('T')[0];
  const [exportDate, setExportDate] = useState(todayStr);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) navigate('/admin/login', { replace: true });
  }, [isAuthenticated, navigate]);

  const fetchLeads = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (search) params.search = search;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const res = await getEdgeFunction<{ leads: Lead[]; total: number }>('admin-get-leads', params, token);
      setLeads(res.leads);
      setTotal(res.total);
    } catch (err) {
      if ((err as Error).message?.includes('Token')) {
        logout();
        navigate('/admin/login', { replace: true });
      } else {
        setError((err as Error).message ?? 'Erro ao carregar leads');
      }
    } finally {
      setLoading(false);
    }
  }, [token, page, search, dateFrom, dateTo, logout, navigate]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchLeads(); };

  const handleCopiar = async (lead: Lead) => {
    const msg = gerarMensagem(lead);
    await navigator.clipboard.writeText(msg);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleDownloadLeads = async () => {
    if (!token) return;
    setExportLoading(true);
    setExportFeedback('Buscando leads...');
    try {
      let allLeads: Lead[] = [];
      let currentPage = 1;
      let hasMore = true;

      while (hasMore) {
        const params: Record<string, string> = {
          page: String(currentPage),
          dateFrom: exportDate,
          dateTo: exportDate,
        };
        const res = await getEdgeFunction<{ leads: Lead[]; total: number }>('admin-get-leads', params, token);
        allLeads = [...allLeads, ...res.leads];
        hasMore = allLeads.length < res.total;
        currentPage++;
        if (currentPage > 20) break; // safety limit
      }

      const phones = [...new Set(
        allLeads
          .map(l => l.telefone?.replace(/\D/g, '').trim())
          .filter(Boolean) as string[]
      )];

      if (phones.length === 0) {
        setExportFeedback('Nenhum telefone encontrado para este dia.');
        setTimeout(() => setExportFeedback(null), 3000);
        return;
      }

      const csv = 'telefone\n' + phones.join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads_${exportDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      setExportFeedback(`Download iniciado! ${phones.length} número${phones.length !== 1 ? 's' : ''} exportado${phones.length !== 1 ? 's' : ''}.`);
      setTimeout(() => setExportFeedback(null), 4000);
    } catch {
      setExportFeedback('Erro ao exportar. Tente novamente.');
      setTimeout(() => setExportFeedback(null), 3000);
    } finally {
      setExportLoading(false);
    }
  };

  const totalPages = Math.ceil(total / 50);

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Topbar */}
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#8B4513] rounded-lg flex items-center justify-center">
            <i className="ri-store-2-line text-white text-sm"></i>
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900">Painel Admin</h1>
            <p className="text-xs text-gray-500 hidden sm:block">Cacau Show — Área Restrita</p>
          </div>
        </div>
        <button
          onClick={() => { logout(); navigate('/admin/login'); }}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 cursor-pointer transition-colors"
        >
          <i className="ri-logout-box-r-line"></i>
          <span className="hidden sm:inline">Sair</span>
        </button>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total de Leads', value: total, icon: 'ri-user-line', color: 'text-[#8B4513]', bg: 'bg-amber-50' },
            { label: 'Carrinhos Ativos', value: leads.filter(l => l.carts?.some(c => c.status === 'active')).length, icon: 'ri-shopping-cart-line', color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Convertidos', value: leads.filter(l => l.carts?.some(c => c.status === 'converted')).length, icon: 'ri-check-double-line', color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Abandonados', value: leads.filter(l => l.carts?.some(c => c.status === 'abandoned')).length, icon: 'ri-time-line', color: 'text-red-600', bg: 'bg-red-50' },
          ].map(s => (
            <div key={s.label} className={`${s.bg} rounded-xl border border-gray-200 p-4`}>
              <div className={`w-8 h-8 flex items-center justify-center mb-2`}>
                <i className={`${s.icon} ${s.color} text-xl`}></i>
              </div>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filtros */}
        <form onSubmit={handleSearch} className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-medium text-gray-600 mb-1">Buscar</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none w-4 h-full">
                  <i className="ri-search-line text-gray-400 text-sm"></i>
                </div>
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Nome, e-mail ou telefone..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#8B4513] focus:border-transparent"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">De</label>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#8B4513] focus:border-transparent" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Até</label>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#8B4513] focus:border-transparent" />
            </div>
            <button type="submit"
              className="bg-[#8B4513] hover:bg-[#7a3b10] text-white font-semibold px-4 py-2 rounded-lg text-sm whitespace-nowrap cursor-pointer transition-colors flex items-center gap-2">
              <i className="ri-filter-line"></i> Filtrar
            </button>
            {(search || dateFrom || dateTo) && (
              <button type="button" onClick={() => { setSearch(''); setDateFrom(''); setDateTo(''); setPage(1); }}
                className="text-gray-500 hover:text-red-500 text-sm cursor-pointer flex items-center gap-1">
                <i className="ri-close-circle-line"></i> Limpar
              </button>
            )}
          </div>
        </form>

        {/* Tabela */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-900 text-base">Leads Capturados</h2>
              <span className="text-xs text-gray-500">{total} registro{total !== 1 ? 's' : ''}</span>
            </div>
            {/* Export leads do dia */}
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={exportDate}
                onChange={e => setExportDate(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#8B4513] focus:border-transparent"
              />
              <button
                onClick={handleDownloadLeads}
                disabled={exportLoading}
                className="flex items-center gap-2 bg-[#28a745] hover:bg-[#218838] disabled:opacity-60 text-white font-semibold px-4 py-1.5 rounded-lg text-sm whitespace-nowrap cursor-pointer transition-colors"
              >
                {exportLoading ? (
                  <><i className="ri-loader-4-line animate-spin"></i> Buscando...</>
                ) : (
                  <><i className="ri-download-line"></i> Baixar leads do dia</>
                )}
              </button>
              {exportFeedback && (
                <span className="text-xs text-green-700 font-medium bg-green-50 border border-green-200 px-2 py-1 rounded-lg whitespace-nowrap">
                  {exportFeedback}
                </span>
              )}
            </div>
          </div>

          {loading && (
            <div className="py-16 flex flex-col items-center text-gray-400">
              <i className="ri-loader-4-line animate-spin text-3xl mb-2"></i>
              <span className="text-sm">Carregando...</span>
            </div>
          )}

          {!loading && error && (
            <div className="py-10 text-center text-red-500 text-sm">{error}</div>
          )}

          {!loading && !error && leads.length === 0 && (
            <div className="py-16 flex flex-col items-center text-gray-400">
              <i className="ri-user-search-line text-4xl mb-3"></i>
              <p className="text-sm font-medium">Nenhum lead encontrado</p>
              <p className="text-xs mt-1">Aguardando novos clientes...</p>
            </div>
          )}

          {!loading && !error && leads.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Nome', 'E-mail', 'Telefone', 'Produto de Interesse', 'Status', 'Data', 'Ações'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {leads.map(lead => {
                    const produto = getProdutoInteresse(lead);
                    const cartStatus = lead.carts?.[0]?.status ?? null;
                    const isExpanded = expandedId === lead.id;
                    return (
                      <Fragment key={lead.id}>
                        <tr className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                            {lead.nome ?? <span className="text-gray-400 italic">—</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {lead.email ?? <span className="text-gray-400 italic">—</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                            {lead.telefone ?? <span className="text-gray-400 italic">—</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-700 max-w-[200px]">
                            <span className="line-clamp-1">{produto || <span className="text-gray-400 italic">—</span>}</span>
                          </td>
                          <td className="px-4 py-3">
                            {cartStatus ? <StatusBadge status={cartStatus} /> : <span className="text-gray-400 text-xs">—</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">
                            {formatDate(lead.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleCopiar(lead)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${copiedId === lead.id ? 'bg-green-100 text-green-700' : 'bg-[#8B4513]/10 text-[#8B4513] hover:bg-[#8B4513]/20'}`}
                              >
                                <i className={copiedId === lead.id ? 'ri-check-line' : 'ri-file-copy-line'}></i>
                                {copiedId === lead.id ? 'Copiado!' : 'Copiar Msg'}
                              </button>
                              <button
                                onClick={() => setExpandedId(isExpanded ? null : lead.id)}
                                className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer transition-colors"
                              >
                                <i className={isExpanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-amber-50/40">
                            <td colSpan={7} className="px-4 py-4">
                              <div className="grid sm:grid-cols-2 gap-4">
                                {/* Mensagem de follow-up */}
                                <div>
                                  <p className="text-xs font-semibold text-gray-600 mb-2">Mensagem de Follow-up</p>
                                  <div className="bg-white border border-gray-200 rounded-lg p-3 text-xs text-gray-700 leading-relaxed">
                                    {gerarMensagem(lead)}
                                  </div>
                                </div>
                                {/* Detalhes do carrinho */}
                                <div>
                                  <p className="text-xs font-semibold text-gray-600 mb-2">Itens no Carrinho</p>
                                  {lead.carts?.flatMap(c => c.cart_items ?? []).length > 0 ? (
                                    <div className="space-y-1">
                                      {lead.carts.flatMap(c => c.cart_items ?? []).map((item, i) => (
                                        <div key={i} className="flex justify-between text-xs bg-white border border-gray-100 rounded px-3 py-2">
                                          <span className="text-gray-700 line-clamp-1 flex-1">{item.nome_produto}</span>
                                          <span className="text-gray-500 ml-2 whitespace-nowrap">
                                            {item.quantidade}x — R$ {Number(item.preco_unitario).toFixed(2).replace('.', ',')}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-xs text-gray-400 italic">Sem itens registrados</p>
                                  )}
                                  {lead.orders && lead.orders.length > 0 && (
                                    <div className="mt-3">
                                      <p className="text-xs font-semibold text-gray-600 mb-1">Pedidos</p>
                                      {lead.orders.map(o => (
                                        <div key={o.id} className="flex justify-between text-xs bg-white border border-gray-100 rounded px-3 py-2">
                                          <StatusBadge status={o.status} />
                                          <span className="text-gray-700 font-semibold">R$ {Number(o.total).toFixed(2).replace('.', ',')}</span>
                                          <span className="text-gray-400">{formatDate(o.created_at)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40 cursor-pointer whitespace-nowrap">
              Anterior
            </button>
            <span className="text-sm text-gray-600">Página {page} de {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40 cursor-pointer whitespace-nowrap">
              Próxima
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';

interface PixDisplayProps {
  pixCode: string | null;
  pixQrCode?: string | null;
  transactionHash: string | null;
  expiresAt: string | null;
  total: number;
  raw?: unknown;
  onCheckStatus?: (hash: string) => Promise<{ paid: boolean }>;
}

// Busca recursiva por código PIX no objeto raw
function extractCodeFromRaw(obj: unknown, depth = 0): string | null {
  if (!obj || typeof obj !== 'object' || depth > 6) return null;
  const codePatterns = ['pix_code', 'pix_copia', 'copy_paste', 'qr_code_text', 'emv', 'brcode', 'br_code', 'copia_e_cola', 'pix_key', 'code', 'pix_copy'];
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const k = key.toLowerCase();
    if (codePatterns.some((p) => k.includes(p)) && typeof value === 'string' && value.length > 20) {
      return value;
    }
    if (value && typeof value === 'object') {
      const nested = extractCodeFromRaw(value, depth + 1);
      if (nested) return nested;
    }
  }
  return null;
}

function useCountdown(expiresAt: string | null): { minutes: number; seconds: number; expired: boolean } {
  const getRemaining = useCallback(() => {
    if (!expiresAt) return 30 * 60;
    const diff = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
    return Math.max(0, diff);
  }, [expiresAt]);

  const [remaining, setRemaining] = useState(() => getRemaining());

  useEffect(() => {
    const timer = setInterval(() => setRemaining(getRemaining()), 1000);
    return () => clearInterval(timer);
  }, [getRemaining]);

  return {
    minutes: Math.floor(remaining / 60),
    seconds: remaining % 60,
    expired: remaining === 0,
  };
}

export default function PixDisplay({
  pixCode,
  transactionHash,
  expiresAt,
  total,
  raw,
  onCheckStatus,
}: PixDisplayProps) {
  const [copied, setCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'paid' | 'expired'>('pending');
  const { minutes, seconds, expired } = useCountdown(expiresAt);

  const fallbackCode = raw ? extractCodeFromRaw(raw) : null;
  const finalCode = pixCode || fallbackCode;

  const formatPrice = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleCopy = async () => {
    if (!finalCode) return;
    try {
      await navigator.clipboard.writeText(finalCode);
    } catch {
      const el = document.createElement('textarea');
      el.value = finalCode;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // Polling de status
  useEffect(() => {
    if (!transactionHash || !onCheckStatus || paymentStatus === 'paid') return;
    const poll = async () => {
      try {
        const result = await onCheckStatus(transactionHash);
        if (result.paid) setPaymentStatus('paid');
      } catch { /* silencioso */ }
    };
    const interval = setInterval(poll, 15000);
    poll();
    return () => clearInterval(interval);
  }, [transactionHash, onCheckStatus, paymentStatus]);

  useEffect(() => {
    if (expired && paymentStatus === 'pending') setPaymentStatus('expired');
  }, [expired, paymentStatus]);

  // Tela de pagamento confirmado
  if (paymentStatus === 'paid') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        {/* Ícone animado */}
        <div className="w-24 h-24 flex items-center justify-center rounded-full bg-green-100 mb-6">
          <i className="ri-checkbox-circle-fill text-green-500 text-6xl"></i>
        </div>

        {/* Título */}
        <h2 className="text-3xl font-extrabold text-green-700 mb-3">
          Tudo certo!
        </h2>

        {/* Mensagem principal */}
        <p className="text-gray-700 text-base font-medium mb-2">
          Seu pedido já foi encaminhado.
        </p>

        {/* Prazo de entrega */}
        <p className="text-gray-500 text-sm mb-6">
          O prazo de entrega é de 2 a 7 dias úteis.
        </p>

        {/* Divider */}
        <div className="w-full max-w-xs border-t border-gray-200 mb-6"></div>

        {/* Info extra */}
        <div className="bg-green-50 border border-green-200 rounded-xl px-6 py-4 w-full max-w-sm space-y-3">
          <div className="flex items-center gap-3 text-sm text-green-800">
            <div className="w-8 h-8 flex items-center justify-center">
              <i className="ri-mail-check-line text-green-600 text-xl"></i>
            </div>
            <span>Confirmação enviada para o seu e-mail</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-green-800">
            <div className="w-8 h-8 flex items-center justify-center">
              <i className="ri-truck-line text-green-600 text-xl"></i>
            </div>
            <span>Entrega via PAC — Correios • Frete Grátis</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-green-800">
            <div className="w-8 h-8 flex items-center justify-center">
              <i className="ri-shield-check-line text-green-600 text-xl"></i>
            </div>
            <span>Compra 100% segura e garantida</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Banner de sucesso */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-5 flex items-center gap-3">
        <div className="w-10 h-10 flex items-center justify-center bg-green-500 rounded-full flex-shrink-0">
          <i className="ri-check-line text-white text-xl"></i>
        </div>
        <div>
          <p className="font-bold text-green-800 text-sm">Pagamento gerado com sucesso!</p>
          <p className="text-green-700 text-xs">Copie o código abaixo e pague no seu aplicativo bancário</p>
        </div>
      </div>

      {/* Valor + countdown */}
      <div className="flex items-center justify-between mb-5 bg-amber-50 border border-amber-200 rounded-lg p-4">
        <div>
          <p className="text-xs text-gray-500">Valor a pagar</p>
          <p className="text-2xl font-bold text-[#8B4513]">R$ {formatPrice(total)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500 mb-1">{expired ? 'PIX expirado' : 'Expira em'}</p>
          <div className={`flex items-center gap-1 font-mono font-bold text-xl ${expired ? 'text-red-600' : minutes < 5 ? 'text-red-500' : 'text-gray-800'}`}>
            <i className={`ri-time-line text-base ${!expired ? 'animate-pulse' : ''}`}></i>
            <span>{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
          </div>
        </div>
      </div>

      {/* Código PIX */}
      {finalCode ? (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3">
            <i className="ri-bank-card-line text-gray-600 text-lg"></i>
            <p className="text-sm font-bold text-gray-800">Código PIX — Copia e Cola</p>
          </div>

          {/* Caixa do código */}
          <div className="bg-gray-50 border-2 border-[#28a745]/40 rounded-xl p-4 mb-3 select-all cursor-text">
            <p className="text-xs text-gray-700 break-all font-mono leading-relaxed text-center tracking-wide">
              {finalCode}
            </p>
          </div>

          {/* Botão copiar */}
          <button
            onClick={handleCopy}
            className={`w-full py-4 px-4 rounded-xl font-bold text-base transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
              copied
                ? 'bg-green-500 text-white scale-95'
                : 'bg-[#28a745] hover:bg-[#218838] text-white hover:scale-105'
            }`}
          >
            <i className={`text-xl ${copied ? 'ri-checkbox-circle-fill' : 'ri-file-copy-line'}`}></i>
            {copied ? 'Código PIX copiado com sucesso!' : 'Copiar código PIX'}
          </button>

          {/* Feedback de cópia */}
          {copied && (
            <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
              <i className="ri-checkbox-circle-line text-green-500 text-lg"></i>
              <p className="text-sm text-green-700 font-medium">Código copiado! Abra seu banco e cole no PIX.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-5 text-center">
          <i className="ri-error-warning-line text-red-500 text-2xl mb-2 block"></i>
          <p className="text-sm text-red-800 font-semibold">Erro ao gerar código PIX, tente novamente</p>
          <p className="text-xs text-red-600 mt-1">Recarregue a página ou clique em &quot;Pagar via Pix&quot; novamente.</p>
        </div>
      )}

      {/* Passos de como pagar */}
      <div className="space-y-2 mb-5 bg-gray-50 rounded-xl p-4 border border-gray-100">
        <p className="text-xs font-bold text-gray-700 mb-3 uppercase tracking-wide">Como pagar em 4 passos:</p>
        {[
          'Abra o aplicativo do seu banco',
          'Selecione a opção Pagar com PIX',
          'Escolha &quot;PIX Copia e Cola&quot; e cole o código',
          'Confirme o pagamento',
        ].map((step, i) => (
          <div key={i} className="flex items-center gap-3 text-xs text-gray-600">
            <span className="w-6 h-6 flex items-center justify-center bg-[#28a745] text-white rounded-full font-bold flex-shrink-0 text-xs">
              {i + 1}
            </span>
            <span dangerouslySetInnerHTML={{ __html: step }}></span>
          </div>
        ))}
      </div>

      {/* Aviso de aguardar */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2 mb-4">
        <i className="ri-information-line text-amber-500 text-base flex-shrink-0 mt-0.5"></i>
        <p className="text-xs text-amber-800">
          Após o pagamento, a confirmação pode levar até 5 minutos. <strong>Não feche esta página.</strong>
        </p>
      </div>

      {/* PIX expirado */}
      {expired && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
          <i className="ri-time-line text-red-500"></i>
          <p className="text-sm text-red-700 font-medium">Este PIX expirou. Volte e gere um novo pagamento.</p>
        </div>
      )}
    </div>
  );
}

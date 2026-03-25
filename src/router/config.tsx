import { lazy } from 'react';
import { RouteObject } from 'react-router-dom';

const HomePage = lazy(() => import('../pages/home/page'));
const CarrinhoPage = lazy(() => import('../pages/carrinho/page'));
const DadosPessoaisPage = lazy(() => import('../pages/checkout/dados-pessoais/page'));
const EnderecoPage = lazy(() => import('../pages/checkout/endereco/page'));
const PagamentoPage = lazy(() => import('../pages/checkout/pagamento/page'));
const JogosInfantisPage = lazy(() => import('../pages/jogos-infantis/page'));
const JogosArmadosPage = lazy(() => import('../pages/jogos-armados/page'));
const NotFoundPage = lazy(() => import('../pages/NotFound'));
const AdminLoginPage = lazy(() => import('../pages/admin/login/page'));
const AdminDashboardPage = lazy(() => import('../pages/admin/page'));

const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/carrinho',
    element: <CarrinhoPage />,
  },
  {
    path: '/checkout/dados-pessoais',
    element: <DadosPessoaisPage />,
  },
  {
    path: '/checkout/endereco',
    element: <EnderecoPage />,
  },
  {
    path: '/checkout/pagamento',
    element: <PagamentoPage />,
  },
  {
    path: '/jogos-infantis',
    element: <JogosInfantisPage />,
  },
  {
    path: '/jogos-armados',
    element: <JogosArmadosPage />,
  },
  {
    path: '/admin/login',
    element: <AdminLoginPage />,
  },
  {
    path: '/admin',
    element: <AdminDashboardPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
];

export default routes;

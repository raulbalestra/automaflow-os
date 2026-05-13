import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Clients from "@/pages/Clients";
import ClientForm from "@/pages/ClientForm";
import ClientDetail from "@/pages/ClientDetail";
import VehicleForm from "@/pages/VehicleForm";
import ServiceOrders from "@/pages/ServiceOrders";
import ServiceOrderForm from "@/pages/ServiceOrderForm";
import ServiceOrderDetail from "@/pages/ServiceOrderDetail";
import Profile from "@/pages/Profile";
import Mechanics from "@/pages/Mechanics";
import Quotations from "@/pages/Quotations";
import QuotationForm from "@/pages/QuotationForm";
import QuotationDetail from "@/pages/QuotationDetail";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/clientes" element={<Clients />} />
              <Route path="/clientes/novo" element={<ClientForm />} />
              <Route path="/clientes/:id" element={<ClientDetail />} />
              <Route path="/clientes/:id/editar" element={<ClientForm />} />
              <Route path="/clientes/:clientId/veiculo/novo" element={<VehicleForm />} />
              <Route path="/os" element={<ServiceOrders />} />
              <Route path="/os/nova" element={<ServiceOrderForm />} />
              <Route path="/os/:id" element={<ServiceOrderDetail />} />
              <Route path="/orcamentos" element={<Quotations />} />
              <Route path="/orcamentos/novo" element={<QuotationForm />} />
              <Route path="/orcamentos/:id" element={<QuotationDetail />} />
              <Route path="/perfil" element={<Profile />} />
              <Route path="/mecanicos" element={<Mechanics />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

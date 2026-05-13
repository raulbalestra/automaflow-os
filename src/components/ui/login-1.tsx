import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Wrench, ClipboardList, Users, Car, CheckCircle2, Star } from 'lucide-react';
import { toast } from 'sonner';

const features = [
  { icon: ClipboardList, text: 'Ordens de serviço digitais e rastreáveis' },
  { icon: Car,           text: 'Histórico completo por veículo e cliente' },
  { icon: Users,         text: 'Controle de mecânicos, tarefas e equipe' },
  { icon: Wrench,        text: 'Orçamentos, peças e cobranças integradas' },
];

const stats = [
  { value: '2.400+', label: 'OS emitidas' },
  { value: '380+',   label: 'Clientes ativos' },
  { value: '98%',    label: 'Satisfação' },
];

export default function LoginScreen() {
  const { user, signIn, signUp, loading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) return toast.error('Preencha todos os campos');
    setLoading(true);
    if (isLogin) {
      const { error } = await signIn(formData.email, formData.password);
      if (error) toast.error('Credenciais inválidas. Verifique seu e-mail e senha.');
    } else {
      const { error } = await signUp(formData.email, formData.password, formData.name || formData.email);
      if (error) toast.error(error);
      else toast.success('Conta criada! Verifique seu e-mail para confirmar.');
    }
    setLoading(false);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormData({ name: '', email: '', password: '' });
    setShowPassword(false);
  };

  return (
    <div className="w-full min-h-screen flex">

      {/* ── LEFT HERO ── */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden">

        {/* Background photo */}
        <img
          src="https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1400&q=80"
          alt="Oficina mecânica"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-orange-900/70" />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">

          {/* Top — brand */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 bg-orange-500 rounded-xl">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">AutomaFlow OS</span>
          </div>

          {/* Middle — headline + features */}
          <div className="flex-1 flex flex-col justify-center max-w-lg">
            <div className="inline-flex items-center gap-2 bg-orange-500/20 border border-orange-500/30 rounded-full px-4 py-1.5 mb-6 w-fit">
              <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
              <span className="text-orange-300 text-sm font-medium">Sistema para oficinas mecânicas</span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4">
              Sua oficina mais{' '}
              <span className="text-orange-400">organizada</span>,{' '}
              mais<span className="text-orange-400"> lucrativa</span>.
            </h1>

            <p className="text-slate-300 text-base mb-8 leading-relaxed">
              Chega de papel e planilha. Controle cada OS, veículo, peça e pagamento
              em tempo real — do orçamento à entrega do carro.
            </p>

            {/* Feature list */}
            <ul className="space-y-3 mb-10">
              {features.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-orange-500/20 rounded-lg shrink-0">
                    <Icon className="w-4 h-4 text-orange-400" />
                  </div>
                  <span className="text-slate-200 text-sm">{text}</span>
                </li>
              ))}
            </ul>

            {/* Stats */}
            <div className="flex gap-8 border-t border-white/10 pt-8">
              {stats.map(({ value, label }) => (
                <div key={label}>
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom — photo strip + testimonial */}
          <div className="space-y-4">
            {/* Photo strip */}
            <div className="flex gap-3">
              <img
                src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=260&h=160&q=80"
                alt="Veículo em manutenção"
                className="w-40 h-24 object-cover rounded-xl opacity-80 hover:opacity-100 transition-opacity"
              />
              <img
                src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=260&h=160&q=80"
                alt="Motor de automóvel"
                className="w-40 h-24 object-cover rounded-xl opacity-80 hover:opacity-100 transition-opacity"
              />
              <img
                src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=260&h=160&q=80"
                alt="Mecânico trabalhando"
                className="w-40 h-24 object-cover rounded-xl opacity-80 hover:opacity-100 transition-opacity"
              />
            </div>

            {/* Testimonial */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <img
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=64&h=64&q=80"
                  alt="Cliente"
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
                <div>
                  <div className="flex gap-0.5 mb-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
                    ))}
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    "Reduzi 3 horas de trabalho administrativo por dia. Agora sei exatamente o que cada mecânico está fazendo."
                  </p>
                  <p className="text-slate-500 text-xs mt-1 font-medium">Carlos Mendes · Oficina Mendes, SP</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── RIGHT FORM ── */}
      <div className="flex-1 bg-gray-50 flex items-center justify-center p-8">
        <div className="w-full max-w-md">

          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-orange-500 rounded-xl mb-4 shadow-lg shadow-orange-200">
              <Wrench className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">
              {isLogin ? 'Bem-vindo de volta' : 'Criar conta'}
            </h2>
            <p className="text-gray-500 mt-1 text-sm">
              {isLogin ? 'Entre para acessar sua oficina' : 'Comece a organizar sua oficina agora'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Nome completo
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent outline-none transition-all bg-white shadow-sm"
                  placeholder="Ex: João Silva"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                E-mail
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent outline-none transition-all bg-white shadow-sm"
                placeholder="seu@email.com"
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
                {isLogin ? 'Senha' : 'Criar senha'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent outline-none transition-all bg-white shadow-sm"
                  placeholder={isLogin ? '••••••••' : 'Mínimo 6 caracteres'}
                  required
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {isLogin && (
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-400" />
                  <span className="text-sm text-gray-600">Lembrar de mim</span>
                </label>
                <button type="button" className="text-sm text-orange-500 hover:text-orange-600 font-medium">
                  Esqueci a senha
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 shadow-lg shadow-orange-200 focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {isLogin ? 'Entrar na minha conta' : 'Criar conta gratuita'}
            </button>

            <div className="text-center text-sm">
              <span className="text-gray-500">
                {isLogin ? 'Não tem conta?' : 'Já tem conta?'}
              </span>{' '}
              <button type="button" onClick={toggleMode} className="text-orange-500 hover:text-orange-600 font-semibold">
                {isLogin ? 'Cadastrar agora' : 'Entrar'}
              </button>
            </div>
          </form>

          {/* Trust badges */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-center gap-6 text-xs text-gray-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                <span>Dados seguros</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                <span>Suporte em português</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                <span>Sem fidelidade</span>
              </div>
            </div>
            <p className="text-center text-xs text-gray-300 mt-4">
              Desenvolvido por{' '}
              <a href="https://automatechglobal.com" target="_blank" rel="noopener noreferrer" className="hover:text-orange-400 transition-colors">
                Automatech Global
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

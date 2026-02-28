import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Wrench } from 'lucide-react';
import { toast } from 'sonner';

const DEMO_EMAIL = 'admin@geartech.com';
const DEMO_PASS = 'geartech123';

export default function Login() {
  const { user, signIn, signUp, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return toast.error('Preencha todos os campos');
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) {
      toast.error('Credenciais inválidas');
    }
    setLoading(false);
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    // Try sign in first, if fails create the user
    let { error } = await signIn(DEMO_EMAIL, DEMO_PASS);
    if (error) {
      const res = await signUp(DEMO_EMAIL, DEMO_PASS, 'Admin GearTech');
      if (res.error) {
        toast.error('Erro ao criar usuário demo: ' + res.error);
        setLoading(false);
        return;
      }
      // Auto-confirm is enabled, so sign in again
      const retry = await signIn(DEMO_EMAIL, DEMO_PASS);
      if (retry.error) {
        toast.error('Erro ao entrar com usuário demo');
        setLoading(false);
        return;
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary p-4">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent mb-4">
            <Wrench className="h-8 w-8 text-accent-foreground" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-primary-foreground tracking-tight">
            GearTech<span className="text-accent">Premium</span>
          </h1>
          <p className="text-sm text-primary-foreground/50 mt-1">Câmbio Automático e Motores</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-card rounded-xl p-6 shadow-xl space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" placeholder="seu@email.com" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Entrar
          </Button>
        </form>

        <button
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full mt-4 text-sm text-primary-foreground/60 hover:text-accent underline underline-offset-4 transition-colors"
        >
          Entrar com usuário de teste
        </button>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Eye, EyeOff, Wallet, ArrowLeft, Check, Github, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const AuthPage = () => {
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);

  // Lockout countdown effect
  useEffect(() => {
    if (lockoutTimer > 0) {
      const timer = setTimeout(() => setLockoutTimer(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [lockoutTimer]);

  const getErrorMessage = (error: any) => {
    if (error?.message?.includes('rate limit')) {
      return 'Muitas tentativas. Por favor, aguarde alguns minutos e tente novamente.';
    }
    if (error?.message?.includes('Invalid login credentials')) {
      return 'Email ou senha incorretos.';
    }
    if (error?.message?.includes('User already registered')) {
      return 'Este email já está cadastrado.';
    }
    return error?.message || 'Ocorreu um erro inesperado.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot Trap - If filled, silently abort and pretend success to fool bots
    if (honeypot) {
      console.warn("Honeypot triggered. Bot detected.");
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        if (!isLogin) toast({ title: 'Conta criada!', description: 'Verifique seu email para confirmar.', variant: 'success' });
      }, 1500);
      return;
    }

    if (lockoutTimer > 0) {
      toast({ title: 'Acesso bloqueado temporariamente', description: `Aguarde ${lockoutTimer}s para tentar novamente.`, variant: 'destructive' });
      return;
    }

    setLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        setFailedAttempts(prev => {
          const newFails = prev + 1;
          if (newFails >= 4) {
            setLockoutTimer(30);
            return 0; // reset after lockout
          }
          return newFails;
        });
        toast({ title: 'Erro ao entrar', description: getErrorMessage(error), variant: 'destructive' });
      } else {
        setFailedAttempts(0);
      }
    } else {
      if (!fullName.trim()) {
        toast({ title: 'Preencha seu nome', variant: 'destructive' });
        setLoading(false);
        return;
      }
      // Password Complexity check
      const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
      if (!passRegex.test(password)) {
        toast({ title: 'Senha muito fraca', description: 'A senha deve ter no mínimo 8 caracteres, uma letra maiúscula, uma minúscula e um número.', variant: 'destructive' });
        setLoading(false);
        return;
      }

      const { error } = await signUp(email, password, fullName);
      if (error) {
        toast({ title: 'Erro ao cadastrar', description: getErrorMessage(error), variant: 'destructive' });
      } else {
        toast({ title: 'Conta criada!', description: 'Verifique seu email para confirmar.', variant: 'success' });
      }
    }
    setLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      toast({ title: 'Digite seu email', variant: 'destructive' });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast({ title: 'Erro', description: getErrorMessage(error), variant: 'destructive' });
    } else {
      toast({ title: 'Email enviado!', description: 'Verifique sua caixa de entrada para redefinir sua senha.', variant: 'success' });
      setIsForgotPassword(false);
    }
    setLoading(false);
  };

  // Google Icon Component
  const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );

  // Apple Icon Component
  const AppleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z" fill="white" fillOpacity="0" />
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2-0.48-3.24 0-1.44.57-2.2.04-3.08-.81-1.52-1.55-2.58-4.27-1.12-6.52.9-1.35 2.2-2 3.65-1.9 1.13.08 2.01.7 2.7.7.75 0 1.95-.7 3.31-.62 1.2.1 2.3.49 2.95 1.4-2.67 1.5-2.09 5.3.56 6.36-.59 1.39-1.44 2.75-2.65 3.94zM12.03 7.25c-.26-1.56 1.09-3.2 2.53-3.25.32 1.63-1.06 3.25-2.53 3.25z" />
    </svg>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Visual & Stepper */}
      <div className="hidden lg:flex w-1/2 p-4 lg:p-6 relative">
        <div className="w-full h-full relative overflow-hidden bg-[#0f0a1e] rounded-[40px] ">
          {/* Gradient Background */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/60 via-background to-background z-0" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-primary/40 via-transparent to-transparent z-0" />

          <div className="relative z-10 w-full h-full flex flex-col justify-between p-12 xl:p-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center  ">
                <Wallet className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-display font-bold text-xl text-white">FinançasPro</span>
            </div>

            {/* Main Content */}
            <div className="space-y-12 mb-12">
              <div>
                <h1 className="text-4xl xl:text-5xl font-bold text-white mb-6 tracking-tight leading-tight">
                  Comece sua jornada <br />conosco.
                </h1>
                <p className="text-white/60 text-lg max-w-md leading-relaxed">
                  Complete estes passos simples para registrar sua conta e assumir o controle.
                </p>
              </div>

              {/* Stepper */}
              <div className="space-y-0">
                {/* Step 1 - Active */}
                <div className="flex gap-4 group cursor-default">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300  ${!isLogin ? 'bg-white text-black scale-110' : 'bg-primary text-white'}`}>
                      {!isLogin ? '1' : <Check className="w-5 h-5" />}
                    </div>
                    <div className="w-0.5 h-12 bg-white/20 my-2 group-hover:bg-white/30 transition-colors" />
                  </div>
                  <div className="pt-2">
                    <p className={`font-semibold text-lg transition-colors ${!isLogin ? 'text-white' : 'text-primary'}`}>Crie sua conta</p>
                    <p className="text-white/40 text-sm">Seus dados pessoais</p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4 group cursor-default">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full border-2 border-white/20 flex items-center justify-center text-sm font-bold text-white/40 bg-transparent">
                      2
                    </div>
                    <div className="w-0.5 h-12 bg-white/10 my-2" />
                  </div>
                  <div className="pt-2">
                    <p className="text-white/40 font-medium text-lg">Configure seu workspace</p>
                    <p className="text-white/20 text-sm">Preferências iniciais</p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4 group cursor-default">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full border-2 border-white/20 flex items-center justify-center text-sm font-bold text-white/40 bg-transparent">
                      3
                    </div>
                  </div>
                  <div className="pt-2">
                    <p className="text-white/40 font-medium text-lg">Configure seu perfil</p>
                    <p className="text-white/20 text-sm">Foto e detalhes</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs text-white/30 font-medium">
              <span>© 2026 FinançasPro Inc.</span>
              <a href="#" className="hover:text-white/50 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white/50 transition-colors">Terms of Use</a>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 xl:p-16 bg-background relative">
        {isForgotPassword ? (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md space-y-8">
            <div className="text-center">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mx-auto mb-6   lg:hidden">
                <Wallet className="w-6 h-6 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Recuperar senha</h2>
              <p className="text-muted-foreground mt-2">Digite seu email para receber o link</p>
            </div>

            <form onSubmit={handleForgotPassword} className="space-y-6">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground ml-1">Email</Label>
                <div className="relative">
                  <Input
                    type="email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="bg-secondary/50 border-border/50 h-12 rounded-xl focus:bg-background transition-colors pl-4"
                    required
                  />
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Enviar link de recuperação'}
              </Button>
            </form>

            <div className="text-center">
              <button onClick={() => setIsForgotPassword(false)} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2 mx-auto">
                <ArrowLeft className="w-4 h-4" /> Voltar ao login
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-sm xl:max-w-md space-y-8">
            <div className="text-center lg:text-left">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mx-auto mb-6   lg:hidden">
                <Wallet className="w-6 h-6 text-primary-foreground" />
              </div>
              <h2 className="text-3xl font-bold tracking-tight">{isLogin ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
              <p className="text-muted-foreground mt-2">
                {isLogin ? 'Entre com seus dados para acessar.' : 'Preencha os dados abaixo para começar.'}
              </p>
            </div>

            {/* Social Buttons */}
            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="h-12 rounded-xl border-border/40 bg-secondary/20 hover:bg-secondary/50 gap-2 transition-all ">
                <GoogleIcon />
                <span className="font-medium">Google</span>
              </Button>
              <Button variant="outline" className="h-12 rounded-xl border-border/40 bg-secondary/20 hover:bg-secondary/50 gap-2 transition-all ">
                <AppleIcon />
                <span className="font-medium">Apple</span>
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/40" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Ou continue com</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <AnimatePresence mode="wait">
                {!isLogin && (
                  <motion.div
                    key="name"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2 overflow-hidden"
                  >
                    <Label className="text-xs font-medium text-muted-foreground ml-1">Nome completo</Label>
                    <Input
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="Ex: João Silva"
                      className="bg-secondary/50 border-border/50 h-12 rounded-xl focus:bg-background transition-colors focus:ring-1 focus:ring-primary/20"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Honeypot Field - Hidden from real users */}
              <div className="absolute opacity-0 -z-10 w-0 h-0 overflow-hidden" aria-hidden="true">
                <Label htmlFor="address_line_2_optional">Address Line 2</Label>
                <Input
                  id="address_line_2_optional"
                  type="text"
                  name="address_line_2_optional"
                  value={honeypot}
                  onChange={e => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground ml-1">Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="bg-secondary/50 border-border/50 h-12 rounded-xl focus:bg-background transition-colors focus:ring-1 focus:ring-primary/20"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground ml-1">Senha</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="bg-secondary/50 border-border/50 h-12 rounded-xl pr-12 focus:bg-background transition-colors focus:ring-1 focus:ring-primary/20"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground ml-1">Mínimo de 6 caracteres</p>
              </div>

              <Button
                type="submit"
                disabled={loading || lockoutTimer > 0}
                className="w-full h-12 rounded-xl gradient-primary text-white font-semibold hover:opacity-90 transition-opacity text-base   mt-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 
                 lockoutTimer > 0 ? `Bloqueado (${lockoutTimer}s)` :
                 isLogin ? 'Entrar' : 'Cadastrar'}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}{' '}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="font-semibold text-primary hover:underline transition-all"
              >
                {isLogin ? 'Cadastre-se' : 'Faça login'}
              </button>
            </p>

            {isLogin && (
              <div className="text-center mt-2">
                <button onClick={() => setIsForgotPassword(true)} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                  Esqueceu sua senha?
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AuthPage;



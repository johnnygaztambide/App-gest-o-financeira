import { getErrorMessage } from '@/lib/network-error';
import { useProfile } from '@/shared/hooks/useProfile';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { User, Camera, Loader2, Mail, Globe, Clock, Calendar, Languages, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { SUPPORTED_CURRENCIES } from '@/lib/format';
import { useState, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

const TIMEZONES = [
  'America/Sao_Paulo', 'America/New_York', 'America/Chicago', 'America/Denver',
  'America/Los_Angeles', 'America/Argentina/Buenos_Aires', 'America/Mexico_City',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Asia/Tokyo', 'Asia/Shanghai',
  'Australia/Sydney', 'Pacific/Auckland',
];

const ProfilePage = () => {
  const { profile, isLoading, updateProfile, uploadAvatar } = useProfile();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [currency, setCurrency] = useState('BRL');
  const [language, setLanguage] = useState('pt-BR');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
  const [firstDayOfWeek, setFirstDayOfWeek] = useState(0);
  const [timezone, setTimezone] = useState('America/Sao_Paulo');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setBio((profile as any).bio || '');
      setCurrency(profile.currency || 'BRL');
      setLanguage((profile as any).language || 'pt-BR');
      setDateFormat((profile as any).date_format || 'DD/MM/YYYY');
      setFirstDayOfWeek((profile as any).first_day_of_week ?? 0);
      setTimezone((profile as any).timezone || 'America/Sao_Paulo');
    }
  }, [profile]);

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        full_name: fullName,
        currency,
        bio,
        language,
        date_format: dateFormat,
        first_day_of_week: firstDayOfWeek,
        timezone,
      } as any);
      toast({ title: 'Perfil atualizado com sucesso!' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadAvatar.mutateAsync(file);
      toast({ title: 'Avatar atualizado!' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-5 pt-12 space-y-4 max-w-2xl mx-auto">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-8 md:pt-0 max-w-2xl mx-auto">
        <h1 className="font-display text-2xl font-bold mb-6">Meu Perfil</h1>

        {/* Avatar + Name */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-5 mb-6">
            <div className="relative">
              <Avatar className="w-20 h-20">
                <AvatarImage src={profile?.avatar_url || ''} />
                <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                  {fullName?.charAt(0)?.toUpperCase() || <User className="w-8 h-8" />}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary flex items-center justify-center "
              >
                {uploadAvatar.isPending ? <Loader2 className="w-4 h-4 text-primary-foreground animate-spin" /> : <Camera className="w-4 h-4 text-primary-foreground" />}
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </div>
            <div>
              <p className="font-display font-semibold text-lg">{fullName || 'Seu nome'}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> {user?.email}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Nome completo</Label>
              <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Seu nome" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Bio</Label>
              <Textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Uma breve descrição sobre você..." className="mt-1 bg-secondary border-0 rounded-xl resize-none" rows={3} />
            </div>
          </div>
        </motion.div>

        {/* Preferences */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-6 mb-4">
          <h3 className="font-display font-semibold text-sm mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-primary" /> Preferências
          </h3>
          
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5" /> Idioma
              </Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt-BR">Português (BR)</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Moeda</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUPPORTED_CURRENCIES.map(c => (
                    <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Formato de data
              </Label>
              <Select value={dateFormat} onValueChange={setDateFormat}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DD/MM/YYYY">DD/MM/AAAA (31/12/2025)</SelectItem>
                  <SelectItem value="MM/DD/YYYY">MM/DD/AAAA (12/31/2025)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Primeiro dia da semana</Label>
              <Select value={String(firstDayOfWeek)} onValueChange={v => setFirstDayOfWeek(Number(v))}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Domingo</SelectItem>
                  <SelectItem value="1">Segunda-feira</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Fuso horário
              </Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map(tz => (
                    <SelectItem key={tz} value={tz}>{tz.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </motion.div>

        {/* Save */}
        <Button onClick={handleSave} disabled={updateProfile.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold mb-4">
          {updateProfile.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
          {updateProfile.isPending ? 'Salvando...' : 'Salvar Perfil'}
        </Button>
      </div>
    </div>
  );
};

export default ProfilePage;


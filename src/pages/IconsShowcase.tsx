import { useState } from 'react';
import { AnimatedIcon, LoadingIcon, SuccessIcon, ErrorIcon, WarningIcon, InfoIcon } from '@/shared/components/icons';
import { LORDICON_URLS, LordIconName } from '@/shared/components/icons/lordicon-catalog';
import { LordIconTrigger } from '@/shared/components/icons';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const IconsShowcase = () => {
  const [trigger, setTrigger] = useState<LordIconTrigger>('hover');
  const [size, setSize] = useState(64);
  const [search, setSearch] = useState('');

  const iconNames = Object.keys(LORDICON_URLS) as LordIconName[];
  
  const filteredIcons = iconNames.filter(name => 
    name.toLowerCase().includes(search.toLowerCase())
  );

  const triggers: LordIconTrigger[] = [
    'hover',
    'click',
    'loop',
    'loop-on-hover',
    'morph',
    'morph-two-way',
    'boomerang',
  ];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold mb-2">Ícones Animados</h1>
          <p className="text-muted-foreground">
            Biblioteca de ícones animados usando Lordicon
          </p>
        </div>

        {/* Controles */}
        <Card className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Buscar</label>
              <Input
                placeholder="Digite o nome do ícone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">Trigger</label>
              <Select value={trigger} onValueChange={(v) => setTrigger(v as LordIconTrigger)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {triggers.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">Tamanho: {size}px</label>
              <input
                type="range"
                min="32"
                max="128"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </Card>

        {/* Ícones Pré-configurados */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Ícones Pré-configurados</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className="p-6 flex flex-col items-center justify-center gap-3 hover:shadow-lg transition-shadow">
              <LoadingIcon size={size} />
              <p className="text-sm font-medium">LoadingIcon</p>
            </Card>
            
            <Card className="p-6 flex flex-col items-center justify-center gap-3 hover:shadow-lg transition-shadow">
              <SuccessIcon size={size} />
              <p className="text-sm font-medium">SuccessIcon</p>
            </Card>
            
            <Card className="p-6 flex flex-col items-center justify-center gap-3 hover:shadow-lg transition-shadow">
              <ErrorIcon size={size} />
              <p className="text-sm font-medium">ErrorIcon</p>
            </Card>
            
            <Card className="p-6 flex flex-col items-center justify-center gap-3 hover:shadow-lg transition-shadow">
              <WarningIcon size={size} />
              <p className="text-sm font-medium">WarningIcon</p>
            </Card>
            
            <Card className="p-6 flex flex-col items-center justify-center gap-3 hover:shadow-lg transition-shadow">
              <InfoIcon size={size} />
              <p className="text-sm font-medium">InfoIcon</p>
            </Card>
          </div>
        </div>

        {/* Catálogo Completo */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Catálogo Completo</h2>
            <Badge variant="secondary">{filteredIcons.length} ícones</Badge>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {filteredIcons.map((name) => (
              <Card 
                key={name}
                className="p-6 flex flex-col items-center justify-center gap-3 hover:shadow-lg transition-shadow cursor-pointer group"
              >
                <div className="group-hover:scale-110 transition-transform">
                  <AnimatedIcon 
                    name={name} 
                    size={size}
                    trigger={trigger}
                  />
                </div>
                <p className="text-xs font-medium text-center break-all">{name}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Exemplos de Uso */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold mb-4">Exemplos de Uso</h2>
          
          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm font-medium mb-2">Uso Básico:</p>
              <code className="text-xs">
                {`<AnimatedIcon name="wallet" size={32} />`}
              </code>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm font-medium mb-2">Com Animação Personalizada:</p>
              <code className="text-xs">
                {`<AnimatedIcon 
  name="creditCard" 
  size={48}
  trigger="loop"
  colors={{ primary: '#10b981', secondary: '#3b82f6' }}
/>`}
              </code>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm font-medium mb-2">Ícones Pré-configurados:</p>
              <code className="text-xs">
                {`<LoadingIcon />
<SuccessIcon />
<ErrorIcon />
<WarningIcon />
<InfoIcon />`}
              </code>
            </div>
          </div>
        </Card>

        {/* Documentação */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold mb-4">Documentação</h2>
          
          <div className="space-y-4 text-sm">
            <div>
              <h3 className="font-semibold mb-2">Props do AnimatedIcon:</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><code>name</code>: Nome do ícone do catálogo</li>
                <li><code>size</code>: Tamanho em pixels (padrão: 32)</li>
                <li><code>trigger</code>: Tipo de animação (hover, click, loop, etc.)</li>
                <li><code>colors</code>: Cores customizadas (primary, secondary)</li>
                <li><code>className</code>: Classes CSS adicionais</li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-2">Triggers Disponíveis:</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><code>hover</code>: Anima ao passar o mouse</li>
                <li><code>click</code>: Anima ao clicar</li>
                <li><code>loop</code>: Animação contínua</li>
                <li><code>loop-on-hover</code>: Loop enquanto hover</li>
                <li><code>morph</code>: Transição entre estados</li>
                <li><code>morph-two-way</code>: Transição bidirecional</li>
                <li><code>boomerang</code>: Vai e volta</li>
              </ul>
            </div>
          </div>
        </Card>

      </div>
    </div>
  );
};

export default IconsShowcase;

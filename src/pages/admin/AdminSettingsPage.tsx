import React, { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { usePlatformSettings, useUpdateSetting } from '@/hooks/usePlatformSettings';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2, Save, Settings2 } from 'lucide-react';

const SettingRow = ({
  setting,
  onSave,
}: {
  setting: { key: string; value: any; description: string | null; updated_at: string };
  onSave: (key: string, value: any) => void;
}) => {
  const isBool = typeof setting.value === 'boolean';
  const [localVal, setLocalVal] = useState(isBool ? setting.value : String(setting.value));

  const handleSave = () => {
    const parsed = isBool ? localVal : isNaN(Number(localVal)) ? localVal : Number(localVal);
    onSave(setting.key, parsed);
  };

  return (
    <div className="flex items-center justify-between py-4 border-b border-border last:border-0">
      <div className="flex-1 min-w-0 mr-4">
        <p className="font-mono text-sm font-semibold text-foreground">{setting.key}</p>
        {setting.description && (
          <p className="text-xs text-muted-foreground mt-0.5">{setting.description}</p>
        )}
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {isBool ? (
          <Switch
            checked={localVal as boolean}
            onCheckedChange={v => {
              setLocalVal(v);
              onSave(setting.key, v);
            }}
          />
        ) : (
          <>
            <Input
              value={localVal as string}
              onChange={e => setLocalVal(e.target.value)}
              className="w-40 text-sm"
            />
            <Button size="sm" variant="outline" onClick={handleSave} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />
              Salvar
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default function AdminSettingsPage() {
  const { data: settings, isLoading } = usePlatformSettings();
  const update = useUpdateSetting();

  return (
    <AdminLayout title="Configurações da Plataforma">
      <div className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Configurações Globais</CardTitle>
            </div>
            <CardDescription>
              Parâmetros que afetam o comportamento de toda a plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (settings || []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma configuração encontrada
              </p>
            ) : (
              (settings || []).map(s => (
                <SettingRow
                  key={s.key}
                  setting={s}
                  onSave={(key, value) => update.mutate({ key, value })}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4">
            <p className="text-sm text-primary font-medium">
              ⚠️ Para promover o primeiro admin, execute via SQL Editor do Supabase:
            </p>
            <code className="block mt-2 text-xs bg-muted rounded p-3 font-mono break-all text-muted-foreground">
              {"INSERT INTO user_roles (user_id, role) VALUES ('<seu-uuid>', 'admin');"}
            </code>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

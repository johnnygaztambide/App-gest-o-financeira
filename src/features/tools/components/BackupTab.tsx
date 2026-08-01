import { useState } from 'react';
import { Download, Upload, FileJson, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { exportSettings, downloadBackup, importSettings } from '@/lib/settingsBackup';

export function BackupTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);

  const handleExport = async () => {
    if (!user?.id) return;
    setExporting(true);
    try {
      const backup = await exportSettings(user.id);
      downloadBackup(backup);
      toast({ title: 'Backup exportado!', description: 'Arquivo JSON baixado com sucesso.' });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro desconhecido';
      toast({ title: 'Erro ao exportar', description: msg, variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setImporting(true);
    setImportResult(null);
    try {
      const result = await importSettings(user.id, file);
      setImportResult(result);
      toast({
        title: 'Importação concluída',
        description: `${result.success} itens importados. ${result.errors.length} erro(s).`,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro desconhecido';
      toast({ title: 'Erro ao importar', description: msg, variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Backup & Restauração</h3>
        <p className="text-sm text-muted-foreground">Exporte ou importe suas configurações</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Export */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="h-4 w-4" /> Exportar Backup
            </CardTitle>
            <CardDescription>Baixa todas configurações como JSON</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">
              Inclui: categorias, orçamentos, automações, alertas, reservas, assinaturas, metas e regras.
            </p>
            <Button onClick={handleExport} disabled={exporting} className="w-full gap-2">
              <FileJson className="h-4 w-4" />
              {exporting ? 'Exportando...' : 'Exportar Backup'}
            </Button>
          </CardContent>
        </Card>

        {/* Import */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Upload className="h-4 w-4" /> Importar Backup
            </CardTitle>
            <CardDescription>Restaura configurações de um arquivo JSON</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">
              Selecione um arquivo .json exportado anteriormente. Itens duplicados serão ignorados.
            </p>
            <label className="w-full">
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImport}
                className="hidden"
                disabled={importing}
              />
              <Button variant="outline" className="w-full gap-2 cursor-pointer" asChild>
                <span>
                  <FileJson className="h-4 w-4" />
                  {importing ? 'Importando...' : 'Selecionar Arquivo'}
                </span>
              </Button>
            </label>
          </CardContent>
        </Card>
      </div>

      {/* Resultado da importação */}
      {importResult && (
        <Card>
          <CardContent className="p-4 space-y-2">
            {importResult.success > 0 && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                {importResult.success} itens importados com sucesso.
              </div>
            )}
            {importResult.errors.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4" />
                  {importResult.errors.length} erro(s):
                </div>
                {importResult.errors.slice(0, 5).map((err, i) => (
                  <p key={i} className="text-xs text-muted-foreground ml-6">• {err}</p>
                ))}
                {importResult.errors.length > 5 && (
                  <p className="text-xs text-muted-foreground ml-6">...e mais {importResult.errors.length - 5}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

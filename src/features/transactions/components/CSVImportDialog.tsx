import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, AlertCircle, Check } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CSVRow {
  [key: string]: string;
}

type Step = 'upload' | 'mapping' | 'preview' | 'done';

const REQUIRED_FIELDS = ['description', 'amount', 'date', 'type'] as const;
type FieldKey = typeof REQUIRED_FIELDS[number] | 'category' | 'notes' | 'tags';

const FIELD_LABELS: Record<FieldKey, string> = {
  description: 'Descrição',
  amount: 'Valor',
  date: 'Data',
  type: 'Tipo (receita/despesa)',
  category: 'Categoria',
  notes: 'Observações',
  tags: 'Tags',
};

export const CSVImportDialog = ({ open, onOpenChange }: Props) => {
  const { addTransaction } = useTransactions();
  const { categories } = useCategories();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>('upload');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<CSVRow[]>([]);
  const [mapping, setMapping] = useState<Partial<Record<FieldKey, string>>>({});
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  const reset = () => {
    setStep('upload');
    setCsvHeaders([]);
    setCsvRows([]);
    setMapping({});
    setSelectedRows(new Set());
    setImporting(false);
    setImportedCount(0);
  };

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.length < 2) return;

    // Detect delimiter
    const delimiter = lines[0].includes(';') ? ';' : ',';
    const headers = lines[0].split(delimiter).map(h => h.trim().replace(/^"|"$/g, ''));
    const rows: CSVRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(delimiter).map(v => v.trim().replace(/^"|"$/g, ''));
      const row: CSVRow = {};
      headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
      rows.push(row);
    }

    setCsvHeaders(headers);
    setCsvRows(rows);
    setSelectedRows(new Set(rows.map((_, i) => i)));

    // Auto-map by name similarity
    const autoMap: Partial<Record<FieldKey, string>> = {};
    const lowerHeaders = headers.map(h => h.toLowerCase());
    if (lowerHeaders.some(h => h.includes('descri'))) autoMap.description = headers[lowerHeaders.findIndex(h => h.includes('descri'))];
    if (lowerHeaders.some(h => h.includes('valor') || h.includes('amount'))) autoMap.amount = headers[lowerHeaders.findIndex(h => h.includes('valor') || h.includes('amount'))];
    if (lowerHeaders.some(h => h.includes('data') || h.includes('date'))) autoMap.date = headers[lowerHeaders.findIndex(h => h.includes('data') || h.includes('date'))];
    if (lowerHeaders.some(h => h.includes('tipo') || h.includes('type'))) autoMap.type = headers[lowerHeaders.findIndex(h => h.includes('tipo') || h.includes('type'))];
    if (lowerHeaders.some(h => h.includes('categ'))) autoMap.category = headers[lowerHeaders.findIndex(h => h.includes('categ'))];
    setMapping(autoMap);

    setStep('mapping');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      parseCSV(text);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => parseCSV(ev.target?.result as string);
    reader.readAsText(file, 'UTF-8');
  };

  const canProceedToPreview = mapping.description && mapping.amount && mapping.date;

  const parseAmount = (val: string): number => {
    // Handle both "1.234,56" and "1234.56" formats
    let cleaned = val.replace(/[^\d.,\-]/g, '');
    if (cleaned.includes(',') && cleaned.includes('.')) {
      // "1.234,56" format
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else if (cleaned.includes(',')) {
      cleaned = cleaned.replace(',', '.');
    }
    return Math.abs(parseFloat(cleaned) || 0);
  };

  const parseDate = (val: string): string => {
    // Try DD/MM/YYYY
    const ddmmyyyy = val.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
    // Try YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    // Try date parse
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
    return new Date().toISOString().split('T')[0];
  };

  const inferType = (row: CSVRow): 'income' | 'expense' => {
    if (mapping.type) {
      const val = row[mapping.type].toLowerCase();
      if (val.includes('receita') || val.includes('income') || val.includes('crédito') || val.includes('credito')) return 'income';
    }
    // Check if amount is negative
    const rawAmount = row[mapping.amount!];
    if (rawAmount && rawAmount.includes('-')) return 'expense';
    return 'expense';
  };

  const handleImport = async () => {
    setImporting(true);
    let count = 0;
    const rows = csvRows.filter((_, i) => selectedRows.has(i));

    for (const row of rows) {
      try {
        const description = row[mapping.description!] || 'Importado';
        const amount = parseAmount(row[mapping.amount!]);
        const date = parseDate(row[mapping.date!]);
        const type = inferType(row);

        // Try to match category by name
        let categoryId: string | null = null;
        if (mapping.category) {
          const catName = row[mapping.category].toLowerCase();
          const found = categories.find(c => c.name.toLowerCase() === catName);
          if (found) categoryId = found.id;
        }

        await addTransaction.mutateAsync({
          type,
          description,
          amount,
          date,
          category_id: categoryId,
          account_id: null,
          card_id: null,
          paid: true,
          is_recurring: false,
          notes: mapping.notes ? row[mapping.notes] || null : null,
          tags: mapping.tags ? [row[mapping.tags]].filter(Boolean) : null,
        });
        count++;
      } catch {
        // Skip failed rows
      }
    }

    setImportedCount(count);
    setImporting(false);
    setStep('done');
    toast({ title: `${count} transação(ões) importada(s)!` });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="rounded-2xl max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Importar CSV</DialogTitle>
        </DialogHeader>

        {step === 'upload' && (
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={handleDrop}
            className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium mb-1">Arraste seu arquivo CSV aqui</p>
            <p className="text-xs text-muted-foreground">ou clique para selecionar</p>
            <input ref={fileRef} type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
          </div>
        )}

        {step === 'mapping' && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              <FileText className="w-4 h-4 inline mr-1" />
              {csvRows.length} linhas encontradas. Mapeie as colunas:
            </p>
            {(Object.keys(FIELD_LABELS) as FieldKey[]).map(field => (
              <div key={field} className="flex items-center gap-3">
                <Label className="w-32 text-xs shrink-0">
                  {FIELD_LABELS[field]}
                  {REQUIRED_FIELDS.includes(field as any) && <span className="text-expense ml-0.5">*</span>}
                </Label>
                <Select value={mapping[field] || 'none'} onValueChange={v => setMapping(prev => ({ ...prev, [field]: v === 'none' ? undefined : v }))}>
                  <SelectTrigger className="bg-secondary border-0 h-9 rounded-xl text-xs">
                    <SelectValue placeholder="Ignorar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Ignorar —</SelectItem>
                    {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
            <Button onClick={() => setStep('preview')} disabled={!canProceedToPreview} className="w-full h-11 rounded-xl gradient-primary text-primary-foreground font-semibold">
              Pré-visualizar
            </Button>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{selectedRows.size} de {csvRows.length} selecionadas</p>
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => {
                if (selectedRows.size === csvRows.length) setSelectedRows(new Set());
                else setSelectedRows(new Set(csvRows.map((_, i) => i)));
              }}>
                {selectedRows.size === csvRows.length ? 'Desmarcar' : 'Selecionar'} todas
              </Button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-1.5 rounded-xl border p-2">
              {csvRows.slice(0, 50).map((row, i) => {
                const selected = selectedRows.has(i);
                return (
                  <div key={i} className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-colors ${selected ? 'bg-primary/5' : 'opacity-50'}`}>
                    <Checkbox checked={selected} onCheckedChange={() => {
                      setSelectedRows(prev => {
                        const next = new Set(prev);
                        if (next.has(i)) next.delete(i); else next.add(i);
                        return next;
                      });
                    }} />
                    <span className="flex-1 truncate">{row[mapping.description!]}</span>
                    <span className="font-medium">{row[mapping.amount!]}</span>
                    <span className="text-muted-foreground">{row[mapping.date!]}</span>
                  </div>
                );
              })}
              {csvRows.length > 50 && <p className="text-xs text-muted-foreground text-center py-2">...e mais {csvRows.length - 50}</p>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('mapping')} className="flex-1 h-11 rounded-xl">Voltar</Button>
              <Button onClick={handleImport} disabled={importing || selectedRows.size === 0} className="flex-1 h-11 rounded-xl gradient-primary text-primary-foreground font-semibold">
                {importing ? 'Importando...' : `Importar ${selectedRows.size}`}
              </Button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-income/10 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-income" />
            </div>
            <p className="font-semibold text-lg">{importedCount} transação(ões) importada(s)!</p>
            <p className="text-sm text-muted-foreground mt-1">Os dados já estão disponíveis no extrato.</p>
            <Button onClick={() => { reset(); onOpenChange(false); }} className="mt-4 h-11 rounded-xl gradient-primary text-primary-foreground">
              Concluir
            </Button>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  );
};

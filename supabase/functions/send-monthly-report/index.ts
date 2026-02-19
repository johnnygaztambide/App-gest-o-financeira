import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader.replace('Bearer ', '')
    const { data: claims, error: claimsError } = await supabase.auth.getClaims(token)
    if (claimsError || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders })
    }

    const userId = claims.claims.sub as string

    // Get previous month range
    const now = new Date()
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const monthStart = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}-01`
    const monthEnd = new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 0)
    const monthEndStr = `${monthEnd.getFullYear()}-${String(monthEnd.getMonth() + 1).padStart(2, '0')}-${String(monthEnd.getDate()).padStart(2, '0')}`
    const monthLabel = prevMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

    // Fetch transactions for previous month
    const { data: transactions } = await supabase
      .from('transactions')
      .select('*, categories:category_id(name, icon)')
      .eq('user_id', userId)
      .gte('date', monthStart)
      .lte('date', monthEndStr)

    const txs = transactions || []
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const balance = income - expense

    // Top 5 expense categories
    const catSpend: Record<string, { name: string; icon: string; total: number }> = {}
    txs.filter(t => t.type === 'expense').forEach(t => {
      const cat = (t as any).categories
      const catName = cat?.name || 'Sem categoria'
      const catIcon = cat?.icon || '📦'
      if (!catSpend[catName]) catSpend[catName] = { name: catName, icon: catIcon, total: 0 }
      catSpend[catName].total += Number(t.amount)
    })
    const topCategories = Object.values(catSpend).sort((a, b) => b.total - a.total).slice(0, 5)

    const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f8f9fa; }
  .card { background: white; border-radius: 16px; padding: 24px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
  .header { text-align: center; margin-bottom: 24px; }
  .header h1 { font-size: 24px; margin: 0; color: #1a1a1a; }
  .header p { color: #666; font-size: 14px; margin-top: 4px; }
  .summary { display: flex; gap: 12px; margin-bottom: 16px; }
  .summary-item { flex: 1; text-align: center; padding: 16px; border-radius: 12px; }
  .income { background: #ecfdf5; color: #059669; }
  .expense { background: #fef2f2; color: #dc2626; }
  .balance { background: #eff6ff; color: #2563eb; }
  .summary-item .label { font-size: 12px; opacity: 0.8; }
  .summary-item .value { font-size: 20px; font-weight: 700; margin-top: 4px; }
  .cat-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f0f0f0; }
  .cat-row:last-child { border: none; }
  .cat-name { font-size: 14px; }
  .cat-value { font-size: 14px; font-weight: 600; color: #dc2626; }
</style></head>
<body>
  <div class="header">
    <h1>📊 Relatório Mensal</h1>
    <p>${monthLabel}</p>
  </div>
  <div class="card">
    <div class="summary">
      <div class="summary-item income"><div class="label">Receitas</div><div class="value">${fmt(income)}</div></div>
      <div class="summary-item expense"><div class="label">Despesas</div><div class="value">${fmt(expense)}</div></div>
      <div class="summary-item balance"><div class="label">Saldo</div><div class="value">${fmt(balance)}</div></div>
    </div>
  </div>
  <div class="card">
    <h3 style="margin-top:0;font-size:16px;">Top 5 Categorias de Gasto</h3>
    ${topCategories.map(c => `<div class="cat-row"><span class="cat-name">${c.icon} ${c.name}</span><span class="cat-value">${fmt(c.total)}</span></div>`).join('')}
    ${topCategories.length === 0 ? '<p style="color:#999;font-size:14px;">Nenhuma despesa registrada</p>' : ''}
  </div>
  <div class="card" style="text-align:center;">
    <p style="font-size:13px;color:#999;margin:0;">Total de transações: ${txs.length}</p>
  </div>
</body>
</html>`

    return new Response(JSON.stringify({ html, summary: { income, expense, balance, totalTransactions: txs.length, topCategories, month: monthLabel } }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders })
  }
})
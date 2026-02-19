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
    let authToken = req.headers.get('Authorization')?.replace('Bearer ', '')
    const url = new URL(req.url)
    if (!authToken) {
      authToken = url.searchParams.get('token') || ''
    }
    if (!authToken) {
      return new Response(JSON.stringify({ error: 'Missing auth' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const month = parseInt(url.searchParams.get('month') || String(new Date().getMonth() + 1))
    const year = parseInt(url.searchParams.get('year') || String(new Date().getFullYear()))

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const anonClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!)
    const { data: { user }, error: userError } = await anonClient.auth.getUser(authToken)
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0]
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]
    const monthName = new Date(year, month - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

    // Fetch data
    const { data: transactions } = await supabase
      .from('transactions')
      .select('*, category:categories(*)')
      .eq('user_id', user.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    const { data: budgets } = await supabase
      .from('budgets')
      .select('*, category:categories(*)')
      .eq('user_id', user.id)
      .eq('month', month)
      .eq('year', year)

    const { data: goals } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id)

    const txs = transactions || []
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const balance = income - expense

    // Category breakdown
    const catMap: Record<string, { name: string; amount: number }> = {}
    txs.filter(t => t.type === 'expense').forEach(t => {
      const name = (t as any).category?.name || 'Sem categoria'
      if (!catMap[name]) catMap[name] = { name, amount: 0 }
      catMap[name].amount += Number(t.amount)
    })
    const catBreakdown = Object.values(catMap).sort((a, b) => b.amount - a.amount)

    const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatório Financeiro - ${monthName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1a1a1a; padding: 40px; max-width: 800px; margin: 0 auto; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    h2 { font-size: 16px; margin: 24px 0 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
    .subtitle { color: #6b7280; font-size: 14px; margin-bottom: 24px; }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
    .card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; }
    .card-label { font-size: 12px; color: #6b7280; }
    .card-value { font-size: 20px; font-weight: 700; margin-top: 4px; }
    .income { color: #10b981; }
    .expense { color: #ef4444; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; padding: 8px; border-bottom: 2px solid #e5e7eb; font-size: 11px; color: #6b7280; text-transform: uppercase; }
    td { padding: 8px; border-bottom: 1px solid #f3f4f6; }
    .text-right { text-align: right; }
    .goals-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .goal-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; }
    .progress-bar { height: 6px; background: #e5e7eb; border-radius: 3px; margin-top: 6px; overflow: hidden; }
    .progress-fill { height: 100%; background: #7c3aed; border-radius: 3px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <h1>Relatório Financeiro</h1>
  <p class="subtitle">${monthName} · Gerado em ${new Date().toLocaleDateString('pt-BR')}</p>

  <div class="summary">
    <div class="card"><div class="card-label">Receitas</div><div class="card-value income">${fmt(income)}</div></div>
    <div class="card"><div class="card-label">Despesas</div><div class="card-value expense">${fmt(expense)}</div></div>
    <div class="card"><div class="card-label">Balanço</div><div class="card-value" style="color:${balance >= 0 ? '#10b981' : '#ef4444'}">${fmt(balance)}</div></div>
  </div>

  <h2>Despesas por Categoria</h2>
  <table>
    <thead><tr><th>Categoria</th><th class="text-right">Valor</th><th class="text-right">%</th></tr></thead>
    <tbody>
      ${catBreakdown.map(c => `<tr><td>${c.name}</td><td class="text-right">${fmt(c.amount)}</td><td class="text-right">${expense > 0 ? ((c.amount / expense) * 100).toFixed(1) : 0}%</td></tr>`).join('')}
    </tbody>
  </table>

  ${(budgets || []).length > 0 ? `
  <h2>Orçamentos</h2>
  <table>
    <thead><tr><th>Categoria</th><th class="text-right">Planejado</th><th class="text-right">Gasto</th><th class="text-right">%</th></tr></thead>
    <tbody>
      ${(budgets || []).map((b: any) => {
        const spent = txs.filter(t => t.type === 'expense' && t.category_id === b.category_id).reduce((s, t) => s + Number(t.amount), 0)
        const pct = Number(b.planned_amount) > 0 ? ((spent / Number(b.planned_amount)) * 100).toFixed(0) : '0'
        return `<tr><td>${b.category?.name || 'N/A'}</td><td class="text-right">${fmt(Number(b.planned_amount))}</td><td class="text-right">${fmt(spent)}</td><td class="text-right">${pct}%</td></tr>`
      }).join('')}
    </tbody>
  </table>` : ''}

  ${(goals || []).length > 0 ? `
  <h2>Metas</h2>
  <div class="goals-grid">
    ${(goals || []).map((g: any) => {
      const pct = Number(g.target_amount) > 0 ? Math.min((Number(g.current_amount) / Number(g.target_amount)) * 100, 100) : 0
      return `<div class="goal-card">
        <div style="font-weight:600;font-size:13px">${g.name}</div>
        <div style="font-size:12px;color:#6b7280;margin-top:2px">${fmt(Number(g.current_amount))} / ${fmt(Number(g.target_amount))}</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>`
    }).join('')}
  </div>` : ''}

  <h2>Transações</h2>
  <table>
    <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="text-right">Valor</th><th>Status</th></tr></thead>
    <tbody>
      ${txs.map((t: any) => `<tr>
        <td>${new Date(t.date).toLocaleDateString('pt-BR')}</td>
        <td>${t.description}</td>
        <td>${t.category?.name || '—'}</td>
        <td class="text-right" style="color:${t.type === 'income' ? '#10b981' : '#ef4444'}">${t.type === 'income' ? '+' : '-'}${fmt(Number(t.amount))}</td>
        <td>${t.paid ? '✓ Pago' : '⏳ Pendente'}</td>
      </tr>`).join('')}
    </tbody>
  </table>
</body>
</html>`

    return new Response(html, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/html; charset=utf-8',
      },
    })
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})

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
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing auth' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get user from token
    const anonClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!)
    const { data: { user }, error: userError } = await anonClient.auth.getUser(authHeader.replace('Bearer ', ''))
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()
    const monthStart = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0]
    const monthEnd = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0]

    // 1. Process recurring transactions
    const { data: recurringTxs, error: recError } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_recurring', true)

    if (recError) throw recError

    // Get unique descriptions to avoid duplicates
    const uniqueRecurring = new Map<string, any>()
    for (const tx of recurringTxs || []) {
      const key = `${tx.description}-${tx.type}-${tx.amount}`
      if (!uniqueRecurring.has(key)) {
        uniqueRecurring.set(key, tx)
      }
    }

    let createdCount = 0
    for (const [, tx] of uniqueRecurring) {
      // Check if recurrence has ended
      if (tx.recurrence_end && new Date(tx.recurrence_end) < now) continue

      // Check if already exists this month
      const { data: existing } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', user.id)
        .eq('description', tx.description)
        .eq('type', tx.type)
        .gte('date', monthStart)
        .lte('date', monthEnd)
        .limit(1)

      if (existing && existing.length > 0) continue

      // Create new occurrence
      const { error: insertError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          type: tx.type,
          description: tx.description,
          amount: tx.amount,
          date: monthStart,
          category_id: tx.category_id,
          account_id: tx.account_id,
          card_id: tx.card_id,
          paid: false,
          is_recurring: true,
          recurrence_type: tx.recurrence_type,
          recurrence_end: tx.recurrence_end,
          notes: tx.notes,
          tags: tx.tags,
        })

      if (!insertError) createdCount++
    }

    // 2. Process auto goal contributions
    const { data: goals } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id)
      .not('auto_amount', 'is', null)

    let goalsUpdated = 0
    for (const goal of goals || []) {
      if (!goal.auto_amount || goal.auto_amount <= 0) continue
      if (goal.current_amount >= goal.target_amount) continue

      // Check if contribution already made this month (via a marker in notes)
      const marker = `auto-${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`
      const { data: existingContrib } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', user.id)
        .ilike('notes', `%${marker}%`)
        .limit(1)

      if (existingContrib && existingContrib.length > 0) continue

      const newAmount = Math.min(
        goal.current_amount + goal.auto_amount,
        goal.target_amount,
      )

      await supabase
        .from('goals')
        .update({ current_amount: newAmount })
        .eq('id', goal.id)

      goalsUpdated++
    }

    return new Response(
      JSON.stringify({ success: true, transactions_created: createdCount, goals_updated: goalsUpdated }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})


import pg from 'pg';

const connectionString = "postgresql://postgres.abxwkubpxrkshlszeavj:H8&d7Sj2!Qp4Rz@aws-1-sa-east-1.pooler.supabase.com:5432/postgres";
const targetEmail = 'johnnygaztambide@gmail.com';

const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function run() {
    try {
        await client.connect();
        console.log('🔌 Conectado ao banco de dados...');

        const sql = `
      INSERT INTO public.user_roles (user_id, role)
      SELECT id, 'admin'
      FROM auth.users
      WHERE email = $1
      ON CONFLICT (user_id, role) DO NOTHING;
    `;

        const result = await client.query(sql, [targetEmail]);

        // Verificar se o usuário existe
        const userCheck = await client.query('SELECT id FROM auth.users WHERE email = $1', [targetEmail]);

        if (userCheck.rows.length === 0) {
            console.error(`❌ ERRO: Usuário com email ${targetEmail} não encontrado no banco.`);
        } else {
            console.log(`✅ SUCESSO! Role 'admin' atribuída (ou já existia) para ${targetEmail}.`);
            console.log(`Linhas afetadas: ${result.rowCount}`);
        }

    } catch (err) {
        console.error('❌ ERRO ao executar SQL:', err);
    } finally {
        await client.end();
    }
}

run();

import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Configuração
const PROJECT_REF = 'abxwkubpxrkshlszeavj';
// O caminho para o arquivo SQL que criamos anteriormente
const SQL_FILE_PATH = 'C:\\Users\\J.Gaztambide\\.gemini\\antigravity\\brain\\d09db8a7-66f0-4bec-81c7-8fa3daff8079\\setup_db.sql';

// Pega a senha dos argumentos ou variável de ambiente
const dbPassword = process.argv[2] || process.env.DB_PASSWORD;

if (!dbPassword) {
  console.error('\n❌ ERRO: Senha do banco de dados não fornecida.');
  console.error('Uso: node scripts/db-setup.js <SENHA_DO_BANCO>\n');
  process.exit(1);
}

// String de conexão direta (Direct Connection)
const connectionString = `postgres://postgres:${encodeURIComponent(dbPassword)}@db.${PROJECT_REF}.supabase.co:5432/postgres`;

console.log('🔌 Conectando ao Supabase (Postgres)...');

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false } // Necessário para Supabase
});

async function run() {
  try {
    await client.connect();
    console.log('✅ Conectado com sucesso!');

    console.log(`📖 Lendo arquivo SQL de: ${SQL_FILE_PATH}`);
    if (!fs.existsSync(SQL_FILE_PATH)) {
        throw new Error('Arquivo SQL não encontrado!');
    }
    const sql = fs.readFileSync(SQL_FILE_PATH, 'utf8');

    console.log('🚀 Executando migrações...');
    // Executa o SQL. O driver pg suporta múltiplos comandos em uma string se for simples, 
    // mas scripts complexos as vezes precisam ser quebrados.
    // O setup_db.sql é uma série de comandos ; separados. O pg simples executa tudo.
    await client.query(sql);

    console.log('\n✅ SUCESSO! O banco de dados foi configurado corretamente.');
    console.log('Todas as tabelas, políticas e triggers foram criados.');

  } catch (err) {
    console.error('\n❌ ERRO ao executar o script:');
    if (err.code === '28P01') {
        console.error('>> Senha incorreta ou problema de autenticação.');
    } else {
        console.error(err);
    }
  } finally {
    await client.end();
  }
}

run();

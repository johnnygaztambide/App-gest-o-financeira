import pg from 'pg';

const PROJECT_REF = 'abxwkubpxrkshlszeavj';
const dbPassword = process.argv[2];

if (!dbPassword) {
    console.error('Senha necessária');
    process.exit(1);
}

const connectionString = `postgres://postgres:${encodeURIComponent(dbPassword)}@db.${PROJECT_REF}.supabase.co:5432/postgres`;
const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function run() {
    try {
        await client.connect();
        const res = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

        console.log('\n📊 Tabelas encontradas no banco de dados:');
        console.log('-----------------------------------');
        res.rows.forEach(row => {
            console.log(`- ${row.table_name}`);
        });
        console.log('-----------------------------------');
        console.log(`Total: ${res.rowCount} tabelas`);

    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
}

run();

// Test-only, in-memory PostgreSQL (PGlite), never a configured Agora database.
// Supply an installed PGlite module path through AGORA_TEST_PGLITE_MODULE.
import {pathToFileURL} from 'node:url';
import readline from 'node:readline';
const {PGlite} = await import(pathToFileURL(process.env.AGORA_TEST_PGLITE_MODULE).href);
const db = new PGlite();
for await (const line of readline.createInterface({input:process.stdin})) {
  try {
    const request=JSON.parse(line);
    const result=request.script ? await db.exec(request.script) : await db.query(request.sql,request.params ?? []);
    process.stdout.write(JSON.stringify({ok:true,rows:result.rows ?? []})+'\n');
  } catch(e) {process.stdout.write(JSON.stringify({ok:false,error:e.message,code:e.code})+'\n');}
}
await db.close();

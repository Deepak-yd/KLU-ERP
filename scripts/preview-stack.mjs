import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {writeFileSync,existsSync,copyFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const args=process.argv.slice(2);
const getOpt=(name,fallback)=>{const i=args.indexOf('--'+name);return i>=0&&args[i+1]?args[i+1]:args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1]||fallback;};
const root=fileURLToPath(new URL('../',import.meta.url));
const adminPassword=process.env.KLU_ERP_ADMIN_PASSWORD||randomBytes(24).toString('base64url');
const jwt=randomBytes(48).toString('base64');
const env={...process.env,KLU_ERP_ADMIN_PASSWORD:adminPassword,APP_JWT_SECRET:jwt,ERP_API_PORT:'5000'};
if(process.env.ERP_PREVIEW_PASSWORD_FILE)writeFileSync(process.env.ERP_PREVIEW_PASSWORD_FILE,adminPassword,{mode:0o600});
let database='jdbc:h2:mem:browser;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1';
if(process.env.ERP_DEMO_DB==='1'){
 const source=root+'demo-data/demo.mv.db';
 const target=root+'local-preview/cloud-demo.mv.db';
 if(!existsSync(source))throw Error('No verified demo database');
 mkdirSync(root+'local-preview',{recursive:true});
 copyFileSync(source,target);
 database='jdbc:h2:file:'+target.replace(/\.mv\.db$/,'')+';MODE=MySQL;DATABASE_TO_LOWER=TRUE';
 Object.assign(env,{MAIL_HOST:'',RAZORPAY_KEY_ID:'rzp_test_NexusErp2026',RAZORPAY_KEY_SECRET:'nexus_razorpay_test_secret_key_2026',RAZORPAY_WEBHOOK_SECRET:'nexus_webhook_secret_2026'});
}
const backend=spawn(process.env.ERP_JAVA||'java',['-jar','target/backend-0.0.1-SNAPSHOT.jar','--spring.profiles.active=local-preview,admin-bootstrap','--spring.datasource.url='+database],{cwd:root+'/Backend',env,stdio:'inherit'});
const frontend=spawn(process.execPath,['scripts/serve-preview.mjs'],{cwd:root,env:{...env,ERP_PREVIEW_BIND:getOpt('host','0.0.0.0'),PORT:getOpt('port',process.env.PORT||'5173')},stdio:'inherit'});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{backend.kill(signal);frontend.kill(signal);process.exit(0);});
if(process.env.ERP_QA_SEED==='1'&&process.env.ERP_DEMO_DB!=='1'){
 const seed=spawn('bash',['-c','for i in $(seq 1 100); do if curl -fsS http://127.0.0.1:5000/ >/dev/null 2>&1; then sleep 10; break; fi; sleep 1; done; python3 scripts/smoke-academic.py'],{cwd:root,env:{...env,ERP_SMOKE_URL:'http://127.0.0.1:5000'},stdio:'inherit'});
 seed.on('exit',code=>console.log('Synthetic QA seed completed with code',code));
}
backend.on('exit',code=>{frontend.kill();process.exit(code||0);});
frontend.on('exit',code=>{backend.kill();process.exit(code||0);});

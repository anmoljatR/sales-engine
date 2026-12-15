// Starts the existing Campaign Studio without regenerating any template.
const path=require('node:path');
const dir=path.join(__dirname,'data/phase3-flagship');
Object.assign(process.env,{PORT:'4300',PUBLIC_BASE_URL:'http://127.0.0.1:4300',DATA_DIR:dir,DB_FILE:path.join(dir,'db.json'),WORK_DIR:path.join(dir,'work'),OUTPUT_DIR:path.join(__dirname,'output'),RENDER_CONCURRENCY:'1',RENDER_FRAME_CONCURRENCY:'2',CAMPAIGN_SNAPSHOT_PREVIEW:'false',LOG_LEVEL:'warn',ALLOW_LOCAL_ASSET_PATHS:'true',RENDER_MAX_ATTEMPTS:'1'});
delete process.env.CAMPAIGN_SNAPSHOT_KEY;
require('../src/index').start().then(app=>{console.log('Campaign Studio: http://localhost:4300/campaign/cmp_vQPlLcUMhCaNbYs-');for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await app.close();process.exit(0)});}).catch(e=>{console.error(e);process.exitCode=1});

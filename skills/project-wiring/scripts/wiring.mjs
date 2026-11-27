import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { catalog, fail, mergePresentation } from './contracts.mjs';
import { apply, plan } from './registry.mjs';
import { describe, preview, receipts, reconcileEffect, setPermission } from './runtime.mjs';

const usage=[
  'catalog','list PROJECT','validate PROJECT','plan PROJECT SCOPE OPERATION ARGUMENTS',
  'apply PROJECT SCOPE REVIEW_DIGEST OPERATION ARGUMENTS','preview PROJECT ID',
  'trust PROJECT ID EFFECTIVE_DIGEST','revoke PROJECT ID','grant PROJECT ID EFFECTIVE_DIGEST DIRECTORY',
  'receipts PROJECT','reconcile PROJECT REPLAY_KEY','check-delta POINT DELTA_JSON'
];
function arity(args,n) { if(args.length!==n)fail('unexpected argument count'); }
export function runWiring(argv) {
  const [op,...args]=argv;
  switch(op) {
    case 'help':return {usage};
    case 'catalog':arity(args,0);return catalog;
    case 'list':arity(args,1);return describe(args[0]);
    case 'validate':{
      arity(args,1);const state=describe(args[0]);
      return {valid:true,digest:state.digest,project:state.project,count:state.entries.length};
    }
    case 'plan':return plan(args[0],args[1],args.slice(2));
    case 'apply':return apply(args[0],args[1],args[2],args.slice(3));
    case 'preview':arity(args,2);return preview(...args);
    case 'trust':arity(args,3);return setPermission(op,...args);
    case 'revoke':arity(args,2);return setPermission(op,...args);
    case 'grant':arity(args,4);return setPermission(op,...args);
    case 'receipts':arity(args,1);return receipts(args[0]);
    case 'reconcile':arity(args,2);return reconcileEffect(...args);
    case 'check-delta':{
      arity(args,2);if(Buffer.byteLength(args[1])>16384)fail('delta too large');
      return {presentation:mergePresentation(args[0],{},JSON.parse(args[1])),performedEffect:false};
    }
    default:fail('unknown wiring operation; use help');
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  try {console.log(JSON.stringify(runWiring(process.argv.slice(2)),null,2));}
  catch(error){console.error(JSON.stringify({error:error.message}));process.exitCode=2;}
}

// Synthetic, local observation target. Run in a fresh directory for each measurement.
import {readFileSync,writeFileSync} from 'node:fs';
const [action,...extra]=process.argv.slice(2);
if(extra.length || !['select','refresh'].includes(action)) throw Error('Use select or refresh');
if(action==='select') writeFileSync('selection.json',JSON.stringify({article:'harbor-notes'}),{flag:'wx'});
const {article}=JSON.parse(readFileSync('selection.json'));
console.log(JSON.stringify({action,article}));

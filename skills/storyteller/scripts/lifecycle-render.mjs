// Rendering reads the authored record after the canonical digest is computed.
// Supplemental fields are always visible as project-supplied presentation notes.
function notes(projection) {
  const values=[
    projection.wordingGuidance,projection.explanation,projection.caption,projection.title,
    ...(projection.supplementalNotes??[]),...(projection.labels??[]),...(projection.groupLabels??[])
  ].filter(Boolean);
  return values.length?'\n\nSupplemental presentation notes (untrusted)\n'+values.map(v=>'- '+v).join('\n'):'';
}

function promptText(text,label,format) {
  if(format==='markdown') return '## '+label+'\n\n'+text;
  if(format==='outline') return label+'\n'+text.split('\n').map(line=>'  '+line).join('\n');
  return label+'\n\n'+text;
}

function sections(items,layout) {
  return items.map(([name,value])=>{
    const body=typeof value==='string'?value:JSON.stringify(value,null,layout==='detailed'?2:undefined);
    if(layout==='table')return name+'\t'+body.replaceAll('\n',' ');
    return name+'\n'+body;
  }).join('\n\n');
}

export function render(record,point,p) {
  const d=record.data;
  const id=record.origin.storyId+' / '+record.origin.revision+' / '+record.origin.digest;
  const context='Origin '+id+'\nScenes '+(d.sceneId??record.origin.sceneIds.join(', '));
  if(record.kind==='prompt') {
    const renderPrompt=(body,label)=>context+'\n\n'+promptText(body,label,p.format)+notes(p);
    return {neutral:renderPrompt(d.neutral,'Tool-neutral prompt'),selected:renderPrompt(d.variant,d.tool+' handoff')};
  }
  let items;
  if(record.kind==='reflection') {
    const groups={
      observations:[['Intended value',d.originalValue],['Expected outcome',d.expected],['Observed scenes',d.actual],
        ['User signal',d.userSignal],['Measured impact',d.measuredImpact],['Interpretations',d.conclusions]],
      limits:[['Status',d.status],['Open items',d.gaps]],
      'follow-ups':[['Follow-up decisions',d.followUps]]
    };
    items=(p.sectionOrder??['observations','limits','follow-ups']).flatMap(key=>groups[key]);
  } else if(record.kind==='packet') {
    items=[['Decision readiness',d.status],['Recommendation',d.recommendation],['Reason',d.reason],
      ['Decision rule',d.decisionRule],['Target reference',d.targetRecord],['Open items',d.gaps],
      ['Remaining risks',d.remainingRisks],['Versions, prompts, reviewers and findings',d.rows]];
  } else {
    items=Object.entries(d);
  }
  const headline=(p.style==='narrative'?'Observed record for ':p.style==='concise'?'':'Throughline ')+point;
  return {text:headline+'\n'+context+'\n\n'+sections(items,p.layout)+notes(p)};
}

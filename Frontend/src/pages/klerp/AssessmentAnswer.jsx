import React from 'react';
export const questionType = q => q.type || 'MCQ';
export const isAnswered = value => typeof value === 'number' ? value >= 0 : typeof value === 'string' && Boolean(value.trim());
export const blankAnswer = q => questionType(q)==='MCQ' ? -1 : '';
export default function AssessmentAnswer({question,index,value,onChange,name,required=false}) {
 const kind=questionType(question);
 return kind==='MCQ' ? question.options.map((option,j)=><label key={j} className={'flex gap-3 p-3 rounded-xl border my-2 cursor-pointer '+(value===j?'border-red-500/70 bg-red-500/10':'border-white/10')}><input required={required} type="radio" name={name} checked={value===j} onChange={()=>onChange(j)}/><span>{option}</span></label>) :
 <label className="block space-y-2"><span className="text-sm text-slate-300">{kind==='CODING'?'Code answer · '+question.language+' · instructor graded (not executed)':'Written answer · instructor graded'}</span><textarea aria-label={'Answer to question '+(index+1)} required={required} className={'block w-full rounded-xl bg-slate-900 border border-white/15 text-white p-3 resize-y '+(kind==='CODING'?'font-mono':'')} rows={kind==='CODING'?12:6} maxLength={kind==='CODING'?20000:10000} spellCheck={kind!=='CODING'} value={value??''} onChange={e=>onChange(e.target.value)}/><span className="text-xs text-slate-400">{(value||'').length} / {kind==='CODING'?20000:10000} characters</span></label>;
}

import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Star, MessageSquare, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const FeedbackSurveyPage = () => {
  const { pathname } = useLocation();
  const isPhd = pathname.includes('phd_exit_survey');
  const moduleKey = isPhd ? 'PHD_EXIT_SURVEY' : 'FEEDBACK';

  const [entries, setEntries] = useState([]);
  const [rating, setRating] = useState(5);
  const [subject, setSubject] = useState('');
  const [comments, setComments] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const data = await apiFetch(`/api/klerp/entries/${moduleKey}`).catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [moduleKey]);

  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    await apiFetch(`/api/klerp/entries/${moduleKey}`, {
      method: 'POST',
      body: JSON.stringify({
        title: subject,
        metaValue: `Rating: ${rating} / 5`,
        details: comments,
      }),
    });
    setMsg('Thank you! Feedback recorded for IQAC / Dean review.');
    setSubject('');
    setComments('');
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Quality &amp; IQAC</p>
        <h1 className="text-3xl font-black tracking-tight text-white">
          {isPhd ? 'PhD Exit Survey Feedback' : 'Course & Faculty Feedback'}
        </h1>
        <p className="text-sm text-slate-400">Structured quality evaluation reviewed by IQAC Coordinator &amp; Dean.</p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <MessageSquare className="w-4 h-4 text-red-500" />
            <span>Submit Evaluation</span>
          </div>
          <input
            type="text"
            required
            placeholder={isPhd ? 'Research Area / Department' : 'Course Code & Faculty Name'}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Rating:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`p-1.5 rounded-lg ${rating >= n ? 'text-amber-400 bg-amber-400/10' : 'text-slate-600'}`}
              >
                <Star className="w-4 h-4 fill-current" />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            placeholder="Constructive feedback..."
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
            Submit Feedback
          </button>
        </form>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
          <div className="text-sm font-bold text-white">Submitted Responses ({entries.length})</div>
          {entries.map((e) => (
            <div key={e.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="font-bold text-white">{e.title}</span>
                <span className="text-amber-400 font-semibold">{e.metaValue}</span>
              </div>
              {e.details && <p className="text-slate-400">{e.details}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeedbackSurveyPage;

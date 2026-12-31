import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import './record-details.css';

// Callers explicitly enumerate authorized, human-labelled record fields.
// This intentionally never serializes raw API records or undisplayed fields.
export default function RecordDetails({ title, fields, description, compact = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const dialog = useRef(null);
  const titleId = useId();
  const { isDarkMode } = useTheme();
  const close = () => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); };
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, [open]);

  const label = typeof title === 'string' ? title : 'Record';
  return <>
    <button ref={trigger} type="button" className={`erp-record-details-trigger ${compact ? 'erp-record-details-compact' : ''} ${className}`} aria-label={`View details: ${label}`} aria-haspopup="dialog" title="View details" onClick={() => setOpen(true)}>
      <Info size={14} aria-hidden="true"/>{!compact && <span>View details</span>}
    </button>
    {open && createPortal(
      <dialog ref={dialog} aria-labelledby={titleId} className="erp-record-details-dialog" data-theme={isDarkMode?'dark':'light'} onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===dialog.current) close();}}>
        <section className="erp-record-details-sheet">
          <header className="erp-record-details-header">
            <div><p>Record details</p><h2 id={titleId}>{label}</h2></div>
            <button type="button" className="erp-record-details-close" aria-label="Close record details" onClick={close} autoFocus><X size={20}/></button>
          </header>
          {description && <p className="erp-record-details-description">{description}</p>}
          <dl className="erp-record-details-fields">
            {fields.map(({label:fieldLabel,value}, index) => (
              <div key={fieldLabel+'-'+index}>
                <dt>{fieldLabel}</dt>
                <dd>{value === null || value === undefined || value === '' ? '—' : String(value)}</dd>
              </div>
            ))}
          </dl>
          <footer className="erp-record-details-footer"><button type="button" onClick={close}>Close</button></footer>
        </section>
      </dialog>, document.body)}
  </>;
}

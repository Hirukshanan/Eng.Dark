import { useState } from 'react';
import { ArrowDown, ScanText } from 'lucide-react';
import { receiptDraft, receiptFields, reviewErrors } from '../lib/warrioReceipt';

const sample = 'Product: Demo Desk Lamp\nBrand: Example Lighting\nModel: DL-14\nSerial: SYN- 24001\nPurchase date: 2026-11-15\nWarranty: 12 months';
const ambiguous = sample.replace('Warranty: 12 months', 'Warranty: 2 years\nWarranty months: 12\nWarranty months: 24');
const steps = ['Sample OCR text', 'Suggested fields', 'Human review', 'Confirmation'];

export default function WarrioOcrLab() {
  const [text, setText] = useState(sample);
  const [draft, setDraft] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [stage, setStage] = useState(0);

  function load(value) {
    setText(value);
    setDraft(null);
    setConfirmed(false);
    setErrors({});
    setMessage('');
    setStage(0);
  }

  function extract() {
    setDraft(receiptDraft(text));
    setConfirmed(false);
    setErrors({});
    setStage(1);
    setMessage('Suggestions ready. Check the serial number and fill in any required blanks.');
  }

  function editField(field, value) {
    setDraft({ ...draft, [field]: value });
    setErrors({ ...errors, [field]: '' });
    setConfirmed(false);
    setStage(2);
    setMessage('');
  }

  function confirm(event) {
    event.preventDefault();
    const validation = reviewErrors(draft);
    const valid = Object.values(validation).every(error => !error);
    setErrors(validation);
    setConfirmed(valid);
    setStage(valid ? 3 : 2);
    setMessage(valid ? 'Review confirmed in the demo. Nothing was saved to a wallet.' : 'Check the required fields before confirming.');
  }

  return (
    <section className="detail-panel warrio-ocr-lab" aria-labelledby="warrio-lab-heading">
      <h2 id="warrio-lab-heading">OCR Extraction Lab</h2>
      <p className="case-overview">Interactive illustration of receipt parsing and review. Native ML Kit execution is demonstrated by the authentic Android application screenshots.</p>
      <ol className="case-flow warrio-lab-steps" aria-label="Receipt review stages">
        {steps.map((label, index) => <li key={label} aria-current={stage === index ? 'step' : undefined}>{label}</li>)}
      </ol>
      <div className="warrio-lab-input">
        <figure className="warrio-receipt">
          <div><ScanText size={18} aria-hidden="true" /> Synthetic receipt</div>
          <p>Product: Demo Desk Lamp<br />Brand: Example Lighting</p>
          <p>Serial: SYN-24001<br />Purchase date: 2026-11-15</p>
          <p>Warranty: 12 months</p>
          <figcaption>Illustration of labelled regions</figcaption>
        </figure>
        <div>
          <label htmlFor="warrio-sample-text">Editable sample OCR text</label>
          <textarea id="warrio-sample-text" rows={7} value={text} onChange={event => load(event.target.value)} spellCheck={false} />
          <div className="case-gallery-navigation">
            <button type="button" disabled={!text.trim()} onClick={extract}>Extract Fields</button>
            <button type="button" onClick={() => load(ambiguous)}>Try ambiguous input</button>
            <button type="button" onClick={() => load(sample)}>Reset</button>
          </div>
        </div>
      </div>
      {draft && (
        <form className="warrio-lab-review" onSubmit={confirm}>
          <h3><ArrowDown size={17} aria-hidden="true" /> Review suggested fields</h3>
          <p className="case-caption">The audited emulator run returned <code>SYN- 24001</code>. Use <strong>Correct serial spacing</strong> or edit the suggestion directly.</p>
          <div className="warrio-lab-fields">
            {receiptFields.map(([field, label]) => (
              <div key={field}>
                <label htmlFor={`warrio-review-${field}`}>{label}</label>
                <input id={`warrio-review-${field}`} value={draft[field]} onChange={event => editField(field, event.target.value)}
                  aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? `warrio-error-${field}` : undefined} />
                {errors[field] && <p id={`warrio-error-${field}`} className="warrio-error">{errors[field]}</p>}
              </div>
            ))}
          </div>
          <div className="case-gallery-navigation">
            <button type="button" disabled={!/^SYN-\s+24001$/.test(draft.serialNumber)} onClick={() => editField('serialNumber', 'SYN-24001')}>Correct serial spacing</button>
            <button type="submit" disabled={confirmed}>Confirm review</button>
          </div>
        </form>
      )}
      <p role="status" className="warrio-lab-status">{message}</p>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowUpRight, FileText, Code2, BriefcaseBusiness, Mail } from 'lucide-react';
import profile from '../data/profile';
import './Contact.css';

const api = import.meta.env.VITE_JAC_API_URL?.trim().replace(/\/$/, '');
const categories = ['Internship opportunity', 'Project collaboration', 'Technical discussion', 'General inquiry'];
const channels = [['Email', Mail, profile.social.email && 'mailto:' + profile.social.email], ['LinkedIn', BriefcaseBusiness, profile.social.linkedin], ['GitHub', Code2, profile.social.github]];
const cv = profile.cvPath && import.meta.env.BASE_URL + profile.cvPath;

async function request(method, data) {
  const response = await fetch(api + '/function/' + method, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data), signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error('Unavailable');
  return (await response.json()).data.result;
}

export default function Contact({mode}) {
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const lock = useRef(false);
  const form = useRef(null);
  const experience = mode === 'experience';
  useEffect(() => {
    let active = true;
    if (api) request('contact_status', {}).then(result => { if (active) setOnline(result.enabled === true); }).catch(() => {});
    return () => { active = false; };
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (lock.current || !online) return;
    lock.current = true;
    setBusy(true);
    setStatus('Submitting your inquiry…');
    try {
      const result = await request('send_contact_message', Object.fromEntries(new FormData(form.current)));
      if (result.status === 'accepted') { form.current.reset(); setStatus('The email provider accepted your inquiry.'); }
      else if (result.status === 'invalid') setStatus('Check your email and complete each field with text.');
      else if (result.status === 'rate_limited') setStatus('Too many inquiries. Please retry in a minute.');
      else setStatus('Delivery could not be confirmed. Check before resending to avoid sending twice.');
    } catch { setStatus('Delivery could not be confirmed. Your draft is still here. Check before resending.'); }
    finally { lock.current = false; setBusy(false); }
  }
  function draft() {
    const data = Object.fromEntries(new FormData(form.current));
    return [data.category, data.subject, data.message, data.name, data.email].filter(Boolean).join('\n\n');
  }
  return <main className={'contact-page ' + (experience ? 'contact-experience' : '')}>
    <header><span className="contact-availability">{profile.availabilityLabel}</span>
      <h1>{experience ? 'Communication Gateway' : 'Contact'}</h1>
      <p>{profile.name} · {profile.role}<br/>{profile.university} · 2024–2028</p></header>
    <div className="contact-columns"><section aria-label="Professional contact channels">
      <h2>Get in touch {experience && <Activity aria-hidden="true"/>}</h2>
      <div className="contact-links">{channels.filter(channel => channel[2]).map(([label, Icon, url]) => <a key={label} href={url}><Icon size={18}/>{label}<ArrowUpRight size={16}/></a>)}</div>
      {cv ? <div className="contact-links"><a href={cv}>View CV</a><a href={cv} download="Logachandran-Hirukshanan-CV.pdf">Download CV</a></div> : <button className="contact-cv" disabled><FileText size={16}/> CV · Coming soon</button>}
      <h2>Engineering interests</h2><ul>{profile.interests.map(i => <li key={i}>{i}</li>)}</ul>
    </section><form ref={form} onSubmit={submit} onReset={() => setStatus('')}><h2>Professional inquiry</h2>
      <p>{online ? 'Send an inquiry directly from this page.' : 'Write your inquiry here, then open it in your email app or copy the draft to paste into an email.'}</p>
      <fieldset disabled={busy}><div className="contact-pair"><label>Name<input name="name" required maxLength={80} autoComplete="name"/></label><label>Email<input type="email" name="email" required maxLength={254} autoComplete="email"/></label></div>
      <label>Inquiry category<select name="category">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Subject<input name="subject" required maxLength={160}/></label><label>Message<textarea name="message" required maxLength={3000} rows={4}/></label>
      <input hidden name="website" autoComplete="off" tabIndex={-1}/>
      {online && <small>Submitted information is used to reply to your inquiry and may be processed by the email provider.</small>}
      <div className="contact-actions">{online ? <button type="submit">Send inquiry</button> : profile.social.email && <button type="button" onClick={() => { window.location.href = 'mailto:' + profile.social.email + '?subject=' + encodeURIComponent(form.current.elements.subject.value) + '&body=' + encodeURIComponent(draft()); }}>Open email draft</button>}
      <button type="button" onClick={async () => {try {await navigator.clipboard.writeText(draft()); setStatus('Draft copied to your clipboard. Paste it into your email app.');} catch {setStatus('Copy unavailable. Select and copy your message manually.');}}}>Copy draft</button><button type="reset">Clear</button></div></fieldset><p role="status">{status}</p>
    </form></div></main>;
}
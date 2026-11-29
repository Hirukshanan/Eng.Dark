import { useId, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const stageNames = ['Authentication', 'Session identity', 'Authorization and validation', 'Retailer-scoped database'];
const scheduleChoices = [
  ['6', 'Every 6 hours'],
  ['12', 'Every 12 hours'],
  ['24', 'Every 24 hours'],
  ['pause', 'Pause (null)'],
  ['3', 'Every 3 hours (invalid)']
];
const statusLabels = { 200: 'OK', 400: 'Bad Request', 401: 'Unauthorized', 404: 'Not Found' };

export default function ProjectSecurityDemo({ demo }) {
  const id = useId();
  const { retailers, simulate, evidence } = demo;
  const defaults = {
    session: retailers[0].id,
    operation: 'read',
    requestedRetailer: '',
    productId: retailers[0].products[0].id,
    interval: '12'
  };
  const [settings, setSettings] = useState(defaults);
  const [result, setResult] = useState(null);
  const reading = settings.operation === 'read';

  function change(event) {
    const { name, value } = event.target;
    setSettings(current => ({ ...current, [name]: value }));
    setResult(null);
  }

  function submit(event) {
    event.preventDefault();
    setResult(current => ({ ...simulate(settings), revision: (current?.revision ?? 0) + 1 }));
  }

  function reset(event) {
    event.preventDefault();
    setSettings(defaults);
    setResult(null);
  }

  return (
    <section className="detail-panel project-security" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>Retailer data isolation</h2>
      <p className="architecture-summary">
        Client-side security simulation with two synthetic retailer catalogs. All requests, responses, and timestamps shown here are examples.
      </p>

      <div className="security-layout">
        <form className="architecture-details security-form" aria-labelledby={`${id}-request`} onSubmit={submit} onReset={reset}>
          <h3 id={`${id}-request`}>Simulated request</h3>
          <label>
            Simulated session
            <select name="session" value={settings.session} onChange={change}>
              {retailers.map(retailer => <option key={retailer.id} value={retailer.id}>{retailer.name}</option>)}
              <option value="">Unauthenticated (missing or invalid session)</option>
            </select>
          </label>
          <label>
            Operation
            <select name="operation" value={settings.operation} onChange={change}>
              <option value="read">GET · Read products</option>
              <option value="schedule">PATCH · Update product schedule</option>
            </select>
          </label>
          {reading ? (
            <label>
              Requested retailer
              <select name="requestedRetailer" value={settings.requestedRetailer} onChange={change}>
                <option value="">No retailerId supplied</option>
                {retailers.map(retailer => <option key={retailer.id} value={retailer.id}>{retailer.name}</option>)}
              </select>
            </label>
          ) : (
            <>
              <label>
                Requested product
                <select name="productId" value={settings.productId} onChange={change}>
                  {retailers.map(retailer => (
                    <optgroup key={retailer.id} label={retailer.name}>
                      {retailer.products.map(product => (
                        <option key={product.id} value={product.id}>{retailer.name} · {product.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label>
                Schedule setting
                <select name="interval" value={settings.interval} onChange={change}>
                  {scheduleChoices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </>
          )}
          <div className="security-actions">
            <button type="submit" className="primary-button">Simulate Request</button>
            <button type="reset" className="secondary-button">Reset</button>
          </div>
        </form>

        <div className="security-output">
          <div className="security-trace">
            <h3>Simulated request flow</h3>
            <ol key={result?.revision ?? 0}>
              {stageNames.map((name, index) => {
                const stage = result && (result.stages[index] ?? { state: 'Skipped' });
                return (
                  <li key={name} data-state={stage?.state} style={{ '--security-step': index }}>
                    <strong>{name}</strong>
                    {stage && <span>{stage.state}{stage.detail && ` · ${stage.detail}`}</span>}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="architecture-details security-response">
            <h3>Simulated HTTP response</h3>
            <div role="status" aria-atomic="true">
              {result ? (
                <>
                  <strong className="security-status" data-success={result.status === 200}>
                    {result.status} {statusLabels[result.status]}
                  </strong>
                  <p>{result.explanation}</p>
                </>
              ) : <p>Choose a scenario and simulate a request to see its response.</p>}
            </div>
            {result && (
              <div className="security-exchange">
                <code className="security-endpoint">{result.request}</code>
                {result.body && <code>Request JSON {JSON.stringify(result.body)}</code>}
                <pre tabIndex="0" aria-label="Simulated response JSON">{JSON.stringify(result.response, null, 2)}</pre>
              </div>
            )}
            {!result && (
              <dl className="security-examples">
                <div><dt>200 OK</dt><dd>Read your own catalog or update an owned product with a valid schedule.</dd></div>
                <div><dt>401 Unauthorized</dt><dd>The request has no valid session.</dd></div>
                <div><dt>404 Not Found</dt><dd>A valid schedule update finds no product owned by the session retailer.</dd></div>
                <div><dt>400 Bad Request</dt><dd>A signed-in request supplies an invalid interval.</dd></div>
              </dl>
            )}
          </div>
        </div>
      </div>

      <div className="security-notes">
        <p>
          Protected routes resolve retailer identity from the verified session and apply it to product reads and writes.
          PostgreSQL composite foreign keys protect stored relationships by preventing references to another retailer’s product.
        </p>
        <p>A successful schedule update illustrates saved settings. Automatic per-product collection workers remain incomplete.</p>
        <div className="database-sources">
          {evidence.map(({ label, url }) => (
            <a key={url} className="case-link" href={url}>
              {label} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

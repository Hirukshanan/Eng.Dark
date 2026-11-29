import { useId, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const width = 900;
const height = 400;
const markerKinds = ['normal', 'selected'];
const keyNames = { PK: 'Primary key', FK: 'Foreign key', UNIQUE: 'Unique' };

function SchemaLink({ href, children }) {
  return (
    <a className="case-link" href={href}>
      {children} <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}

export default function ProjectDatabaseDiagram({ database }) {
  const id = useId();
  const [selectedName, setSelectedName] = useState(database.initialEntity);
  const { entities, relationships, contribution, scheduling, source, migrations } = database;
  const selected = entities.find(entity => entity.name === selectedName);
  const isRelated = ({ child, parent }) => child === selectedName || parent === selectedName;
  const selectedRelationships = relationships.filter(isRelated);

  return (
    <section className="detail-panel project-database" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>PostgreSQL schema</h2>
      <p className="architecture-summary">
        Simplified entity–relationship diagram of the application tables. It shows schema metadata only and has no live database connection.
      </p>

      <div className="database-layout">
        <div className="database-map">
          <p className="database-instruction">Select a table to inspect its columns and constraints.</p>
          <div className="architecture-diagram database-diagram" role="group" aria-label="Database entities">
            <svg className="architecture-edges" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
              <defs>
                {markerKinds.map(kind => (
                  <marker
                    key={kind}
                    id={`${id}-db-arrow-${kind}`}
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="8"
                    markerHeight="8"
                    markerUnits="userSpaceOnUse"
                    orient="auto"
                  >
                    <path className={`architecture-arrow database-arrow--${kind}`} d="M0 0 L8 4 L0 8 Z" />
                  </marker>
                ))}
              </defs>
              {relationships.map(relation => {
                const { child, parent, optional, path } = relation;
                const kind = isRelated(relation) ? 'selected' : 'normal';
                return (
                  <path
                    key={`${child}-${parent}`}
                    d={path}
                    className={`architecture-edge database-edge--${kind}${optional ? ' database-edge--optional' : ''}`}
                    markerEnd={`url(#${id}-db-arrow-${kind})`}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </svg>
            {entities.map(({ name, x, y }) => (
              <button
                key={name}
                type="button"
                className="architecture-node database-node"
                aria-pressed={name === selectedName}
                aria-controls={`${id}-entity`}
                style={{ left: `${x / width * 100}%`, top: `${y / height * 100}%` }}
                onClick={() => setSelectedName(name)}
              >
                <code>{name}</code>
              </button>
            ))}
          </div>
          <ul className="database-legend" aria-label="Relationship cardinality key">
            <li><i aria-hidden="true" /> Required parent (1)</li>
            <li><i className="database-legend-optional" aria-hidden="true" /> Optional parent (0..1)</li>
            <li>Arrows point from child to parent. Each parent may have 0..* children.</li>
          </ul>
        </div>

        <section id={`${id}-entity`} className="architecture-details database-entity" aria-label="Selected entity">
          <div aria-live="polite" aria-atomic="true">
            <h3><code>{selected.name}</code></h3>
            <p>{selected.description}</p>
          </div>

          <table className="database-columns" aria-label={`Columns in ${selected.name}`}>
            <thead>
              <tr><th scope="col">Column</th><th scope="col">Type</th><th scope="col">Keys &amp; nullability</th></tr>
            </thead>
            <tbody>
              {selected.columns.map(([name, type, ...flags]) => (
                <tr key={name}>
                  <th scope="row"><code>{name}</code></th>
                  <td><code>{type}</code></td>
                  <td>
                    <div className="database-field-flags">
                      {flags.filter(flag => flag !== 'NULL').map(flag => (
                        <abbr key={flag} title={keyNames[flag]} className={`database-tag database-tag--${flag.toLowerCase()}`}>{flag}</abbr>
                      ))}
                      <span className={flags.includes('NULL') ? 'database-tag database-tag--null' : 'database-required'}>
                        {flags.includes('NULL') ? 'Nullable' : 'Not null'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {selected.constraints && (
            <>
              <h4>Constraints</h4>
              <ul>{selected.constraints.map(constraint => <li key={constraint}>{constraint}</li>)}</ul>
            </>
          )}
          <h4>Foreign-key relationships</h4>
          {selectedRelationships.length ? (
            <ul className="database-relationships">
              {selectedRelationships.map(({ child, parent, fields, target, optional, onDelete = 'NO ACTION' }) => (
                <li key={`${child}-${parent}`}>
                  <code>{child}({fields.join(', ')}) → {parent}({target.join(', ')})</code>
                  <span>{optional ? '0..1' : '1'} parent per child · 0..* children per parent · ON DELETE {onDelete}</span>
                </li>
              ))}
            </ul>
          ) : <p>No foreign-key relationships.</p>}
        </section>

        <div className="database-notes">
          <div>
            <h3>Composite keys and retailer isolation</h3>
            <p>
              On observations and attempts, <code>(product_id, retailer_id)</code> references <code>products(id, retailer_id)</code>.
              If a product is linked, it must belong to the same retailer. If <code>product_id</code> is NULL, the required retailer foreign key still applies.
              Foreign keys do not authorize SELECT queries. Protected API routes derive retailer identity from the verified session and scope reads and writes to that retailer.
            </p>
          </div>
          <div>
            <h3>My database engineering contribution</h3>
            <p>{contribution.description}</p>
            <SchemaLink href={contribution.url}>Database migrations and authorization · PR #14</SchemaLink>
          </div>
          <div>
            <h3>Product schedule settings</h3>
            <p>{scheduling.description}</p>
            <SchemaLink href={scheduling.url}>Scheduling migration and API commit</SchemaLink>
          </div>
        </div>
      </div>
      <footer className="database-sources">
        <SchemaLink href={source}>Database documentation</SchemaLink>
        <SchemaLink href={migrations}>Pinned SQL migrations</SchemaLink>
      </footer>
    </section>
  );
}

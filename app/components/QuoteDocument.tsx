import type { Customer, Quote, QuoteSignature } from '../app/lib/types';

type Org = NonNullable<NonNullable<Quote['sent']>['org']>;
const UNIT: Record<string, string> = { eenheid: 'per eenheid', uur: 'per uur', aanvraag: 'op aanvraag' };
const date = (iso: string) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

/** De offerte zelf: voorblad + pagina met diensten, prijzen en limieten (punt 7), met handtekening (punt 8). */
export default function QuoteDocument({ q, org, customer, signature, termsName }: { q: Omit<Quote, 'sent' | 'status' | 'token' | 'signature'>; org?: Org; customer?: Customer; signature?: QuoteSignature; termsName?: string }) {
  const logo = org?.logo ? `data:${org.logo.mediaType};base64,${org.logo.data}` : '';
  return (
    <div className="qd">
      <section className="qd-page qd-cover">
        <header className="qd-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt={org?.name ?? ''} className="qd-logo" /> : <strong className="qd-org">{org?.name}</strong>}
          <div className="qd-org-lines">
            {org?.name}
            <br />
            {org?.address}
            <br />
            {org?.postcode} {org?.city}
            {org?.kvk && (
              <>
                <br />
                KvK {org.kvk}
              </>
            )}
          </div>
        </header>
        <div className="qd-cover-body">
          <p className="qd-label">Offerte</p>
          <h1>{q.title}</h1>
          <p className="qd-number">
            {q.number} · {date(q.createdAt)} · geldig tot {date(q.validUntil)}
          </p>
          <div className="qd-to">
            <p className="qd-label">Voor</p>
            <strong>{customer?.name ?? '—'}</strong>
            {customer?.contact && <span>t.a.v. {customer.contact}</span>}
            <span>{customer?.address}</span>
            <span>
              {customer?.postcode} {customer?.city}
            </span>
            {customer?.kvk && <span>KvK {customer.kvk}</span>}
          </div>
          {q.intro && <p className="qd-intro">{q.intro}</p>}
        </div>
      </section>

      <section className="qd-page">
        {q.kind === 'abonnement' ? (
          <>
            <h2>Abonnement</h2>
            <table className="qd-table">
              <tbody>
                <tr>
                  <th>Maandprijs</th>
                  <td>{q.monthlyPrice} per maand (excl. btw)</td>
                </tr>
                {q.bookingLimit && (
                  <tr>
                    <th>Boekingen</th>
                    <td>tot {q.bookingLimit} boekingen per jaar</td>
                  </tr>
                )}
                {q.adviceHours && (
                  <tr>
                    <th>Adviesuren</th>
                    <td>
                      {q.adviceHours} uur per {q.advicePeriod}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {q.included.length > 0 && (
              <>
                <h3>Inbegrepen</h3>
                <ul className="qd-list">
                  {q.included.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            {q.rates.length > 0 && (
              <>
                <h3>Werk buiten het abonnement</h3>
                <table className="qd-table">
                  <tbody>
                    {q.rates.map((r, i) => (
                      <tr key={i}>
                        <th>{r.service}</th>
                        <td>{r.unit === 'aanvraag' ? 'prijs op aanvraag' : `${r.price} ${r.unitLabel || UNIT[r.unit]}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </>
        ) : (
          <>
            <h2>Opdracht</h2>
            <p className="qd-scope">{q.scope || '—'}</p>
            <table className="qd-table">
              <tbody>
                <tr>
                  <th>Prijs</th>
                  <td>{q.price} (excl. btw)</td>
                </tr>
                {q.executionDate && (
                  <tr>
                    <th>Uitvoeringsdatum</th>
                    <td>{date(q.executionDate)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </>
        )}
        <p className="qd-terms">Op deze offerte zijn de algemene voorwaarden van {org?.name ?? 'het kantoor'} van toepassing{termsName ? ` (${termsName})` : ''}.</p>

        {signature && (
          <div className="qd-signature">
            <span className="qd-typed">{signature.typed ?? signature.name}</span>
            <p>
              <strong>Elektronisch geaccepteerd</strong>
              <br />
              {signature.name} · {signature.email}
              <br />
              {new Date(signature.at).toLocaleString('nl-NL', { dateStyle: 'long', timeStyle: 'medium', timeZone: signature.timezone })} ({signature.timezone})
              {signature.ip && (
                <>
                  <br />
                  IP-adres {signature.ip}
                </>
              )}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

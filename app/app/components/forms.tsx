'use client';

import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { Attachment, Client, Task, Ticket } from '../lib/types';
import { t as tr } from '../lib/i18n';
import { useConfirm, useToast } from './feedback';
import CustomerPicker from './CustomerPicker';
import DropZone from './DropZone';

export function ClientForm({ initial, customerId, onDone }: { initial?: Client; customerId?: string; onDone: (id: string) => void }) {
  const { ws, update, uid, space } = useWorkspace();
  const [name, setName] = useState(initial?.name ?? '');
  const [customer, setCustomer] = useState(initial?.customerId ?? customerId ?? '');

  function submit(e: FormEvent) {
    e.preventDefault();
    const id = initial?.id ?? uid();
    const c: Client = { id, spaceId: initial?.spaceId ?? space?.id ?? '', name: name.trim(), customerId: customer || undefined };
    update(
      (ws) => ({
        ...ws,
        clients: initial ? ws.clients.map((x) => (x.id === id ? c : x)) : [...ws.clients, c],
      }),
      `${initial ? 'Project bijgewerkt' : 'Project toegevoegd'}: ${c.name}`,
    );
    onDone(id);
  }

  return (
    <form className="tk-form" onSubmit={submit}>
      <label>
        {tr('Naam')}
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Bijv. Jaarrekening 2026')} required />
      </label>
      <label>
        {tr('Klant')}
        <select value={customer} onChange={(e) => setCustomer(e.target.value)} required={!initial || Boolean(initial.customerId)}>
          <option value="">{tr('— Kies een klant —')}</option>
          {(ws.customers ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <button className="tk-btn primary">{tr('Opslaan')}</button>
    </form>
  );
}

export function TaskForm({ initial, clientId, customerId, ticketId, onDone }: { initial?: Task; clientId?: string; customerId?: string; ticketId?: string; onDone: () => void }) {
  const { ws, me, update, uid } = useWorkspace();
  const confirm = useConfirm();
  const [t, setT] = useState<Omit<Task, 'id'>>(
    initial ?? {
      clientId: clientId ?? '',
      customerId: customerId ?? ws.clients.find((p) => p.id === clientId)?.customerId,
      ticketId,
      title: '',
      status: 'todo',
      assigneeId: me.id,
      deadline: '',
    },
  );
  const set = (k: keyof Omit<Task, 'id'>) => (e: { target: { value: string } }) => setT({ ...t, [k]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    const id = initial?.id ?? uid();
    update(
      (w) => ({ ...w, tasks: initial ? w.tasks.map((x) => (x.id === id ? { ...t, id } : x)) : [...w.tasks, { ...t, id }] }),
      `${initial ? 'Taak bijgewerkt' : 'Taak aangemaakt'}: ${t.title}`,
    );
    onDone();
  }

  async function remove() {
    if (!initial) return;
    if (!(await confirm({ title: tr('Taak verwijderen?'), text: initial.title, danger: true }))) return;
    update((w) => ({ ...w, tasks: w.tasks.filter((x) => x.id !== initial.id) }), `Taak verwijderd: ${initial.title}`);
    onDone();
  }

  return (
    <form className="tk-form" onSubmit={submit}>
      <label>
        {tr('Taak')}
        <input value={t.title} onChange={set('title')} placeholder={tr('Btw-aangifte Q1')} required />
      </label>
      <CustomerPicker customerId={t.customerId} clientId={t.clientId} onChange={(v) => setT({ ...t, ...v })} allowInternal />
      <div className="tk-grid-2">
        <label>
          {tr('Toegewezen aan')}
          <select value={t.assigneeId} onChange={set('assigneeId')}>
            {ws.members
              .filter((m) => m.status === 'actief')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {tr('Deadline')}
          <input type="date" value={t.deadline} onChange={set('deadline')} />
        </label>
        <label>
          {tr('Status')}
          <select value={t.status} onChange={set('status')}>
            <option value="todo">{tr('Te doen')}</option>
            <option value="bezig">{tr('Bezig')}</option>
            <option value="klaar">{tr('Klaar')}</option>
          </select>
        </label>
      </div>
      <div className="tk-actions">
        <button className="tk-btn primary">{tr('Opslaan')}</button>
        {initial && (
          <button type="button" className="tk-btn danger" onClick={remove}>
            {tr('Verwijderen')}
          </button>
        )}
      </div>
    </form>
  );
}

export function readFile(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve({ name: file.name, mediaType: file.type, data: String(r.result).split(',')[1] ?? '' });
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export const MAX_UPLOAD = 3 * 1024 * 1024; // base64 + JSON moet onder de 4,5 MB van Vercel blijven

export function TicketForm({ clientId, customerId, onDone }: { clientId?: string; customerId?: string; onDone: (id: string) => void }) {
  const { ws, update, uid } = useWorkspace();
  const toast = useToast();
  const [t, setT] = useState<{ clientId: string; customerId?: string; subject: string; message: string }>({
    clientId: clientId ?? '',
    customerId: customerId ?? ws.clients.find((p) => p.id === clientId)?.customerId,
    subject: '',
    message: '',
  });
  const [file, setFile] = useState<File | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (file && file.size > MAX_UPLOAD) return toast(tr('Bestand is groter dan 3 MB.'), 'error');
    const attachment = file ? await readFile(file) : undefined;
    const ticket: Ticket = { id: uid(), ...t, status: 'open', createdAt: new Date().toISOString(), attachment, letters: [] };
    update((w) => ({ ...w, tickets: [ticket, ...w.tickets] }), `Ticket aangemaakt: ${t.subject}`);
    onDone(ticket.id);
  }

  return (
    <form className="tk-form" onSubmit={submit}>
      <CustomerPicker customerId={t.customerId} clientId={t.clientId} onChange={(v) => setT({ ...t, ...v })} />
      <label>
        {tr('Onderwerp')}
        <input value={t.subject} onChange={(e) => setT({ ...t, subject: e.target.value })} placeholder={tr('Aanslag ontvangen')} required />
      </label>
      <label>
        {tr('Bericht van de klant')}
        <textarea value={t.message} onChange={(e) => setT({ ...t, message: e.target.value })} rows={4} />
      </label>
      <DropZone accept="application/pdf,image/png,image/jpeg,image/webp" hint onFiles={(f) => setFile(f[0] ?? null)}>
        <label>
          {tr('Document (aanslag, brief) – pdf of foto')}
          <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        {file && <small className="tk-dropzone-hint">📄 {file.name}</small>}
      </DropZone>
      <button className="tk-btn primary">{tr('Ticket aanmaken')}</button>
    </form>
  );
}

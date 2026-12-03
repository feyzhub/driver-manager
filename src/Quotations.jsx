import { useEffect, useState } from 'react';

const API_URL = 'https://driver-manager-api.feyrezdgreat.workers.dev';

function today() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString().slice(0, 10);
}

function money(value) {
    return 'MVR ' + Number(value || 0).toFixed(2);
}

const styles = {
    page: { maxWidth: 1100, margin: '0 auto', padding: '20px 16px 50px' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 },
    card: { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 18, marginBottom: 16 },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 13 },
    field: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 },
    label: { fontSize: 13, fontWeight: 600, color: '#374151' },
    input: { width: '100%', minHeight: 42, boxSizing: 'border-box', padding: '9px 11px', border: '1px solid #d1d5db', borderRadius: 8, font: 'inherit', background: '#fff' },
    button: { minHeight: 42, padding: '0 16px', border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' },
    secondary: { minHeight: 40, padding: '0 14px', border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', color: '#374151', fontWeight: 600, cursor: 'pointer' },
    danger: { minHeight: 38, padding: '0 12px', border: '1px solid #fecaca', borderRadius: 8, background: '#fff1f2', color: '#b91c1c', cursor: 'pointer' },
    tableWrap: { overflowX: 'auto' },
    table: { width: '100%', borderCollapse: 'collapse', minWidth: 650, fontSize: 13 },
    th: { textAlign: 'left', padding: 11, background: '#f8fafc', borderBottom: '1px solid #e5e7eb', color: '#475569', whiteSpace: 'nowrap' },
    td: { padding: 11, borderBottom: '1px solid #f1f5f9', color: '#374151', verticalAlign: 'middle' },
    error: { padding: 12, background: '#fee2e2', color: '#991b1b', borderRadius: 8, marginBottom: 14 },
    success: { padding: 12, background: '#dcfce7', color: '#166534', borderRadius: 8, marginBottom: 14 },
    muted: { color: '#64748b', fontSize: 13 },
    totalRow: { display: 'flex', justifyContent: 'space-between', gap: 20, padding: '7px 0', fontSize: 14 },
    badge: { display: 'inline-block', padding: '5px 9px', borderRadius: 20, background: '#eff6ff', color: '#1d4ed8', fontSize: 11, fontWeight: 700 }
};

function statusColor(status) {
    if (status === 'Accepted') return { background: '#dcfce7', color: '#166534' };
    if (status === 'Rejected') return { background: '#fee2e2', color: '#991b1b' };
    if (status === 'Sent') return { background: '#dbeafe', color: '#1d4ed8' };
    if (status === 'Expired') return { background: '#f3f4f6', color: '#475569' };
    return { background: '#fef3c7', color: '#92400e' };
}

function QuotationDocument({ quotation, onClose }) {
    const rows = quotation.items || [];

    return (
        <div>
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginBottom: 15 }}>
                <button style={styles.secondary} onClick={onClose}>Back</button>
                <button style={styles.button} onClick={() => window.print()}>Print / Save PDF</button>
            </div>

            <article id="quotation-print" style={{ background: '#fff', color: '#111827', padding: 35, maxWidth: 850, margin: '0 auto', border: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
                    <div>
                        <h2 style={{ margin: 0 }}>Hussain Faisal</h2>
                        <p style={{ margin: '5px 0', color: '#475569' }}>7762796</p>
                        <p style={{ margin: 0, color: '#475569' }}>Thulusdhoo, Maldives</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <strong style={{ color: '#2563eb', letterSpacing: 1 }}>DRIVER MANAGER</strong>
                        <h1 style={{ margin: '10px 0', fontSize: 28 }}>QUOTATION</h1>
                        <div>{quotation.quotationNumber}</div>
                        <div style={{ marginTop: 5 }}>Date: {quotation.createdDate}</div>
                        <div>Valid until: {quotation.validUntil || '—'}</div>
                        <div style={{ marginTop: 7 }}>{quotation.status}</div>
                    </div>
                </div>

                <hr style={{ border: 0, borderTop: '2px solid #2563eb', margin: '25px 0' }} />

                <h4 style={{ color: '#2563eb', marginBottom: 7 }}>PREPARED FOR</h4>
                <strong>{quotation.accountName}</strong>
                {quotation.contactName && <div>{quotation.contactName}</div>}
                <div style={{ marginTop: 8, color: '#64748b', fontSize: 13 }}>
                    Service period: {quotation.serviceStart || '—'} to {quotation.serviceEnd || '—'}
                </div>

                <div style={{ overflowX: 'auto', marginTop: 25 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                            <tr style={{ background: '#eff6ff' }}>
                                {['Description', 'Service date', 'Qty', 'Rate', 'Amount'].map(h =>
                                    <th key={h} style={{ textAlign: 'left', padding: 10, borderBottom: '1px solid #dbeafe' }}>{h}</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((item, index) => (
                                <tr key={index}>
                                    <td style={{ padding: 10, borderBottom: '1px solid #e5e7eb' }}>{item.description}</td>
                                    <td style={{ padding: 10, borderBottom: '1px solid #e5e7eb' }}>{item.serviceDate || '—'}</td>
                                    <td style={{ padding: 10, borderBottom: '1px solid #e5e7eb' }}>{item.quantity}</td>
                                    <td style={{ padding: 10, borderBottom: '1px solid #e5e7eb' }}>{money(item.rate)}</td>
                                    <td style={{ padding: 10, borderBottom: '1px solid #e5e7eb' }}>{money(item.lineTotal)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div style={{ maxWidth: 320, marginLeft: 'auto', marginTop: 22 }}>
                    <div style={styles.totalRow}><span>Subtotal</span><strong>{money(quotation.subtotal)}</strong></div>
                    <div style={styles.totalRow}><span>Adjustments</span><strong>{money(quotation.adjustments)}</strong></div>
                    <div style={{ ...styles.totalRow, borderTop: '2px solid #2563eb', marginTop: 8, paddingTop: 12, fontSize: 17 }}>
                        <strong>Total</strong><strong>{money(quotation.total)}</strong>
                    </div>
                </div>

                {quotation.notes && (
                    <div style={{ marginTop: 25 }}>
                        <strong>Notes</strong>
                        <p style={{ whiteSpace: 'pre-wrap' }}>{quotation.notes}</p>
                    </div>
                )}

                <div style={{ marginTop: 50, paddingTop: 15, borderTop: '1px solid #e5e7eb', textAlign: 'center', color: '#64748b' }}>
                    Thank you for considering our services.
                </div>
            </article>

            <style>{`
                @media print {
                    body * { visibility: hidden !important; }
                    #quotation-print, #quotation-print * { visibility: visible !important; }
                    #quotation-print {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        max-width: none !important;
                        border: 0 !important;
                        padding: 15mm !important;
                    }
                    .no-print { display: none !important; }
                    @page { size: A4; margin: 10mm; }
                }
            `}</style>
        </div>
    );
}

export default function Quotations({ session, onBack, onSessionExpired }) {
    const [quotations, setQuotations] = useState([]);
    const [selected, setSelected] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [accounts, setAccounts] = useState([]);

    const [form, setForm] = useState({
        accountName: '',
        contactName: '',
        createdDate: today(),
        validUntil: '',
        serviceStart: today(),
        serviceEnd: today(),
        adjustments: 0,
        notes: '',
        items: [{
            description: 'Individual ride',
            serviceDate: today(),
            quantity: 1,
            rate: 0,
            notes: ''
        }]
    });

    const subtotal = form.items.reduce((sum, item) =>
        sum + Number(item.quantity || 0) * Number(item.rate || 0), 0);
    const total = Math.round((subtotal + Number(form.adjustments || 0) + Number.EPSILON) * 100) / 100;

    async function api(action, data) {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, token: session.token, ...data })
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
            if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
            throw new Error(result.message || 'Request failed.');
        }
        return result;
    }

    async function load() {
        setLoading(true);
        setError('');
        try {
            const result = await api('getQuotations', {});
            setQuotations(result.quotations || []);
            setAccounts(result.accounts || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    function updateForm(key, value) {
        setForm(current => ({ ...current, [key]: value }));
    }

    function updateItem(index, key, value) {
        setForm(current => ({
            ...current,
            items: current.items.map((item, i) =>
                i === index ? { ...item, [key]: value } : item)
        }));
    }

    function addItem() {
        setForm(current => ({
            ...current,
            items: [...current.items, {
                description: 'Individual ride',
                serviceDate: today(),
                quantity: 1,
                rate: 0,
                notes: ''
            }]
        }));
    }

    function removeItem(index) {
        setForm(current => ({
            ...current,
            items: current.items.filter((item, i) => i !== index)
        }));
    }

    async function saveQuotation(event) {
        event.preventDefault();
        setSaving(true);
        setError('');
        setMessage('');

        try {
            const result = await api('saveQuotation', {
                quotation: {
                    ...form,
                    items: form.items.map(item => ({
                        ...item,
                        quantity: Number(item.quantity),
                        rate: Number(item.rate)
                    }))
                }
            });
            setMessage('Quotation ' + result.quotationNumber + ' saved successfully.');
            setShowForm(false);
            setForm({
                accountName: '', contactName: '', createdDate: today(),
                validUntil: '', serviceStart: today(), serviceEnd: today(),
                adjustments: 0, notes: '',
                items: [{ description: 'Individual ride', serviceDate: today(), quantity: 1, rate: 0, notes: '' }]
            });
            await load();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    async function changeStatus(quotation, status) {
        if (status === 'Accepted' && !window.confirm('Mark this quotation as accepted?')) return;
        try {
            await api('updateQuotationStatus', {
                quotationId: quotation.quotationId,
                status
            });
            setSelected(null);
            setMessage('Quotation status updated to ' + status + '.');
            await load();
        } catch (err) {
            setError(err.message);
        }
    }

    async function convertToAssignment(quotation) {
        if (!window.confirm('Convert this accepted quotation into a planned service assignment? This will not create completed rides or an invoice.')) return;
        try {
            const result = await api('convertQuotationToSession', {
                quotationId: quotation.quotationId
            });
            setMessage('Planned assignment created: ' + result.sessionName);
            setSelected(null);
            await load();
        } catch (err) {
            setError(err.message);
        }
    }

    if (selected) {
        return (
            <main style={styles.page}>
                <QuotationDocument quotation={selected} onClose={() => setSelected(null)} />
                <section style={styles.card}>
                    <strong>Quotation actions</strong>
                    <p style={styles.muted}>Status: {selected.status}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
                        {selected.status === 'Draft' && <button style={styles.secondary} onClick={() => changeStatus(selected, 'Sent')}>Mark as Sent</button>}
                        {['Draft', 'Sent'].includes(selected.status) && <button style={styles.button} onClick={() => changeStatus(selected, 'Accepted')}>Mark Accepted</button>}
                        {['Draft', 'Sent'].includes(selected.status) && <button style={styles.danger} onClick={() => changeStatus(selected, 'Rejected')}>Reject</button>}
                        {selected.status === 'Accepted' && <button style={styles.button} onClick={() => convertToAssignment(selected)}>Convert to planned assignment</button>}
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main style={styles.page}>
            <header style={styles.header}>
                <div>
                    <h1 style={{ margin: 0 }}>Quotations</h1>
                    <p style={styles.muted}>Prepare and manage organisation service quotations</p>
                </div>
                <button style={styles.secondary} onClick={onBack}>Back</button>
            </header>

            {error && <div style={styles.error}>{error}</div>}
            {message && <div style={styles.success}>{message}</div>}

            {!showForm && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 15 }}>
                    <span style={styles.muted}>{quotations.length} quotations</span>
                    <button style={styles.button} onClick={() => { setShowForm(true); setMessage(''); }}>+ New quotation</button>
                </div>
            )}

            {showForm && (
                <form style={styles.card} onSubmit={saveQuotation}>
                    <h2 style={{ marginTop: 0 }}>New quotation</h2>

                    <div style={styles.grid}>
                        <div style={styles.field}>
                            <label style={styles.label}>Organisation</label>
                            <input list="organisation-options" style={styles.input} required value={form.accountName}
                                onChange={e => updateForm('accountName', e.target.value)} placeholder="Organisation name" />
                            <datalist id="organisation-options">
                                {accounts.map(account => <option key={account.accountId} value={account.accountName} />)}
                            </datalist>
                        </div>
                        <div style={styles.field}>
                            <label style={styles.label}>Officer / visitor name (optional)</label>
                            <input style={styles.input} value={form.contactName}
                                onChange={e => updateForm('contactName', e.target.value)} />
                        </div>
                        <div style={styles.field}>
                            <label style={styles.label}>Quotation date</label>
                            <input type="date" style={styles.input} required value={form.createdDate}
                                onChange={e => updateForm('createdDate', e.target.value)} />
                        </div>
                        <div style={styles.field}>
                            <label style={styles.label}>Valid until</label>
                            <input type="date" style={styles.input} value={form.validUntil}
                                onChange={e => updateForm('validUntil', e.target.value)} />
                        </div>
                        <div style={styles.field}>
                            <label style={styles.label}>Service start</label>
                            <input type="date" style={styles.input} required value={form.serviceStart}
                                onChange={e => updateForm('serviceStart', e.target.value)} />
                        </div>
                        <div style={styles.field}>
                            <label style={styles.label}>Service end</label>
                            <input type="date" style={styles.input} required value={form.serviceEnd}
                                onChange={e => updateForm('serviceEnd', e.target.value)} />
                        </div>
                    </div>

                    <h3>Service items</h3>
                    {form.items.map((item, index) => (
                        <div key={index} style={{ padding: 13, border: '1px solid #e5e7eb', borderRadius: 10, marginBottom: 12 }}>
                            <div style={styles.grid}>
                                <div style={styles.field}>
                                    <label style={styles.label}>Service type</label>
                                    <select style={styles.input} value={item.description}
                                        onChange={e => updateItem(index, 'description', e.target.value)}>
                                        <option>Individual ride</option>
                                        <option>Hourly service</option>
                                        <option>Arrival transfer</option>
                                        <option>Departure transfer</option>
                                        <option>Other service</option>
                                    </select>
                                </div>
                                <div style={styles.field}>
                                    <label style={styles.label}>Service date</label>
                                    <input type="date" required style={styles.input} value={item.serviceDate}
                                        onChange={e => updateItem(index, 'serviceDate', e.target.value)} />
                                </div>
                                <div style={styles.field}>
                                    <label style={styles.label}>Quantity / hours</label>
                                    <input type="number" min="0.01" step="0.01" required style={styles.input}
                                        value={item.quantity} onChange={e => updateItem(index, 'quantity', e.target.value)} />
                                </div>
                                <div style={styles.field}>
                                    <label style={styles.label}>Rate (MVR)</label>
                                    <input type="number" min="0" step="0.01" required style={styles.input}
                                        value={item.rate} onChange={e => updateItem(index, 'rate', e.target.value)} />
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                                <span style={styles.muted}>Line total: <strong>{money(Number(item.quantity) * Number(item.rate))}</strong></span>
                                {form.items.length > 1 && <button type="button" style={styles.danger} onClick={() => removeItem(index)}>Remove item</button>}
                            </div>
                        </div>
                    ))}

                    <button type="button" style={styles.secondary} onClick={addItem}>+ Add another service</button>

                    <div style={{ maxWidth: 340, margin: '20px 0 20px auto' }}>
                        <div style={styles.totalRow}><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                        <div style={styles.field}>
                            <label style={styles.label}>Adjustments (+ / - MVR)</label>
                            <input type="number" step="0.01" style={styles.input} value={form.adjustments}
                                onChange={e => updateForm('adjustments', e.target.value)} />
                        </div>
                        <div style={{ ...styles.totalRow, borderTop: '2px solid #2563eb', paddingTop: 12, fontSize: 17 }}>
                            <strong>Total</strong><strong>{money(total)}</strong>
                        </div>
                    </div>

                    <div style={styles.field}>
                        <label style={styles.label}>Notes / terms</label>
                        <textarea style={{ ...styles.input, minHeight: 85 }} value={form.notes}
                            onChange={e => updateForm('notes', e.target.value)} />
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        <button style={styles.button} disabled={saving || total <= 0}>{saving ? 'Saving...' : 'Save quotation'}</button>
                        <button type="button" style={styles.secondary} onClick={() => setShowForm(false)}>Cancel</button>
                    </div>
                </form>
            )}

            {!showForm && (
                <section style={styles.card}>
                    <h2 style={{ marginTop: 0 }}>Quotation list</h2>
                    {loading ? <p style={styles.muted}>Loading quotations...</p> :
                        quotations.length === 0 ? <p style={styles.muted}>No quotations yet. Create your first quotation.</p> :
                            <div style={styles.tableWrap}>
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            {['Quotation', 'Organisation', 'Date', 'Total', 'Status', ''].map(h =>
                                                <th key={h} style={styles.th}>{h}</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {quotations.map(q => (
                                            <tr key={q.quotationId}>
                                                <td style={styles.td}><strong>{q.quotationNumber}</strong></td>
                                                <td style={styles.td}>{q.accountName}</td>
                                                <td style={styles.td}>{q.createdDate}</td>
                                                <td style={styles.td}>{money(q.total)}</td>
                                                <td style={styles.td}><span style={{ ...styles.badge, ...statusColor(q.status) }}>{q.status}</span></td>
                                                <td style={styles.td}>
                                                    <button style={styles.secondary} onClick={() => setSelected(q)}>Open</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                    }
                </section>
            )}
        </main>
    );
}
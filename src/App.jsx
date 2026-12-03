import { useEffect, useState } from 'react';
import './App.css';
import AddRide from './AddRide';

const API_URL = 'https://driver-manager-api.feyrezdgreat.workers.dev';

function getSavedSession() {
    const token =
        localStorage.getItem('driverManagerToken') ||
        sessionStorage.getItem('driverManagerToken');

    const username =
        localStorage.getItem('driverManagerUsername') ||
        sessionStorage.getItem('driverManagerUsername');

    return token ? { token, username } : null;
}

function getLocalDate() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function money(value) {
    return `MVR ${Number(value || 0).toFixed(2)}`;
}

function DailyAccounts({ session, onBack, onSessionExpired }) {
    const [selectedDate, setSelectedDate] = useState(getLocalDate);
    const [accountType, setAccountType] = useState('');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function loadDailyAccounts() {
        setLoading(true);
        setError('');

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'getDailyAccounts',
                    token: session.token,
                    date: selectedDate,
                    accountType
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) {
                    onSessionExpired();
                }
                throw new Error(result.message || 'Unable to load daily accounts.');
            }

            setData(result);
        } catch (err) {
            setError(
                err.message === 'Failed to fetch'
                    ? 'Unable to connect. Check your internet connection.'
                    : err.message
            );
            setData(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadDailyAccounts();
        // Load again when the selected date or account filter changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDate, accountType]);

    return (
        <main className="dashboard-page">
            <header className="dashboard-header">
                <div>
                    <h1>Daily Accounts</h1>
                    <p>Ride records and daily payment summary</p>
                </div>
                <button className="logout-button" onClick={onBack}>Back</button>
            </header>

            <section style={styles.filterPanel}>
                <div style={styles.field}>
                    <label htmlFor="daily-date" style={styles.label}>Select date</label>
                    <input
                        id="daily-date"
                        type="date"
                        value={selectedDate}
                        onChange={event => setSelectedDate(event.target.value)}
                        style={styles.input}
                    />
                </div>

                <div style={styles.field}>
                    <label htmlFor="daily-account-type" style={styles.label}>Account type</label>
                    <select
                        id="daily-account-type"
                        value={accountType}
                        onChange={event => setAccountType(event.target.value)}
                        style={styles.input}
                    >
                        <option value="">All accounts</option>
                        <option value="Guesthouse">Guesthouses</option>
                        <option value="Government / Organisation">Government / Organisations</option>
                        <option value="Private Customer">Private customers</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={loadDailyAccounts}
                    disabled={loading}
                    style={styles.refreshButton}
                >
                    {loading ? 'Loading...' : 'Refresh'}
                </button>
            </section>

            {error && <div role="alert" style={styles.error}>{error}</div>}

            {loading && !data && (
                <div style={styles.message}>Loading daily records...</div>
            )}

            {data && (
                <>
                    <section className="dashboard-stats" style={{ marginTop: 18 }}>
                        <div className="stat-card">
                            <span>Total rides</span>
                            <strong>{data.totalRides}</strong>
                        </div>
                        <div className="stat-card">
                            <span>Total charges</span>
                            <strong>{money(data.totalCharges)}</strong>
                        </div>
                        <div className="stat-card">
                            <span>Collected</span>
                            <strong style={{ color: '#15803d' }}>{money(data.totalCollected)}</strong>
                        </div>
                        <div className="stat-card">
                            <span>Outstanding</span>
                            <strong style={{ color: '#c2410c' }}>{money(data.outstanding)}</strong>
                        </div>
                    </section>

                    <section style={styles.recordsSection}>
                        <div style={styles.recordsHeading}>
                            <h2 style={styles.sectionTitle}>Ride records</h2>
                            <span style={styles.recordCount}>{data.rides.length} records</span>
                        </div>

                        {data.rides.length === 0 ? (
                            <div style={styles.message}>
                                No rides found for this date.
                            </div>
                        ) : (
                                <div style={styles.tableWrap}>
                                    <table style={styles.table}>
                                        <thead>
                                            <tr>
                                                <th style={styles.th}>Account / Customer</th>
                                                <th style={styles.th}>Service</th>
                                                <th style={styles.th}>Time</th>
                                                <th style={styles.th}>Amount</th>
                                                <th style={styles.th}>Paid</th>
                                                <th style={styles.th}>Balance</th>
                                                <th style={styles.th}>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {[...data.rides].reverse().map(ride => (
                                                <tr key={ride.transactionId}>
                                                    <td style={styles.td}>
                                                        <strong>{ride.accountName}</strong>
                                                        {ride.customerName && (
                                                            <small style={styles.subText}>{ride.customerName}</small>
                                                        )}
                                                        <small style={styles.subText}>{ride.accountType}</small>
                                                    </td>
                                                    <td style={styles.td}>
                                                        {ride.serviceType}
                                                        {ride.description && (
                                                            <small style={styles.subText}>{ride.description}</small>
                                                        )}
                                                    </td>
                                                    <td style={styles.td}>
                                                        {ride.startTime
                                                            ? `${ride.startTime}${ride.endTime ? ` – ${ride.endTime}` : ''}`
                                                            : '—'}
                                                    </td>
                                                    <td style={styles.td}>{money(ride.amount)}</td>
                                                    <td style={styles.td}>{money(ride.amountPaid)}</td>
                                                    <td style={styles.td}>{money(ride.balance)}</td>
                                                    <td style={styles.td}>
                                                        <span style={statusStyle(ride.paymentStatus)}>
                                                            {ride.paymentStatus}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                    </section>
                </>
            )}
        </main>
    );
}

function statusStyle(status) {
    const base = {
        display: 'inline-block',
        padding: '5px 9px',
        borderRadius: 20,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: 'nowrap'
    };

    if (status === 'Paid') {
        return { ...base, color: '#166534', background: '#dcfce7' };
    }
    if (status === 'Partially Paid') {
        return { ...base, color: '#92400e', background: '#fef3c7' };
    }
    return { ...base, color: '#9a3412', background: '#ffedd5' };
}

const styles = {
    filterPanel: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'end',
        gap: 12,
        padding: 16,
        background: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        marginTop: 18
    },
    field: {
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        flex: '1 1 190px'
    },
    label: {
        fontSize: 13,
        fontWeight: 600,
        color: '#374151'
    },
    input: {
        width: '100%',
        minHeight: 42,
        boxSizing: 'border-box',
        padding: '9px 11px',
        border: '1px solid #d1d5db',
        borderRadius: 8,
        background: '#fff',
        color: '#111827',
        font: 'inherit'
    },
    refreshButton: {
        minHeight: 42,
        padding: '0 18px',
        border: 0,
        borderRadius: 8,
        background: '#2563eb',
        color: '#fff',
        fontWeight: 600,
        cursor: 'pointer'
    },
    error: {
        marginTop: 16,
        padding: 13,
        borderRadius: 9,
        color: '#991b1b',
        background: '#fee2e2',
        border: '1px solid #fecaca'
    },
    message: {
        padding: 24,
        marginTop: 16,
        textAlign: 'center',
        color: '#6b7280',
        background: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: 12
    },
    recordsSection: {
        marginTop: 24,
        padding: 16,
        background: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: 12
    },
    recordsHeading: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        marginBottom: 14
    },
    sectionTitle: {
        margin: 0,
        fontSize: 18,
        color: '#111827'
    },
    recordCount: {
        color: '#6b7280',
        fontSize: 13
    },
    tableWrap: {
        width: '100%',
        overflowX: 'auto'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        textAlign: 'left',
        fontSize: 13
    },
    th: {
        padding: '11px 10px',
        background: '#f9fafb',
        color: '#4b5563',
        borderBottom: '1px solid #e5e7eb',
        whiteSpace: 'nowrap'
    },
    td: {
        padding: '12px 10px',
        borderBottom: '1px solid #f1f5f9',
        color: '#374151',
        verticalAlign: 'top',
        whiteSpace: 'nowrap'
    },
    subText: {
        display: 'block',
        marginTop: 4,
        color: '#6b7280',
        fontSize: 11,
        whiteSpace: 'normal'
    }
};


function AccountsPage({ session, onBack, onSessionExpired, onViewStatement }) {
    const [accountType, setAccountType] = useState('');
    const [accounts, setAccounts] = useState([]);
    const [totals, setTotals] = useState(null);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selectedRideIds, setSelectedRideIds] = useState([]);
    const [invoiceSaving, setInvoiceSaving] = useState(false);
    const [invoiceError, setInvoiceError] = useState('');
    const [invoiceMessage, setInvoiceMessage] = useState('');

    // Always normalise API/state values before using array methods.
    const selectedRides = selectedAccount && Array.isArray(selectedAccount.rides)
        ? selectedAccount.rides
        : [];
    const safeSelectedRideIds = Array.isArray(selectedRideIds) ? selectedRideIds : [];
    const selectedInvoiceTotal = selectedRides.reduce((sum, ride) => {
        return safeSelectedRideIds.includes(ride.transactionId)
            ? sum + Number(ride.amount || 0)
            : sum;
    }, 0);

    function toggleRideSelection(ride) {
        setInvoiceError('');
        setInvoiceMessage('');
        setSelectedRideIds(current => {
            const ids = Array.isArray(current) ? current : [];
            return ids.includes(ride.transactionId)
                ? ids.filter(id => id !== ride.transactionId)
                : [...ids, ride.transactionId];
        });
    }

    async function createInvoice() {
        if (!selectedAccount || selectedRideIds.length === 0) return;
        const confirmed = window.confirm(
            `Create an invoice for ${selectedRideIds.length} selected ride(s), total ${money(selectedInvoiceTotal)}? Once created, these rides will be linked to that invoice.`
        );
        if (!confirmed) return;

        setInvoiceSaving(true);
        setInvoiceError('');
        setInvoiceMessage('');

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'createGuesthouseInvoice',
                    token: session.token,
                    accountId: selectedAccount.accountId,
                    transactionIds: selectedRideIds
                })
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
                throw new Error(result.message || 'Unable to create invoice.');
            }

            setInvoiceMessage(
                `Invoice ${result.invoiceNumber} created. Total ${money(result.total)}. PDF generation will be added next.`
            );
            setSelectedRideIds([]);
            await loadAccountDetails(selectedAccount.accountId);
        } catch (err) {
            setInvoiceError(err.message || 'Unable to create invoice.');
        } finally {
            setInvoiceSaving(false);
        }
    }

    async function loadAccountDetails(accountId) {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'getAccounts',
                    token: session.token,
                    accountType,
                    accountId
                })
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
                throw new Error(result.message || 'Unable to load account details.');
            }
            setSelectedAccount({ ...(result.account || {}), rides: Array.isArray(result.rides) ? result.rides : [] });
        } catch (err) {
            setError(err.message || 'Unable to load account details.');
        } finally {
            setLoading(false);
        }
    }

    async function requestAccounts(payload = {}) {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'getAccounts',
                    token: session.token,
                    accountType,
                    ...payload
                })
            });
            const result = await response.json();

            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) {
                    onSessionExpired();
                }
                throw new Error(result.message || 'Unable to load accounts.');
            }

            if (payload.accountId) {
                setSelectedAccount({ ...(result.account || {}), rides: Array.isArray(result.rides) ? result.rides : [] });
            } else {
                setAccounts(Array.isArray(result.accounts) ? result.accounts : []);
                setTotals(result.totals || null);
                setSelectedAccount(null);
                setSelectedRideIds([]);
            }
        } catch (err) {
            setError(err.message === 'Failed to fetch'
                ? 'Unable to connect. Check your internet connection.'
                : err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        requestAccounts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [accountType]);

    return (
        <main className="dashboard-page">
            <header className="dashboard-header">
                <div>
                    <h1>{selectedAccount ? selectedAccount.accountName : 'Accounts'}</h1>
                    <p>{selectedAccount ? selectedAccount.accountType : 'Guesthouses, organisations and private customers'}</p>
                </div>
                <button
                    className="logout-button"
                    onClick={() => {
                        if (selectedAccount) {
                            setSelectedAccount(null);
                            setSelectedRideIds([]);
                            setInvoiceError('');
                            setInvoiceMessage('');
                        } else {
                            onBack();
                        }
                    }}
                >
                    {selectedAccount ? 'All accounts' : 'Back'}
                </button>
            </header>

            {error && <div role="alert" style={accountStyles.error}>{error}</div>}

            {!selectedAccount ? (
                <>
                    <section style={accountStyles.filterPanel}>
                        <div style={accountStyles.field}>
                            <label htmlFor="account-type-filter" style={accountStyles.label}>Account type</label>
                            <select
                                id="account-type-filter"
                                value={accountType}
                                onChange={event => setAccountType(event.target.value)}
                                style={accountStyles.input}
                            >
                                <option value="">All accounts</option>
                                <option value="Guesthouse">Guesthouses</option>
                                <option value="Government / Organisation">Government / Organisations</option>
                                <option value="Private Customer">Private customers</option>
                            </select>
                        </div>
                        <button
                            type="button"
                            style={accountStyles.refreshButton}
                            onClick={() => requestAccounts()}
                            disabled={loading}
                        >
                            {loading ? 'Loading...' : 'Refresh'}
                        </button>
                    </section>

                    {totals && (
                        <section className="dashboard-stats" style={{ marginTop: 18 }}>
                            <div className="stat-card"><span>Accounts</span><strong>{totals.totalAccounts}</strong></div>
                            <div className="stat-card"><span>Total rides</span><strong>{totals.totalRides}</strong></div>
                            <div className="stat-card"><span>Total charges</span><strong>{money(totals.totalCharges)}</strong></div>
                            <div className="stat-card"><span>Outstanding</span><strong style={{ color: '#c2410c' }}>{money(totals.outstanding)}</strong></div>
                        </section>
                    )}

                    <section style={accountStyles.listSection}>
                        <h2 style={accountStyles.sectionTitle}>Account list</h2>
                        {loading && accounts.length === 0 ? (
                            <p style={accountStyles.empty}>Loading accounts...</p>
                        ) : accounts.length === 0 ? (
                            <p style={accountStyles.empty}>No accounts found.</p>
                        ) : (
                                    <div style={accountStyles.accountGrid}>
                                        {accounts.map((account, accountIndex) => (
                                            <button
                                                key={`${account.accountId || `${account.accountType || 'account'}-${account.accountName || 'unnamed'}`}-${accountIndex}`}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedRideIds([]);
                                                    setInvoiceError('');
                                                    setInvoiceMessage('');
                                                    loadAccountDetails(account.accountId);
                                                }}
                                                style={accountStyles.accountCard}
                                            >
                                                <span style={accountStyles.accountType}>{account.accountType}</span>
                                                <strong style={accountStyles.accountName}>{account.accountName}</strong>
                                                <span style={accountStyles.accountMeta}>{account.totalRides} rides</span>
                                                <span style={accountStyles.accountBalance}>Outstanding: {money(account.outstanding)}</span>
                                                <span style={accountStyles.openLink}>View account →</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                    </section>
                </>
            ) : (
                    <section style={accountStyles.listSection}>
                        <div style={accountStyles.detailStats}>
                            <div><span>Total rides</span><strong>{selectedAccount.totalRides}</strong></div>
                            <div><span>Total charges</span><strong>{money(selectedAccount.totalCharges)}</strong></div>
                            <div><span>Collected</span><strong>{money(selectedAccount.collected ?? selectedAccount.totalCollected ?? 0)}</strong></div>
                            <div><span>Outstanding</span><strong>{money(selectedAccount.outstanding)}</strong></div>
                        </div>
                        {(selectedAccount.phone || selectedAccount.address) && (
                            <div style={accountStyles.contactInfo}>
                                {selectedAccount.phone && <div>Phone: {selectedAccount.phone}</div>}
                                {selectedAccount.address && <div>Address: {selectedAccount.address}</div>}
                            </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                            <h2 style={{ ...accountStyles.sectionTitle, margin: 0 }}>Account records</h2>
                            <button type="button" style={accountStyles.refreshButton} onClick={() => onViewStatement(selectedAccount)}>
                                View account statement
                            </button>
                        </div>
                        <h2 style={accountStyles.sectionTitle}>Ride history</h2>
                        {selectedAccount.accountType === 'Guesthouse' && (
                            <div style={accountStyles.invoiceToolbar}>
                                <div>
                                    <strong>Select rides to invoice</strong>
                                    <small>Only outstanding rides that are not already invoiced can be selected.</small>
                                </div>
                                <div style={accountStyles.selectionTotal}>
                                    <span>{selectedRideIds.length} selected</span>
                                    <strong>{money(selectedInvoiceTotal)}</strong>
                                </div>
                            </div>
                        )}
                        {selectedRides.length === 0 ? (
                            <p style={accountStyles.empty}>No rides recorded for this account yet.</p>
                        ) : (
                                <div style={accountStyles.rideList}>
                                    {selectedRides.map(ride => {
                                        const canInvoice = selectedAccount.accountType === 'Guesthouse' &&
                                            ride.balance > 0 && !ride.invoiceId;
                                        const checked = selectedRideIds.includes(ride.transactionId);
                                        return (
                                            <div key={ride.transactionId} style={accountStyles.rideCard}>
                                                {canInvoice && (
                                                    <input
                                                        type="checkbox"
                                                        aria-label={`Select ${ride.serviceType} ride on ${ride.date} for invoice`}
                                                        checked={checked}
                                                        onChange={() => toggleRideSelection(ride)}
                                                        style={{ width: 18, height: 18, flexShrink: 0 }}
                                                    />
                                                )}
                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <strong>{ride.serviceType}</strong>
                                                    <small>{ride.date}{ride.description ? ` · ${ride.description}` : ''}</small>
                                                    {ride.customerName && <small>Guest / visitor: {ride.customerName}</small>}
                                                    {ride.invoiceId && <small>Invoice: {ride.invoiceId}</small>}
                                                </div>
                                                <div style={accountStyles.rideAmounts}>
                                                    <strong>{money(ride.amount)}</strong>
                                                    <small>Paid {money(ride.amountPaid)}</small>
                                                    <small>Balance {money(ride.balance)}</small>
                                                    <span style={statusStyle(ride.paymentStatus)}>{ride.paymentStatus}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        {selectedAccount.accountType === 'Guesthouse' && selectedRideIds.length > 0 && (
                            <div style={accountStyles.invoiceAction}>
                                <button
                                    type="button"
                                    onClick={createInvoice}
                                    disabled={invoiceSaving}
                                    style={accountStyles.createInvoiceButton}
                                >
                                    {invoiceSaving ? 'Creating invoice...' : `Create invoice · ${money(selectedInvoiceTotal)}`}
                                </button>
                                {invoiceMessage && <p role="status" style={accountStyles.invoiceMessage}>{invoiceMessage}</p>}
                            </div>
                        )}
                        {invoiceError && <p role="alert" style={accountStyles.error}>{invoiceError}</p>}
                    </section>
                )}
        </main>
    );
}

const accountStyles = {
    filterPanel: { display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12, padding: 16, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, marginTop: 18 },
    field: { display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 220px' },
    label: { fontSize: 13, fontWeight: 600, color: '#374151' },
    input: { width: '100%', minHeight: 42, boxSizing: 'border-box', padding: '9px 11px', border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', color: '#111827', font: 'inherit' },
    refreshButton: { minHeight: 42, padding: '0 18px', border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' },
    error: { marginTop: 16, padding: 13, borderRadius: 9, color: '#991b1b', background: '#fee2e2', border: '1px solid #fecaca' },
    listSection: { marginTop: 22, padding: 16, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12 },
    sectionTitle: { margin: '0 0 14px', fontSize: 18, color: '#111827' },
    empty: { padding: 22, textAlign: 'center', color: '#6b7280' },
    accountGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 },
    accountCard: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, padding: 16, textAlign: 'left', border: '1px solid #e5e7eb', borderRadius: 11, background: '#fff', cursor: 'pointer', color: '#111827' },
    accountType: { color: '#2563eb', fontSize: 11, fontWeight: 700, textTransform: 'uppercase' },
    accountName: { fontSize: 16 },
    accountMeta: { color: '#6b7280', fontSize: 13 },
    accountBalance: { color: '#c2410c', fontSize: 13, fontWeight: 600 },
    openLink: { color: '#2563eb', fontSize: 13, fontWeight: 600, marginTop: 4 },
    detailStats: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10, marginBottom: 18 },
    contactInfo: { padding: 12, marginBottom: 18, borderRadius: 9, background: '#f9fafb', color: '#4b5563', lineHeight: 1.7, fontSize: 13 },
    rideList: { display: 'grid', gap: 10 },
    rideCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 13, border: '1px solid #e5e7eb', borderRadius: 10 },
    rideAmounts: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 },
    invoiceToolbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, padding: 13, marginBottom: 12, borderRadius: 9, background: '#eff6ff', color: '#1e3a8a' },
    selectionTotal: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 },
    invoiceAction: { marginTop: 16, paddingTop: 14, borderTop: '1px solid #e5e7eb' },
    createInvoiceButton: { minHeight: 44, padding: '0 18px', border: 0, borderRadius: 9, background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' },
    invoiceMessage: { marginTop: 10, color: '#166534', fontSize: 13 }
};



function InvoicesPage({ session, onBack, onSessionExpired }) {
    const [invoices, setInvoices] = useState([]);
    const [totals, setTotals] = useState(null);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [paymentDate, setPaymentDate] = useState(getLocalDate());
    const [paymentReference, setPaymentReference] = useState('');
    const [paymentNotes, setPaymentNotes] = useState('');
    const [paymentSaving, setPaymentSaving] = useState(false);
    const [paymentMessage, setPaymentMessage] = useState('');

    async function requestInvoices(invoiceId = '') {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'getInvoices',
                    token: session.token,
                    invoiceId
                })
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) {
                    onSessionExpired();
                }
                throw new Error(result.message || 'Unable to load invoices.');
            }
            if (invoiceId) {
                setSelectedInvoice(result.invoice);
            } else {
                setInvoices(result.invoices || []);
                setTotals(result.totals || null);
                setSelectedInvoice(null);
            }
        } catch (err) {
            setError(err.message === 'Failed to fetch'
                ? 'Unable to connect. Check your internet connection.'
                : err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        requestInvoices();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function submitInvoicePayment(event) {
        event.preventDefault();
        if (!selectedInvoice) return;
        setPaymentSaving(true);
        setPaymentMessage('');
        setError('');
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'recordInvoicePayment',
                    token: session.token,
                    invoiceId: selectedInvoice.invoiceId,
                    amount: Number(paymentAmount),
                    paymentMethod,
                    paymentDate,
                    reference: paymentReference,
                    notes: paymentNotes
                })
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
                throw new Error(result.message || 'Unable to record payment.');
            }
            setPaymentMessage(`Payment of ${money(result.amountPaid)} recorded. Remaining balance: ${money(result.balance)}.`);
            setShowPaymentForm(false);
            setPaymentAmount('');
            setPaymentReference('');
            setPaymentNotes('');
            await requestInvoices(selectedInvoice.invoiceId);
        } catch (err) {
            setError(err.message || 'Unable to record payment.');
        } finally {
            setPaymentSaving(false);
        }
    }

    function shareInvoice() {
        if (!selectedInvoice) return;
        const invoice = selectedInvoice;
        const text = [
            `Invoice: ${invoice.invoiceNumber}`,
            `From: Hussain Faisal`,
            `Phone: 7762796`,
            `Location: Thulusdhoo, Maldives`,
            `Bill to: ${invoice.accountName}`,
            `Invoice date: ${invoice.invoiceDate}`,
            `Total: ${money(invoice.total)}`,
            `Paid: ${money(invoice.paidAmount)}`,
            `Balance due: ${money(invoice.balance)}`,
            'Thank you.'
        ].join('\n');
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }

    return (
        <main className="dashboard-page">
            <style>{`
                @media print {
                    body { background: #fff !important; }
                    .dashboard-header, .invoice-screen-actions, .invoice-back-button { display: none !important; }
                    .dashboard-page { max-width: none !important; padding: 0 !important; margin: 0 !important; }
                    .invoice-paper { border: 0 !important; box-shadow: none !important; padding: 8mm !important; }
                }
            `}</style>
            <header className="dashboard-header">
                <div>
                    <h1>{selectedInvoice ? selectedInvoice.invoiceNumber : 'Invoices'}</h1>
                    <p>{selectedInvoice ? selectedInvoice.accountName : 'Issued invoices and payment balances'}</p>
                </div>
                <button
                    className="logout-button"
                    onClick={() => {
                        if (selectedInvoice) {
                            setSelectedInvoice(null);
                            requestInvoices();
                        } else {
                            onBack();
                        }
                    }}
                >
                    {selectedInvoice ? 'All invoices' : 'Back'}
                </button>
            </header>

            {error && <div role="alert" style={invoiceStyles.error}>{error}</div>}

            {!selectedInvoice ? (
                <>
                    <section className="dashboard-stats" style={{ marginTop: 18 }}>
                        <div className="stat-card"><span>Invoices</span><strong>{totals ? totals.count : '—'}</strong></div>
                        <div className="stat-card"><span>Total billed</span><strong>{money(totals ? totals.total : 0)}</strong></div>
                        <div className="stat-card"><span>Collected</span><strong style={{ color: '#15803d' }}>{money(totals ? totals.paidAmount : 0)}</strong></div>
                        <div className="stat-card"><span>Outstanding</span><strong style={{ color: '#c2410c' }}>{money(totals ? totals.balance : 0)}</strong></div>
                    </section>

                    <section style={invoiceStyles.panel}>
                        <div style={invoiceStyles.listHeading}>
                            <h2 style={invoiceStyles.title}>Invoice list</h2>
                            <button type="button" style={invoiceStyles.refresh} onClick={() => requestInvoices()} disabled={loading}>
                                {loading ? 'Loading...' : 'Refresh'}
                            </button>
                        </div>
                        {loading && invoices.length === 0 ? (
                            <p style={invoiceStyles.empty}>Loading invoices...</p>
                        ) : invoices.length === 0 ? (
                            <p style={invoiceStyles.empty}>No invoices have been created yet.</p>
                        ) : (
                                    <div style={invoiceStyles.list}>
                                        {invoices.map(invoice => (
                                            <button
                                                key={invoice.invoiceId}
                                                type="button"
                                                onClick={() => requestInvoices(invoice.invoiceId)}
                                                style={invoiceStyles.card}
                                            >
                                                <span style={{ minWidth: 0, flex: 1 }}>
                                                    <strong style={{ display: 'block', color: '#111827' }}>{invoice.invoiceNumber}</strong>
                                                    <small style={invoiceStyles.sub}>{invoice.accountName} · {invoice.invoiceDate}</small>
                                                </span>
                                                <span style={invoiceStyles.amounts}>
                                                    <strong>{money(invoice.total)}</strong>
                                                    <small>Due {money(invoice.balance)}</small>
                                                    <span style={statusStyle(invoice.status)}>{invoice.status}</span>
                                                </span>
                                                <span style={{ color: '#2563eb', fontWeight: 700 }}>›</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                    </section>
                </>
            ) : (
                    <>
                        {Number(selectedInvoice.balance) > 0 && (
                            <section className="invoice-screen-actions" style={invoiceStyles.paymentPanel}>
                                <div style={invoiceStyles.paymentPanelHeading}>
                                    <div>
                                        <h2 style={invoiceStyles.title}>Record a payment</h2>
                                        <p style={invoiceStyles.sub}>Outstanding balance: <strong>{money(selectedInvoice.balance)}</strong></p>
                                    </div>
                                    <button type="button" style={invoiceStyles.primary} onClick={() => {
                                        setPaymentAmount(String(Number(selectedInvoice.balance).toFixed(2)));
                                        setShowPaymentForm(value => !value);
                                        setPaymentMessage('');
                                    }}>{showPaymentForm ? 'Close' : 'Add payment'}</button>
                                </div>
                                {paymentMessage && <p role="status" style={invoiceStyles.paymentSuccess}>{paymentMessage}</p>}
                                {showPaymentForm && (
                                    <form onSubmit={submitInvoicePayment} style={invoiceStyles.paymentForm}>
                                        <label style={invoiceStyles.formField}>Amount (MVR)
                                        <input type="number" min="0.01" max={selectedInvoice.balance} step="0.01" required value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} style={invoiceStyles.formInput} />
                                        </label>
                                        <label style={invoiceStyles.formField}>Payment method
                                        <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={invoiceStyles.formInput}>
                                                <option value="Cash">Cash</option>
                                                <option value="Bank Transfer">Bank Transfer</option>
                                            </select>
                                        </label>
                                        <label style={invoiceStyles.formField}>Payment date
                                        <input type="date" required value={paymentDate} onChange={e => setPaymentDate(e.target.value)} style={invoiceStyles.formInput} />
                                        </label>
                                        {paymentMethod === 'Bank Transfer' && (
                                            <label style={invoiceStyles.formField}>Transfer reference
                                            <input type="text" required value={paymentReference} onChange={e => setPaymentReference(e.target.value)} placeholder="Enter bank reference" style={invoiceStyles.formInput} />
                                            </label>
                                        )}
                                        <label style={{ ...invoiceStyles.formField, gridColumn: '1 / -1' }}>Notes (optional)
                                        <input type="text" value={paymentNotes} onChange={e => setPaymentNotes(e.target.value)} placeholder="Additional payment notes" style={invoiceStyles.formInput} />
                                        </label>
                                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                            <button type="submit" disabled={paymentSaving} style={invoiceStyles.primary}>{paymentSaving ? 'Saving payment...' : 'Save payment'}</button>
                                            <button type="button" style={invoiceStyles.secondary} onClick={() => setShowPaymentForm(false)}>Cancel</button>
                                        </div>
                                    </form>
                                )}
                            </section>
                        )}
                        <div className="invoice-screen-actions" style={invoiceStyles.actions}>
                            <button type="button" style={invoiceStyles.primary} onClick={() => window.print()}>Print / Save PDF</button>
                            <button type="button" style={invoiceStyles.secondary} onClick={shareInvoice}>Share via WhatsApp</button>
                        </div>

                        <section className="invoice-paper" style={invoiceStyles.paper}>
                            <div style={invoiceStyles.invoiceTop}>
                                <div style={invoiceStyles.businessBlock}>
                                    <strong>Hussain Faisal</strong>
                                    <span>7762796</span>
                                    <span>Thulusdhoo, Maldives</span>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <strong style={invoiceStyles.invoiceNumber}>{selectedInvoice.invoiceNumber}</strong>
                                    <h2 style={invoiceStyles.invoiceHeading}>INVOICE</h2>
                                    <div style={invoiceStyles.sub}>Date: {selectedInvoice.invoiceDate}</div>
                                    <div style={invoiceStyles.sub}>Status: {selectedInvoice.status}</div>
                                </div>
                            </div>

                            <div style={invoiceStyles.billTo}>
                                <span style={invoiceStyles.eyebrow}>BILL TO</span>
                                <strong>{selectedInvoice.accountName}</strong>
                                <span>Invoice period: {selectedInvoice.periodStart || selectedInvoice.invoiceDate}
                                    {selectedInvoice.periodEnd && selectedInvoice.periodEnd !== selectedInvoice.periodStart
                                        ? ` to ${selectedInvoice.periodEnd}` : ''}
                                </span>
                            </div>

                            <div style={{ overflowX: 'auto' }}>
                                <table style={invoiceStyles.table}>
                                    <thead>
                                        <tr>
                                            <th style={invoiceStyles.th}>Description</th>
                                            <th style={invoiceStyles.th}>Service date</th>
                                            <th style={invoiceStyles.th}>Qty</th>
                                            <th style={invoiceStyles.th}>Rate</th>
                                            <th style={{ ...invoiceStyles.th, textAlign: 'right' }}>Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedInvoice.items.map(item => (
                                            <tr key={item.invoiceItemId || item.transactionId}>
                                                <td style={invoiceStyles.td}>{item.description}</td>
                                                <td style={invoiceStyles.td}>{item.serviceDate}</td>
                                                <td style={invoiceStyles.td}>{item.quantity}</td>
                                                <td style={invoiceStyles.td}>{money(item.rate)}</td>
                                                <td style={{ ...invoiceStyles.td, textAlign: 'right' }}>{money(item.lineTotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div style={invoiceStyles.summary}>
                                <div style={invoiceStyles.summaryRow}><span>Subtotal</span><strong>{money(selectedInvoice.subtotal)}</strong></div>
                                {selectedInvoice.adjustments !== 0 && (
                                    <div style={invoiceStyles.summaryRow}><span>Adjustments</span><strong>{money(selectedInvoice.adjustments)}</strong></div>
                                )}
                                <div style={{ ...invoiceStyles.summaryRow, ...invoiceStyles.grandTotal }}><span>Total</span><strong>{money(selectedInvoice.total)}</strong></div>
                                <div style={invoiceStyles.summaryRow}><span>Paid</span><strong>{money(selectedInvoice.paidAmount)}</strong></div>
                                <div style={{ ...invoiceStyles.summaryRow, ...invoiceStyles.balance }}><span>Balance due</span><strong>{money(selectedInvoice.balance)}</strong></div>
                            </div>

                            {selectedInvoice.notes && (
                                <div style={invoiceStyles.notes}><strong>Notes:</strong> {selectedInvoice.notes}</div>
                            )}

                            <div style={invoiceStyles.paymentDetails}>
                                <strong style={invoiceStyles.paymentTitle}>For other payment options</strong>
                                <div style={invoiceStyles.paymentOptions}>Please use below Account details</div>
                                <div style={invoiceStyles.bankDetails}>
                                    <strong>BML – Bank of Maldives</strong>
                                    <strong>HUSN FAISAL</strong>
                                    <strong>7701140022101&nbsp;&nbsp; MVR</strong>
                                </div>
                                <div style={{ ...invoiceStyles.bankDetails, marginTop: 12 }}>
                                    <strong>MIB – Maldives Islamic Bank</strong>
                                    <strong>HUSN FAISAL</strong>
                                    <strong>90103100745091000&nbsp;&nbsp; MVR</strong>
                                </div>
                            </div>

                            <div style={invoiceStyles.thankYou}>Thank you for your business.</div>
                        </section>
                    </>
                )}
        </main>
    );
}

const invoiceStyles = {
    panel: { marginTop: 22, padding: 16, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12 },
    listHeading: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 },
    title: { margin: 0, fontSize: 18, color: '#111827' },
    refresh: { minHeight: 38, padding: '0 14px', border: 0, borderRadius: 8, background: '#eff6ff', color: '#1d4ed8', fontWeight: 600, cursor: 'pointer' },
    list: { display: 'grid', gap: 10 },
    card: { width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: 14, textAlign: 'left', border: '1px solid #e5e7eb', borderRadius: 10, background: '#fff', cursor: 'pointer' },
    sub: { display: 'block', marginTop: 5, color: '#6b7280', fontSize: 12 },
    amounts: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0, color: '#111827' },
    empty: { padding: 24, textAlign: 'center', color: '#6b7280' },
    error: { marginTop: 16, padding: 13, borderRadius: 9, color: '#991b1b', background: '#fee2e2', border: '1px solid #fecaca' },
    actions: { display: 'flex', flexWrap: 'wrap', gap: 10, margin: '18px 0' },
    paymentPanel: { margin: '18px 0', padding: 16, background: '#fff', border: '1px solid #dbeafe', borderRadius: 12 },
    paymentPanelHeading: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
    paymentForm: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginTop: 16, paddingTop: 14, borderTop: '1px solid #e5e7eb' },
    formField: { display: 'flex', flexDirection: 'column', gap: 6, color: '#374151', fontSize: 12, fontWeight: 700 },
    formInput: { width: '100%', minHeight: 42, boxSizing: 'border-box', padding: '9px 11px', border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', color: '#111827', font: 'inherit', fontWeight: 400 },
    paymentSuccess: { margin: '12px 0 0', padding: 10, borderRadius: 8, background: '#dcfce7', color: '#166534', fontSize: 13 },
    primary: { minHeight: 42, padding: '0 16px', border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' },
    secondary: { minHeight: 42, padding: '0 16px', border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', color: '#374151', fontWeight: 700, cursor: 'pointer' },
    paper: { maxWidth: 850, margin: '0 auto', padding: 34, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, color: '#111827' },
    invoiceTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, paddingBottom: 22, borderBottom: '2px solid #2563eb' },
    invoiceNumber: { display: 'block', color: '#111827', fontSize: 17, marginBottom: 3 },
    brand: { color: '#2563eb', fontWeight: 800, letterSpacing: 1.5, fontSize: 13 },
    invoiceHeading: { margin: '8px 0 8px', fontSize: 30, letterSpacing: 1 },
    businessBlock: { display: 'flex', flexDirection: 'column', gap: 4, marginTop: 0, color: '#4b5563', fontSize: 13 },
    billTo: { display: 'flex', flexDirection: 'column', gap: 5, margin: '26px 0 20px', padding: 14, background: '#f9fafb', borderRadius: 8 },
    eyebrow: { color: '#6b7280', fontSize: 10, fontWeight: 800, letterSpacing: 1 },
    table: { width: '100%', borderCollapse: 'collapse', fontSize: 12 },
    th: { padding: '11px 8px', background: '#f3f4f6', borderBottom: '1px solid #d1d5db', textAlign: 'left', whiteSpace: 'nowrap' },
    td: { padding: '12px 8px', borderBottom: '1px solid #e5e7eb', verticalAlign: 'top' },
    summary: { width: 'min(100%, 330px)', margin: '22px 0 0 auto', display: 'grid', gap: 9, fontSize: 13 },
    summaryRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, width: '100%', textAlign: 'right' },
    grandTotal: { paddingTop: 10, borderTop: '1px solid #d1d5db', fontSize: 16 },
    balance: { padding: 12, borderRadius: 8, background: '#eff6ff', color: '#1e40af', fontSize: 15 },
    notes: { marginTop: 24, color: '#4b5563', fontSize: 12 },
    paymentDetails: { width: 'min(100%, 390px)', marginTop: 20, padding: '0 0 8px 0', color: '#374151', fontSize: 12, lineHeight: 1.65 },
    paymentTitle: { display: 'block', marginBottom: 8, color: '#1f2937', fontSize: 13, fontWeight: 700, letterSpacing: 0.2 },
    paymentOptions: { marginBottom: 10, color: '#4b5563' },
    bankDetails: { display: 'flex', flexDirection: 'column', gap: 6, color: '#111827', fontSize: 13 },
    thankYou: { marginTop: 54, paddingTop: 14, borderTop: '1px solid #d1d5db', textAlign: 'center', color: '#6b7280', fontSize: 12 }
};




function QuotationsPage({ session, onBack, onSessionExpired }) {
    const today = getLocalDate();
    const blankItem = () => ({ description: '', serviceDate: today, quantity: '1', rate: '0', notes: '' });
    const [data, setData] = useState({ quotations: [], accounts: [] });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [selected, setSelected] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ accountName: '', contactName: '', createdDate: today, validUntil: '', serviceStart: today, serviceEnd: today, adjustments: '0', notes: '', items: [blankItem()] });

    async function api(action, extra = {}) {
        const response = await fetch(API_URL, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, token: session.token, ...extra })
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
            if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
            throw new Error(result.message || 'Request failed.');
        }
        return result;
    }

    async function load() {
        setLoading(true); setError('');
        try {
            const result = await api('getQuotations');
            setData({ quotations: result.quotations || [], accounts: result.accounts || [] });
            if (selected) {
                const updated = (result.quotations || []).find(q => q.quotationId === selected.quotationId);
                if (updated) setSelected(updated);
            }
        } catch (e) { setError(e.message); }
        finally { setLoading(false); }
    }
    useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

    const subtotal = form.items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.rate) || 0), 0);
    const total = subtotal + (Number(form.adjustments) || 0);
    function updateForm(key, value) { setForm(prev => ({ ...prev, [key]: value })); }
    function updateItem(index, key, value) {
        setForm(prev => ({ ...prev, items: prev.items.map((item, i) => i === index ? { ...item, [key]: value } : item) }));
    }
    function startNew() {
        setError(''); setMessage(''); setSelected(null); setForm({ accountName: '', contactName: '', createdDate: today, validUntil: '', serviceStart: today, serviceEnd: today, adjustments: '0', notes: '', items: [blankItem()] }); setShowForm(true);
    }
    async function saveQuotation(event) {
        event.preventDefault(); setSaving(true); setError(''); setMessage('');
        try {
            const result = await api('saveQuotation', { quotation: form });
            setMessage(`Quotation ${result.quotationNumber} saved as Draft.`);
            setShowForm(false); await load();
        } catch (e) { setError(e.message); }
        finally { setSaving(false); }
    }
    async function changeStatus(q, status) {
        if (!window.confirm(`Change ${q.quotationNumber} status to ${status}?`)) return;
        setError(''); setMessage('');
        try { await api('updateQuotationStatus', { quotationId: q.quotationId, status }); setMessage(`Quotation status updated to ${status}.`); await load(); }
        catch (e) { setError(e.message); }
    }
    async function convert(q) {
        if (!window.confirm('Convert this accepted quotation into a planned service assignment? This will not create completed rides.')) return;
        setError(''); setMessage('');
        try { const result = await api('convertQuotationToSession', { quotationId: q.quotationId }); setMessage(result.alreadyConverted ? 'This quotation was already converted.' : 'Quotation converted to a planned service assignment.'); await load(); }
        catch (e) { setError(e.message); }
    }
    const panel = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 16, marginBottom: 14 };
    const field = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 };
    const label = { fontSize: 13, fontWeight: 600, color: '#374151' };
    const input = { width: '100%', boxSizing: 'border-box', padding: '10px 11px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, background: '#fff' };
    const primary = { border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', padding: '11px 15px', fontWeight: 600, cursor: 'pointer' };
    const secondary = { border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', color: '#374151', padding: '10px 13px', fontWeight: 600, cursor: 'pointer' };
    const statusColor = status => status === 'Accepted' ? '#15803d' : status === 'Rejected' || status === 'Expired' ? '#b91c1c' : status === 'Sent' ? '#b45309' : '#475569';

    return <main className="dashboard-page">
        <header className="dashboard-header"><div><h1>Quotations</h1><p>Prepare and manage organisation quotations</p></div><button className="logout-button" onClick={onBack}>Back</button></header>
        {error && <div style={{ ...panel, color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
        {message && <div style={{ ...panel, color: '#166534', background: '#f0fdf4' }}>{message}</div>}
        {showForm ? <form onSubmit={saveQuotation} style={panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 16 }}><h2 style={{ margin: 0, fontSize: 19 }}>New quotation</h2><button type="button" style={secondary} onClick={() => setShowForm(false)}>Cancel</button></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12 }}>
                <div style={field}><label style={label}>Organisation name *</label><input list="quotation-orgs" required value={form.accountName} onChange={e => updateForm('accountName', e.target.value)} style={input} placeholder="Enter or select organisation" /><datalist id="quotation-orgs">{data.accounts.map(a => <option key={a.accountId} value={a.accountName} />)}</datalist></div>
                <div style={field}><label style={label}>Officer / visitor name</label><input value={form.contactName} onChange={e => updateForm('contactName', e.target.value)} style={input} placeholder="Optional" /></div>
                <div style={field}><label style={label}>Quotation date *</label><input type="date" required value={form.createdDate} onChange={e => updateForm('createdDate', e.target.value)} style={input} /></div>
                <div style={field}><label style={label}>Valid until</label><input type="date" value={form.validUntil} onChange={e => updateForm('validUntil', e.target.value)} style={input} /></div>
                <div style={field}><label style={label}>Service period from *</label><input type="date" required value={form.serviceStart} onChange={e => updateForm('serviceStart', e.target.value)} style={input} /></div>
                <div style={field}><label style={label}>Service period to *</label><input type="date" required value={form.serviceEnd} onChange={e => updateForm('serviceEnd', e.target.value)} style={input} /></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '22px 0 10px', gap: 10 }}><h3 style={{ margin: 0, fontSize: 16 }}>Service items</h3><button type="button" style={secondary} onClick={() => setForm(prev => ({ ...prev, items: [...prev.items, blankItem()] }))}>+ Add item</button></div>
            {form.items.map((item, index) => <div key={index} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 12, marginBottom: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10 }}>
                    <div style={{ ...field, gridColumn: 'span 2' }}><label style={label}>Service / description *</label><input required value={item.description} onChange={e => updateItem(index, 'description', e.target.value)} style={input} placeholder="e.g. Airport transfer, hourly transport" /></div>
                    <div style={field}><label style={label}>Date *</label><input type="date" required value={item.serviceDate} onChange={e => updateItem(index, 'serviceDate', e.target.value)} style={input} /></div>
                    <div style={field}><label style={label}>Quantity *</label><input type="number" min="0.01" step="0.01" required value={item.quantity} onChange={e => updateItem(index, 'quantity', e.target.value)} style={input} /></div>
                    <div style={field}><label style={label}>Rate (MVR) *</label><input type="number" min="0" step="0.01" required value={item.rate} onChange={e => updateItem(index, 'rate', e.target.value)} style={input} /></div>
                    <div style={field}><label style={label}>Line total</label><div style={{ ...input, background: '#f9fafb' }}>MVR {((Number(item.quantity) || 0) * (Number(item.rate) || 0)).toFixed(2)}</div></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}><input value={item.notes} onChange={e => updateItem(index, 'notes', e.target.value)} style={{ ...input, maxWidth: 420 }} placeholder="Item notes (optional)" />{form.items.length > 1 && <button type="button" onClick={() => setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }))} style={{ ...secondary, color: '#b91c1c' }}>Remove</button>}</div>
            </div>)}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, marginTop: 14 }}>
                <div style={field}><label style={label}>Adjustments (+/- MVR)</label><input type="number" step="0.01" value={form.adjustments} onChange={e => updateForm('adjustments', e.target.value)} style={input} /></div>
                <div style={field}><label style={label}>Notes</label><input value={form.notes} onChange={e => updateForm('notes', e.target.value)} style={input} placeholder="Optional quotation notes" /></div>
            </div>
            <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: '#eff6ff', textAlign: 'right' }}><div>Subtotal: <b>MVR {subtotal.toFixed(2)}</b></div><div>Adjustments: <b>MVR {(Number(form.adjustments) || 0).toFixed(2)}</b></div><div style={{ fontSize: 20, marginTop: 5, color: '#1d4ed8' }}>Total: <b>MVR {total.toFixed(2)}</b></div></div>
            <button type="submit" disabled={saving} style={{ ...primary, width: '100%', marginTop: 14 }}>{saving ? 'Saving…' : 'Save quotation as Draft'}</button>
        </form> : selected ? <section style={panel}>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}><button style={secondary} onClick={() => setSelected(null)}>← Back to quotations</button><button style={primary} onClick={() => window.print()}>Print / Save PDF</button></div>
            <div id="quotation-print" style={{ maxWidth: 760, margin: '24px auto', color: '#111827' }}>
                <div style={{ textAlign: 'center', borderBottom: '2px solid #1d4ed8', paddingBottom: 15 }}><h1 style={{ margin: 0 }}>HUSSAIN FAISAL</h1><p style={{ margin: '5px 0' }}>Transport Services · Thulusdhoo, Maldives · 7762796</p><h2 style={{ margin: '18px 0 0' }}>QUOTATION</h2></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 15, margin: '20px 0' }}><div><b>To:</b><br />{selected.accountName}<br />{selected.contactName || ((selected.notes || '').match(/Contact:\s*([^\n]+)/i) || [])[1] || ''}</div><div style={{ textAlign: 'right' }}><b>{selected.quotationNumber}</b><br />Date: {selected.createdDate}<br />Valid until: {selected.validUntil || 'Not specified'}<br />Status: {selected.status}</div></div>
                <p><b>Service period:</b> {selected.serviceStart} to {selected.serviceEnd}</p>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr>{['Date', 'Description', 'Qty', 'Rate (MVR)', 'Amount (MVR)'].map(x => <th key={x} style={{ borderBottom: '1px solid #9ca3af', padding: 9, textAlign: 'left' }}>{x}</th>)}</tr></thead><tbody>{(selected.items || []).map((it, i) => <tr key={i}>{[it.serviceDate, it.description, it.quantity, Number(it.rate).toFixed(2), Number(it.lineTotal).toFixed(2)].map((v, j) => <td key={j} style={{ borderBottom: '1px solid #e5e7eb', padding: 9 }}>{v}</td>)}</tr>)}</tbody></table>
                <div style={{ marginLeft: 'auto', width: 240, textAlign: 'right', marginTop: 15 }}>Subtotal: MVR {Number(selected.subtotal).toFixed(2)}<br />Adjustments: MVR {Number(selected.adjustments).toFixed(2)}<h2>Total: MVR {Number(selected.total).toFixed(2)}</h2></div>
                {selected.notes && <p style={{ whiteSpace: 'pre-wrap' }}><b>Notes:</b> {selected.notes.replace(/Contact:\s*[^\n]+\n?/i, '')}</p>}
                <p style={{ marginTop: 50, textAlign: 'center', fontSize: 12 }}>Thank you for considering our services.</p>
            </div>
            <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
                {selected.status === 'Draft' && <button style={secondary} onClick={() => changeStatus(selected, 'Sent')}>Mark as Sent</button>}
                {(selected.status === 'Draft' || selected.status === 'Sent') && <button style={secondary} onClick={() => changeStatus(selected, 'Accepted')}>Mark Accepted</button>}
                {(selected.status === 'Draft' || selected.status === 'Sent') && <button style={secondary} onClick={() => changeStatus(selected, 'Rejected')}>Mark Rejected</button>}
                {(selected.status === 'Draft' || selected.status === 'Sent') && <button style={secondary} onClick={() => changeStatus(selected, 'Expired')}>Mark Expired</button>}
                {selected.status === 'Accepted' && <button style={primary} onClick={() => convert(selected)}>Convert to planned assignment</button>}
            </div>
        </section> : <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}><p style={{ margin: 0, color: '#6b7280' }}>Create a quotation for a government department or organisation.</p><button style={primary} onClick={startNew}>+ New quotation</button></div>
                    {loading ? <div style={panel}>Loading quotations…</div> : data.quotations.length === 0 ? <div style={panel}>No quotations created yet.</div> : data.quotations.map(q => <div key={q.quotationId} style={{ ...panel, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}><div><b>{q.quotationNumber}</b><div style={{ marginTop: 4 }}>{q.accountName}</div><small style={{ color: '#6b7280' }}>{q.serviceStart} to {q.serviceEnd} · {q.items.length} item(s)</small><div style={{ marginTop: 6, color: statusColor(q.status), fontWeight: 700, fontSize: 12 }}>{q.status}</div></div><div style={{ textAlign: 'right' }}><b>{money(q.total)}</b><div><button style={{ ...secondary, marginTop: 8 }} onClick={() => setSelected(q)}>View quotation</button></div></div></div>)}
                </>}
        <style>{`@media print { body * { visibility: hidden !important; } #quotation-print, #quotation-print * { visibility: visible !important; } #quotation-print { position: absolute; left: 0; top: 0; width: 100%; max-width: none !important; margin: 0 !important; } .no-print { display: none !important; } }`}</style>
    </main>;
}


function AccountStatementPage({ session, account, onBack, onSessionExpired }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    async function load() {
        setLoading(true); setError('');
        try {
            const response = await fetch(API_URL, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getAccountStatement', token: session.token, accountId: account.accountId })
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
                throw new Error(result.message || 'Unable to load account statement.');
            }
            setData(result);
        } catch (e) { setError(e.message === 'Failed to fetch' ? 'Unable to connect. Check your internet connection.' : e.message); }
        finally { setLoading(false); }
    }
    useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [account.accountId]);
    return <main className="dashboard-page">
        <header className="dashboard-header no-print">
            <div><h1>Account Statement</h1><p>{account.accountName}</p></div>
            <button className="logout-button" onClick={onBack}>Back</button>
        </header>
        {error && <div role="alert" style={styles.error}>{error}</div>}
        {loading ? <div style={styles.message}>Loading account statement...</div> : data && <>
            <section id="account-statement-print" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div><h2 style={{ margin: 0 }}>Hussain Faisal</h2><div style={{ color: '#6b7280', marginTop: 4 }}>Thulusdhoo, Maldives · 7762796</div></div>
                    <div style={{ textAlign: 'right' }}><h2 style={{ margin: 0 }}>Account Statement</h2><div style={{ color: '#6b7280', marginTop: 4 }}>Generated: {getLocalDate()}</div></div>
                </div>
                <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '18px 0' }} />
                <h3 style={{ margin: '0 0 5px' }}>{data.account.accountName}</h3>
                <div style={{ color: '#6b7280', fontSize: 13 }}>{data.account.accountType}{data.account.phone ? ` · ${data.account.phone}` : ''}{data.account.address ? ` · ${data.account.address}` : ''}</div>
                <section id="statement-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10, marginTop: 18 }}>
                    <div className="statement-total"><span>Invoices</span><strong>{data.totals.invoiceCount}</strong></div>
                    <div className="statement-total"><span>Total invoiced</span><strong>{money(data.totals.invoiced)}</strong></div>
                    <div className="statement-total"><span>Payments received</span><strong style={{ color: '#15803d' }}>{money(data.totals.paid)}</strong></div>
                    <div className="statement-total"><span>Outstanding</span><strong style={{ color: '#c2410c' }}>{money(data.totals.outstanding)}</strong></div>
                </section>
                <h3 style={{ marginTop: 24 }}>Invoices</h3>
                {data.invoices.length ? data.invoices.map(inv => <div key={inv.invoiceId} style={{ border: '1px solid #e5e7eb', borderRadius: 9, padding: 12, marginBottom: 10, breakInside: 'avoid' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><strong>{inv.invoiceNumber}</strong><strong>{money(inv.total)}</strong></div>
                    <div style={{ color: '#6b7280', fontSize: 12, marginTop: 4 }}>Invoice date: {inv.invoiceDate} · Paid: {money(inv.paidAmount)} · Balance: {money(inv.balance)} · {inv.status}</div>
                    {inv.items.map((item, idx) => <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, paddingTop: 7 }}><span>{item.serviceDate} · {item.description} × {item.quantity}</span><span>{money(item.lineTotal)}</span></div>)}
                </div>) : <p style={{ color: '#6b7280' }}>No invoices have been issued to this account.</p>}
                <h3 style={{ marginTop: 24 }}>Payment history</h3>
                {data.payments.length ? <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr><th style={{ textAlign: 'left', padding: 9, background: '#f9fafb' }}>Date</th><th style={{ textAlign: 'left', padding: 9, background: '#f9fafb' }}>Invoice</th><th style={{ textAlign: 'left', padding: 9, background: '#f9fafb' }}>Method / Reference</th><th style={{ textAlign: 'right', padding: 9, background: '#f9fafb' }}>Amount</th></tr></thead><tbody>{data.payments.map((pay, idx) => <tr key={`${pay.paymentId}-${idx}`}><td style={{ padding: 9, borderTop: '1px solid #eee' }}>{pay.paymentDate}</td><td style={{ padding: 9, borderTop: '1px solid #eee' }}>{data.invoices.find(i => i.invoiceId === pay.invoiceId) ?.invoiceNumber || pay.invoiceId}</td><td style={{ padding: 9, borderTop: '1px solid #eee' }}>{pay.method}{pay.reference ? ` · ${pay.reference}` : ''}</td><td style={{ padding: 9, borderTop: '1px solid #eee', textAlign: 'right' }}>{money(pay.amount)}</td></tr>)}</tbody></table></div> : <p style={{ color: '#6b7280' }}>No payments recorded yet.</p>}
            </section>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14, gap: 10 }}><button style={styles.refreshButton} onClick={load} disabled={loading}>Refresh</button><button style={styles.refreshButton} onClick={() => window.print()}>Print / Save PDF</button></div>
        </>}
        <style>{`
            .statement-total { min-width: 0; box-sizing: border-box; padding: 10px; border: 1px solid #e5e7eb; border-radius: 8px; background: #fff; }
            .statement-total span { display: block; color: #6b7280; font-size: 11px; line-height: 1.25; }
            .statement-total strong { display: block; margin-top: 6px; color: #111827; font-size: 15px; line-height: 1.25; overflow-wrap: anywhere; }
            @media (max-width: 600px) { #statement-summary { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
            @media print {
                @page { size: A4 portrait; margin: 12mm; }
                body * { visibility: hidden !important; }
                #account-statement-print, #account-statement-print * { visibility: visible !important; }
                #account-statement-print { position: absolute; left: 0; top: 0; width: 100%; max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; box-sizing: border-box; }
                #statement-summary { display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important; gap: 6px !important; }
                .statement-total { padding: 7px !important; break-inside: avoid; }
                .statement-total span { font-size: 9px !important; }
                .statement-total strong { font-size: 11px !important; overflow-wrap: normal !important; }
                #account-statement-print h3 { break-after: avoid; }
                #account-statement-print table { width: 100% !important; table-layout: fixed; }
                #account-statement-print th, #account-statement-print td { padding: 6px 4px !important; overflow-wrap: anywhere; }
                #account-statement-print section, #account-statement-print article { break-inside: avoid; }
                .no-print { display: none !important; }
            }
        `}</style>
    </main>;
}


function ServiceAssignmentsPage({ session, onBack, onSessionExpired, onRecordRide }) {
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState('');
    const [notice, setNotice] = useState('');
    async function load() {
        setLoading(true); setError('');
        try {
            const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'getServiceSessions', token: session.token }) });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
                throw new Error(result.message || 'Unable to load assignments.');
            }
            setAssignments(Array.isArray(result.assignments) ? result.assignments : []);
        } catch (e) { setError(e.message === 'Failed to fetch' ? 'Unable to connect. Check your internet connection.' : e.message); }
        finally { setLoading(false); }
    }
    useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
    async function createInvoice(item) {
        const unbilled = (item.rides || []).filter(ride => !ride.invoiceId);
        if (!unbilled.length) { setError('There are no uninvoiced actual rides in this assignment.'); return; }
        if (!window.confirm(`Create an invoice for ${unbilled.length} actual ride(s) totalling MVR ${unbilled.reduce((sum, ride) => sum + Number(ride.amount || 0), 0).toFixed(2)}?`)) return;
        setBusyId(item.sessionId); setError(''); setNotice('');
        try {
            const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'createServiceSessionInvoice', token: session.token, sessionId: item.sessionId }) });
            const result = await response.json();
            if (!response.ok || !result.success) {
                if (result.message && result.message.toLowerCase().includes('session')) onSessionExpired();
                throw new Error(result.message || 'Unable to create invoice.');
            }
            setNotice(`Invoice ${result.invoiceNumber} created for ${result.rideCount} actual ride(s). Total: ${money(result.total)}. You can find it under Invoices.`);
            await load();
        } catch (e) { setError(e.message); }
        finally { setBusyId(''); }
    }
    async function changeStatus(item, status) {
        setBusyId(item.sessionId); setError('');
        try {
            const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'updateServiceSessionStatus', token: session.token, sessionId: item.sessionId, status }) });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.message || 'Unable to update assignment.');
            await load();
        } catch (e) { setError(e.message); }
        finally { setBusyId(''); }
    }
    const safeAssignments = Array.isArray(assignments) ? assignments : [];
    const active = safeAssignments.filter(x => !['Completed', 'Cancelled'].includes(x.status));
    const closed = safeAssignments.filter(x => ['Completed', 'Cancelled'].includes(x.status));
    const card = item => <article key={item.sessionId} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: 16, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div><strong style={{ fontSize: 16 }}>{item.accountName}</strong><div style={{ color: '#6b7280', fontSize: 13, marginTop: 4 }}>{item.sessionName}</div><div style={{ color: '#6b7280', fontSize: 12, marginTop: 5 }}>{item.startDate} to {item.endDate}{item.quotationNumber ? ` · ${item.quotationNumber}` : ''}</div></div>
            <span style={{ fontSize: 12, fontWeight: 700, padding: '5px 9px', borderRadius: 20, background: item.status === 'Completed' ? '#dcfce7' : item.status === 'Cancelled' ? '#fee2e2' : item.status === 'In Progress' ? '#dbeafe' : '#ffedd5', color: item.status === 'Completed' ? '#166534' : item.status === 'Cancelled' ? '#991b1b' : item.status === 'In Progress' ? '#1d4ed8' : '#9a3412' }}>{item.status}</span>
        </div>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 14, fontSize: 13 }}><span><b>{item.completedRides}</b> actual ride(s)</span><span><b>{item.plannedQuantity}</b> quoted quantity</span><span><b>{money(item.totalRideValue)}</b> recorded value</span></div>
        {item.plannedItems ?.length > 0 && <div style={{ marginTop: 12, borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>{item.plannedItems.map((p, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, padding: '4px 0', color: '#475569' }}><span>{p.serviceDate} · {p.description} × {p.quantity}</span><span>{money(p.lineTotal)}</span></div>)}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {!['Completed', 'Cancelled'].includes(item.status) && <button type="button" onClick={() => onRecordRide(item)}>+ Record actual ride</button>}
            {(item.rides || []).some(ride => !ride.invoiceId) && <button type="button" onClick={() => createInvoice(item)} disabled={busyId === item.sessionId}>Create invoice from actual rides</button>}
            {item.status === 'Planned' && <button type="button" onClick={() => changeStatus(item, 'In Progress')} disabled={busyId === item.sessionId}>Start assignment</button>}
            {item.status !== 'Completed' && item.status !== 'Cancelled' && <button type="button" onClick={() => changeStatus(item, 'Completed')} disabled={busyId === item.sessionId}>Mark completed</button>}
            {item.status !== 'Completed' && item.status !== 'Cancelled' && <button type="button" onClick={() => changeStatus(item, 'Cancelled')} disabled={busyId === item.sessionId}>Cancel assignment</button>}
        </div>
    </article>;
    return <main className="dashboard-page"><header className="dashboard-header"><div><h1>Service Assignments</h1><p>Planned work from accepted quotations and actual rides</p></div><button className="logout-button" onClick={onBack}>Back</button></header>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}><button onClick={load} disabled={loading}>Refresh</button></div>
        {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
        {notice && <p role="status" style={{ color: '#166534', background: '#dcfce7', padding: 12, borderRadius: 8 }}>{notice}</p>}
        {loading ? <p className="coming-soon">Loading assignments…</p> : safeAssignments.length === 0 ? <section className="dashboard-section"><p>No planned assignments yet. Accept a quotation and convert it to an assignment first.</p></section> : <>
            <h3>Active assignments ({active.length})</h3>{active.length ? active.map(card) : <p className="coming-soon">No active assignments.</p>}
            {closed.length > 0 && <><h3 style={{ marginTop: 24 }}>Completed / Cancelled ({closed.length})</h3>{closed.map(card)}</>}
        </>}
    </main>;
}

function BottomNavigation({ currentPage, onNavigate, theme, setTheme }) {
    const items = [
        { id: 'dashboard', label: 'Home', symbol: '⌂' },
        { id: 'add-ride', label: 'Add Ride', symbol: '+' },
        { id: 'daily-accounts', label: 'Daily', symbol: '▦' },
        { id: 'accounts', label: 'Accounts', symbol: '♙' },
        { id: 'more', label: 'More', symbol: '•••' }
    ];

    return (
        <>
        <button
            type="button"
            className="theme-quick-toggle"
            aria-label={`Switch appearance; current setting is ${theme}`}
            title="Switch appearance"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
            {theme === 'dark' ? '☀' : '☾'}
        </button>
        <nav className="bottom-navigation" aria-label="Main navigation">
            {items.map(item => (
                <button
                    key={item.id}
                    type="button"
                    className={currentPage === item.id || (item.id === 'more' && ['invoices', 'quotations', 'assignments', 'account-statement'].includes(currentPage)) ? 'bottom-nav-item active' : 'bottom-nav-item'}
                    aria-current={currentPage === item.id ? 'page' : undefined}
                    onClick={() => onNavigate(item.id)}
                >
                    <span className="bottom-nav-symbol" aria-hidden="true">{item.symbol}</span>
                    <span>{item.label}</span>
                </button>
            ))}
        </nav>
        </>
    );
}

function App() {
    const [session, setSession] = useState(getSavedSession);
    const [currentPage, setCurrentPage] = useState('dashboard');
    const [theme, setTheme] = useState(() => localStorage.getItem('driverManagerTheme') || 'system');

    useEffect(() => {
        const applyTheme = () => {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            const resolved = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
            document.documentElement.setAttribute('data-theme', resolved);
            document.documentElement.setAttribute('data-theme-preference', theme);
            localStorage.setItem('driverManagerTheme', theme);
        };
        applyTheme();
        const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
        if (media && media.addEventListener) media.addEventListener('change', applyTheme);
        return () => { if (media && media.removeEventListener) media.removeEventListener('change', applyTheme); };
    }, [theme]);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [statementAccount, setStatementAccount] = useState(null);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [dashboardData, setDashboardData] = useState(null);
    const [dashboardLoading, setDashboardLoading] = useState(false);
    const [dashboardError, setDashboardError] = useState('');

    // Load today's figures and recent rides from the same verified Daily Accounts API.
    useEffect(() => {
        if (!session) return;

        let cancelled = false;

        async function loadDashboard() {
            setDashboardLoading(true);
            setDashboardError('');

            try {
                const response = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        action: 'getDailyAccounts',
                        token: session.token,
                        date: getLocalDate(),
                        accountType: ''
                    })
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    if (result.message && result.message.toLowerCase().includes('session')) {
                        localStorage.removeItem('driverManagerToken');
                        localStorage.removeItem('driverManagerUsername');
                        sessionStorage.removeItem('driverManagerToken');
                        sessionStorage.removeItem('driverManagerUsername');
                        if (!cancelled) setSession(null);
                        return;
                    }
                    throw new Error(result.message || 'Unable to load dashboard figures.');
                }

                if (!cancelled) setDashboardData(result);
            } catch (err) {
                if (!cancelled) {
                    setDashboardError(
                        err.message === 'Failed to fetch'
                            ? 'Could not connect to load today’s figures.'
                            : err.message
                    );
                }
            } finally {
                if (!cancelled) setDashboardLoading(false);
            }
        }

        loadDashboard();

        return () => {
            cancelled = true;
        };
    }, [session]);

    async function handleLogin(event) {
        event.preventDefault();
        setError('');

        if (!username.trim() || !password) {
            setError('Please enter your username and password.');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'login',
                    username: username.trim(),
                    password
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Login failed.');
            }

            localStorage.removeItem('driverManagerToken');
            localStorage.removeItem('driverManagerUsername');
            sessionStorage.removeItem('driverManagerToken');
            sessionStorage.removeItem('driverManagerUsername');

            const storage = remember ? localStorage : sessionStorage;
            storage.setItem('driverManagerToken', result.token);
            storage.setItem('driverManagerUsername', result.username);

            setSession({ token: result.token, username: result.username });
            setCurrentPage('dashboard');
            setPassword('');
        } catch (err) {
            setError(
                err.message === 'Failed to fetch'
                    ? 'Unable to connect. Check your internet connection.'
                    : err.message
            );
        } finally {
            setLoading(false);
        }
    }

    function handleLogout() {
        localStorage.removeItem('driverManagerToken');
        localStorage.removeItem('driverManagerUsername');
        sessionStorage.removeItem('driverManagerToken');
        sessionStorage.removeItem('driverManagerUsername');

        setSession(null);
        setCurrentPage('dashboard');
        setUsername('');
        setPassword('');
        setError('');
    }

    const navigate = page => {
        if (page !== 'add-ride') setSelectedAssignment(null);
        setCurrentPage(page);
    };

    if (session && currentPage === 'more') {
        return (<>
            <main className="dashboard-page">
                <header className="dashboard-header"><div><h1>More</h1><p>Business tools and management</p></div><button className="logout-button" onClick={handleLogout}>Log out</button></header>
                <section className="dashboard-section more-menu">
                    <button onClick={() => navigate('invoices')}>Invoices <span>›</span></button>
                    <button onClick={() => navigate('quotations')}>Quotations <span>›</span></button>
                    <button onClick={() => navigate('assignments')}>Service Assignments <span>›</span></button>
                </section>
                <section className="dashboard-section theme-settings">
                    <h3>Appearance</h3>
                    <p>Choose how Driver Manager looks on this device.</p>
                    <div className="theme-choice-group" role="group" aria-label="Appearance preference">
                        <button type="button" className={theme === 'light' ? 'selected' : ''} onClick={() => setTheme('light')}>☀ Light</button>
                        <button type="button" className={theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')}>☾ Dark</button>
                        <button type="button" className={theme === 'system' ? 'selected' : ''} onClick={() => setTheme('system')}>▣ System</button>
                    </div>
                </section>
            </main>
            <BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} />
        </>);
    }

    if (session && currentPage === 'add-ride') {
        return <><AddRide onBack={() => { setSelectedAssignment(null); setCurrentPage(selectedAssignment ? 'assignments' : 'dashboard'); }} serviceSession={selectedAssignment} /><BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} /></>;
    }

    if (session && currentPage === 'assignments') {
        return <><ServiceAssignmentsPage session={session} onBack={() => setCurrentPage('dashboard')} onSessionExpired={handleLogout} onRecordRide={assignment => { setSelectedAssignment(assignment); setCurrentPage('add-ride'); }} /><BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} /></>;
    }

    if (session && currentPage === 'daily-accounts') {
        return (
            <>
            <DailyAccounts
                session={session}
                onBack={() => setCurrentPage('dashboard')}
                onSessionExpired={handleLogout}
            />
            <BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} />
            </>
        );
    }

    if (session && currentPage === 'accounts') {
        return (
            <>
            <AccountsPage
                session={session}
                onBack={() => setCurrentPage('dashboard')}
                onSessionExpired={handleLogout}
                onViewStatement={account => { setStatementAccount(account); setCurrentPage('account-statement'); }}
            />
            <BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} />
            </>
        );
    }

    if (session && currentPage === 'account-statement') {
        return <><AccountStatementPage session={session} account={statementAccount} onBack={() => setCurrentPage('accounts')} onSessionExpired={handleLogout} /><BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} /></>;
    }

    if (session && currentPage === 'invoices') {
        return (
            <>
            <InvoicesPage
                session={session}
                onBack={() => setCurrentPage('dashboard')}
                onSessionExpired={handleLogout}
            />
            <BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} />
            </>
        );
    }

    if (session && currentPage === 'quotations') {
        return (
            <>
            <QuotationsPage
                session={session}
                onBack={() => setCurrentPage('dashboard')}
                onSessionExpired={handleLogout}
            />
            <BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} />
            </>
        );
    }

    if (!session) {
        return (
            <main className="login-page">
                <section className="login-container">
                    <div className="brand">
                        <div className="brand-icon">
                            <svg viewBox="0 0 48 48" fill="none">
                                <rect x="5" y="8" width="38" height="32" rx="9" fill="white" />
                                <path d="M12 29L17 19H31L36 29V34H12V29Z" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" />
                                <circle cx="18" cy="34" r="3" fill="#2563EB" />
                                <circle cx="30" cy="34" r="3" fill="#2563EB" />
                                <path d="M18 19L21 13H27L30 19" stroke="#2563EB" strokeWidth="2.5" />
                            </svg>
                        </div>
                        <h1>Driver Manager</h1>
                        <p>Transportation Business Management</p>
                    </div>

                    <div className="login-card">
                        <div className="welcome">
                            <h2>Welcome back</h2>
                            <p>Sign in to manage your daily operations.</p>
                        </div>

                        <form onSubmit={handleLogin}>
                            <div className="form-group">
                                <label htmlFor="username">Username</label>
                                <input
                                    id="username"
                                    type="text"
                                    placeholder="Enter your username"
                                    value={username}
                                    onChange={event => setUsername(event.target.value)}
                                    autoComplete="username"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="password">Password</label>
                                <div className="password-field">
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={event => setPassword(event.target.value)}
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        className="show-password"
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>
                            </div>

                            <div className="login-options">
                                <label className="remember-option">
                                    <input
                                        type="checkbox"
                                        checked={remember}
                                        onChange={event => setRemember(event.target.checked)}
                                    />
                                    <span>Remember me on this device</span>
                                </label>
                            </div>

                            {error && <div className="error-message" role="alert">{error}</div>}

                            <button className="login-button" type="submit" disabled={loading}>
                                {loading ? 'Signing in...' : 'Sign in'}
                                {!loading && <span>→</span>}
                            </button>
                        </form>

                        <div className="security-note">
                            <span className="security-dot"></span>
                            Secure access to your business records
                        </div>
                    </div>

                    <footer className="page-footer">
                        <p>Driver Manager</p>
                        <span>Thulusdhoo, Maldives</span>
                        <small>© {new Date().getFullYear()} All rights reserved.</small>
                    </footer>
                </section>
            </main>
        );
    }

    return (
        <main className="dashboard-page">
            <header className="dashboard-header">
                <div>
                    <h1>Driver Manager</h1>
                    <p>Thulusdhoo, Maldives</p>
                </div>
                <button className="logout-button" onClick={handleLogout}>Log out</button>
            </header>

            <section className="dashboard-welcome">
                <h2>Hello, {session.username}!</h2>
                <p>Welcome to your business dashboard.</p>
            </section>

            <section className="dashboard-stats">
                <div className="stat-card">
                    <span>Today's rides</span>
                    <strong>{dashboardLoading && !dashboardData ? '...' : (dashboardData ? dashboardData.totalRides : '—')}</strong>
                </div>
                <div className="stat-card">
                    <span>Today's charges</span>
                    <strong>{dashboardData ? money(dashboardData.totalCharges) : (dashboardLoading ? '...' : '—')}</strong>
                </div>
                <div className="stat-card">
                    <span>Collected</span>
                    <strong>{dashboardData ? money(dashboardData.totalCollected) : (dashboardLoading ? '...' : '—')}</strong>
                </div>
                <div className="stat-card">
                    <span>Outstanding</span>
                    <strong>{dashboardData ? money(dashboardData.outstanding) : (dashboardLoading ? '...' : '—')}</strong>
                </div>
            </section>

            {dashboardError && (
                <p className="coming-soon" role="alert">{dashboardError}</p>
            )}

            <section className="dashboard-section" style={{ marginTop: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <h3 style={{ margin: 0 }}>Today's recent rides</h3>
                    <button type="button" onClick={() => setCurrentPage('daily-accounts')}>
                        View all
                    </button>
                </div>

                {dashboardLoading && !dashboardData ? (
                    <p className="coming-soon">Loading today's rides...</p>
                ) : dashboardData && dashboardData.rides.length > 0 ? (
                    <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                        {dashboardData.rides.slice(0, 5).map(ride => (
                            <div
                                key={ride.transactionId}
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 12,
                                    padding: '13px 14px',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: 10,
                                    background: '#fff'
                                }}
                            >
                                <div style={{ minWidth: 0 }}>
                                    <strong style={{ display: 'block', color: '#111827' }}>
                                        {ride.accountName}
                                    </strong>
                                    <small style={{ display: 'block', marginTop: 4, color: '#6b7280' }}>
                                        {ride.serviceType} · {ride.accountType}
                                    </small>
                                </div>
                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                    <strong style={{ display: 'block', color: '#111827' }}>
                                        {money(ride.amount)}
                                    </strong>
                                    <small style={{
                                        display: 'block',
                                        marginTop: 4,
                                        color: ride.paymentStatus === 'Paid' ? '#15803d' :
                                            ride.paymentStatus === 'Partially Paid' ? '#a16207' : '#c2410c'
                                    }}>
                                        {ride.paymentStatus}
                                    </small>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                            <p className="coming-soon">No rides recorded for today yet.</p>
                        )}
            </section>

            <section className="dashboard-section">
                <h3>Quick actions</h3>
                <div className="quick-actions">
                    <button onClick={() => setCurrentPage('add-ride')}>+ Add Ride</button>
                    <button onClick={() => setCurrentPage('daily-accounts')}>Daily Accounts</button>
                    <button onClick={() => setCurrentPage('accounts')}>View Accounts</button>
                    <button onClick={() => setCurrentPage('invoices')}>Invoices</button>
                    <button onClick={() => setCurrentPage('quotations')}>Quotations</button>
                    <button onClick={() => setCurrentPage('assignments')}>Service Assignments</button>
                </div>
                <p className="coming-soon">Driver Manager business management system.</p>
            </section>
            <BottomNavigation currentPage={currentPage} onNavigate={navigate} theme={theme} setTheme={setTheme} />
        </main>
    );
}

export default App;

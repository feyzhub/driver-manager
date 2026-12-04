
import { useState } from 'react';
import './AddRide.css';

const API_URL = 'https://driver-manager-api.feyrezdgreat.workers.dev';

const GUESTHOUSES = [
    'Oceria by Canopus',
    'Kuredhi'
];

function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

const initialForm = {
    accountType: 'Guesthouse',
    accountName: '',
    customerName: '',
    serviceType: 'Arrival',
    description: '',
    date: getToday(),
    startTime: '',
    endTime: '',
    rate: '',
    paymentStatus: 'Unpaid',
    amountPaid: '',
    paymentMethod: 'Cash',
    notes: ''
};

function AddRide({ onBack, serviceSession = null }) {
    const [form, setForm] = useState(() => serviceSession ? ({
        ...initialForm,
        accountType: 'Government / Organisation',
        accountName: serviceSession.accountName || '',
        date: serviceSession.startDate || getToday(),
        serviceType: 'Individual',
        description: ''
    }) : initialForm);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const guesthouse = form.accountType === 'Guesthouse';
    const hourly = form.serviceType === 'Hourly';

    function update(field, value) {
        setForm(previous => ({
            ...previous,
            [field]: value
        }));

        setError('');
        setSuccess('');
    }

    const duration = (() => {
        if (!form.startTime || !form.endTime) return 0;

        const [sh, sm] = form.startTime.split(':').map(Number);
        const [eh, em] = form.endTime.split(':').map(Number);

        return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
    })();

    const rate = guesthouse ? 50 : Number(form.rate || 0);

    const amount = guesthouse
        ? 50
        : hourly
            ? (duration / 60) * rate
            : rate;

    const calculatedAmount = Math.round(
        (amount + Number.EPSILON) * 100
    ) / 100;

    const partialAmount = Number(form.amountPaid || 0);

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setSuccess('');

        if (!form.accountName.trim()) {
            setError('Please select or enter an account name.');
            return;
        }

        if (!guesthouse && (!Number.isFinite(rate) || rate <= 0)) {
            setError('Please enter a valid service rate.');
            return;
        }

        if (hourly && duration <= 0) {
            setError('Please enter a valid start and end time.');
            return;
        }

        if (calculatedAmount <= 0) {
            setError('The calculated amount must be greater than zero.');
            return;
        }

        if (
            form.paymentStatus === 'Partially Paid' &&
            (!Number.isFinite(partialAmount) ||
                partialAmount <= 0 ||
                partialAmount >= calculatedAmount)
        ) {
            setError('Enter a partial payment greater than zero and less than the total amount.');
            return;
        }

        const token =
            localStorage.getItem('driverManagerToken') ||
            sessionStorage.getItem('driverManagerToken');

        if (!token) {
            setError('Your login session is missing. Please log in again.');
            return;
        }

        setSaving(true);

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'saveRide',
                    token,
                    serviceSessionId: serviceSession ? serviceSession.sessionId : '',
                    accountType: form.accountType,
                    accountName: form.accountName.trim(),
                    customerName: form.customerName.trim(),
                    serviceType: form.serviceType,
                    description: form.description.trim(),
                    date: form.date,
                    startTime: form.startTime,
                    endTime: form.endTime,
                    rate: rate,
                    paymentStatus: form.paymentStatus,
                    amountPaid:
                        form.paymentStatus === 'Paid'
                            ? calculatedAmount
                            : form.paymentStatus === 'Partially Paid'
                                ? partialAmount
                                : 0,
                    paymentMethod: form.paymentMethod,
                    notes: form.notes.trim()
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                if (
                    result.message &&
                    result.message.toLowerCase().includes('session')
                ) {
                    localStorage.removeItem('driverManagerToken');
                    localStorage.removeItem('driverManagerUsername');
                    sessionStorage.removeItem('driverManagerToken');
                    sessionStorage.removeItem('driverManagerUsername');
                }

                throw new Error(result.message || 'Unable to save ride.');
            }

            setSuccess(
                `Ride saved successfully! Transaction: ${result.transactionId}. Amount: MVR ${Number(result.amount).toFixed(2)}`
            );

            setForm({
                ...initialForm,
                accountType: form.accountType,
                accountName: form.accountName,
                date: serviceSession ? form.date : getToday(),
                description: '',
                serviceType: guesthouse ? 'Arrival' : 'Individual'
            });

        } catch (err) {
            setError(
                err.message === 'Failed to fetch'
                    ? 'Unable to connect to the server. Check your internet connection.'
                    : err.message
            );
        } finally {
            setSaving(false);
        }
    }

    function changeAccountType(type) {
        setForm({
            ...initialForm,
            accountType: type,
            serviceType: type === 'Guesthouse' ? 'Arrival' : 'Individual'
        });

        setError('');
        setSuccess('');
    }

    return (
        <main className="ride-page">

            <header className="ride-header">
                <button
                    type="button"
                    className="back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    ← Back to Dashboard
        </button>

                <h1>Add New Ride</h1>
                <p>Record a new transportation service</p>
            </header>

            <form className="ride-form" onSubmit={handleSubmit}>

                <section className="ride-section">
                    <h2>Account details</h2>

                    {serviceSession && (
                        <div className="ride-total" style={{ marginBottom: 14 }}>
                            <strong>Planned assignment</strong>
                            <span>{serviceSession.sessionName}</span>
                            <small>{serviceSession.startDate} to {serviceSession.endDate}. This ride will be linked to this assignment.</small>
                        </div>
                    )}
                    <label>Account type</label>
                    <div className="ride-option-grid customer-option-grid" role="group" aria-label="Customer type">
                        {[
                            { value: 'Guesthouse', label: 'Guesthouse' },
                            { value: 'Private Customer', label: 'Private' },
                            { value: 'Government / Organisation', label: 'Government' }
                        ].map(option => (
                            <button
                                key={option.value}
                                type="button"
                                className={`ride-option${form.accountType === option.value ? ' selected' : ''}`}
                                aria-pressed={form.accountType === option.value}
                                onClick={() => changeAccountType(option.value)}
                                disabled={saving || !!serviceSession}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    {guesthouse ? (
                        <>
                            <label>Guesthouse</label>
                            <select
                                value={form.accountName}
                                onChange={e => update('accountName', e.target.value)}
                                required
                            >
                                <option value="">Select guesthouse</option>
                                {GUESTHOUSES.map(name => (
                                    <option key={name} value={name}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </>
                    ) : (
                            <>
                                <label>
                                    {form.accountType === 'Private Customer'
                                        ? 'Customer name'
                                        : 'Organisation name'}
                                </label>

                                <input
                                    type="text"
                                    value={form.accountName}
                                    onChange={e => update('accountName', e.target.value)}
                                    placeholder="Enter name"
                                    required
                                    readOnly={!!serviceSession}
                                />

                                {form.accountType === 'Government / Organisation' && (
                                    <>
                                        <label>Visitor / Officer name (optional)</label>
                                        <input
                                            type="text"
                                            value={form.customerName}
                                            onChange={e => update('customerName', e.target.value)}
                                            placeholder="Enter visitor name"
                                        />
                                    </>
                                )}
                            </>
                        )}
                </section>

                <section className="ride-section">
                    <h2>Service details</h2>

                    <label>Service type</label>
                    <div className="ride-option-grid service-option-grid" role="group" aria-label="Service type">
                        {(guesthouse
                            ? [{ value: 'Arrival', label: 'Arrival' }, { value: 'Departure', label: 'Departure' }]
                            : [{ value: 'Individual', label: 'Trip' }, { value: 'Hourly', label: 'Hour' }]
                        ).map(option => (
                            <button
                                key={option.value}
                                type="button"
                                className={`ride-option${form.serviceType === option.value ? ' selected' : ''}`}
                                aria-pressed={form.serviceType === option.value}
                                onClick={() => update('serviceType', option.value)}
                                disabled={saving}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    <label>Service date</label>
                    <input
                        type="date"
                        value={form.date}
                        onChange={e => update('date', e.target.value)}
                        required
                    />

                    {hourly && (
                        <div className="ride-time-grid">
                            <div>
                                <label>Start time</label>
                                <input
                                    type="time"
                                    value={form.startTime}
                                    onChange={e => update('startTime', e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label>End time</label>
                                <input
                                    type="time"
                                    value={form.endTime}
                                    onChange={e => update('endTime', e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <label>Description / Destination</label>
                    <input
                        type="text"
                        value={form.description}
                        onChange={e => update('description', e.target.value)}
                        placeholder="Where was the ride?"
                    />

                    {guesthouse ? (
                        <div className="ride-total">
                            <span>Fixed guesthouse ride rate</span>
                            <strong>MVR 50.00</strong>
                            <small>Per arrival or departure</small>
                        </div>
                    ) : (
                            <>
                                <label>
                                    {hourly ? 'Hourly rate (MVR)' : 'Ride rate (MVR)'}
                                </label>

                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={form.rate}
                                    onChange={e => update('rate', e.target.value)}
                                    placeholder="Enter agreed rate"
                                    required
                                />
                            </>
                        )}
                </section>

                <section className="ride-section">
                    <h2>Payment</h2>

                    <label>Payment status</label>
                    <div className="ride-option-grid payment-option-grid" role="group" aria-label="Payment status">
                        {[
                            { value: 'Paid', label: 'Paid' },
                            { value: 'Partially Paid', label: 'Partial' },
                            { value: 'Unpaid', label: 'Unpaid' }
                        ].map(option => (
                            <button
                                key={option.value}
                                type="button"
                                className={`ride-option payment-option payment-${option.value.toLowerCase().replace(' ', '-')}${form.paymentStatus === option.value ? ' selected' : ''}`}
                                aria-pressed={form.paymentStatus === option.value}
                                onClick={() => update('paymentStatus', option.value)}
                                disabled={saving}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    {form.paymentStatus === 'Partially Paid' && (
                        <>
                            <label>Amount received (MVR)</label>
                            <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                max={Math.max(0, calculatedAmount - 0.01)}
                                value={form.amountPaid}
                                onChange={e => update('amountPaid', e.target.value)}
                                placeholder="Enter amount received"
                                required
                            />
                        </>
                    )}

                    {form.paymentStatus !== 'Unpaid' && (
                        <>
                            <label>Payment method</label>
                            <select
                                value={form.paymentMethod}
                                onChange={e => update('paymentMethod', e.target.value)}
                            >
                                <option value="Cash">Cash</option>
                                <option value="Bank Transfer">Bank Transfer</option>
                                <option value="Card">Card</option>
                                <option value="Other">Other</option>
                            </select>
                        </>
                    )}

                    <label>Notes (optional)</label>
                    <textarea
                        rows="3"
                        value={form.notes}
                        onChange={e => update('notes', e.target.value)}
                        placeholder="Additional information..."
                    />

                    <div className="ride-total">
                        <span>Calculated amount</span>
                        <strong>
                            MVR {Number.isFinite(calculatedAmount)
                                ? calculatedAmount.toFixed(2)
                                : '0.00'}
                        </strong>

                        {hourly && (
                            <small>
                                {duration} minutes × MVR {rate.toFixed(2)} per hour
              </small>
                        )}

                        {form.paymentStatus === 'Paid' && (
                            <small>Full payment will be recorded.</small>
                        )}

                        {form.paymentStatus === 'Partially Paid' && (
                            <small>
                                Outstanding: MVR {Math.max(
                                    0,
                                    calculatedAmount - partialAmount
                                ).toFixed(2)}
                            </small>
                        )}
                    </div>
                </section>

                {error && (
                    <div className="error-message" role="alert">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="ride-success" role="status">
                        {success}
                    </div>
                )}

                <div className="ride-actions">
                    <button
                        type="button"
                        className="cancel-ride"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
          </button>

                    <button
                        type="submit"
                        className="save-ride"
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Ride'}
                    </button>
                </div>

            </form>
        </main>
    );
}

export default AddRide;

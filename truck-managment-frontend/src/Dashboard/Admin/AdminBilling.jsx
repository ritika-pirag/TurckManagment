import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Button, Table, Badge, Modal, Form, Spinner, Alert, Tabs, Tab } from 'react-bootstrap';
import { FaPlus, FaEye, FaTrash, FaMoneyBillWave, FaFileInvoiceDollar, FaCheckCircle, FaTimesCircle, FaEdit, FaFileDownload } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';
import moment from 'moment';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const AdminBilling = () => {
    const primaryColor = '#295b52';
    const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';

    const [activeTab, setActiveTab] = useState('invoices');

    // Data States
    const [invoices, setInvoices] = useState([]);
    const [payments, setPayments] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [uninvoicedTickets, setUninvoicedTickets] = useState([]);

    // UI States
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    // Modal States
    const [showCreateInvoice, setShowCreateInvoice] = useState(false);
    const [showReceivePayment, setShowReceivePayment] = useState(false);
    const [showViewInvoice, setShowViewInvoice] = useState(false);
    const [viewLoadingId, setViewLoadingId] = useState(null);
    const [selectedInvoice, setSelectedInvoice] = useState(null);

    // Form States (Invoice)
    const [invoiceForm, setInvoiceForm] = useState({
        customer_id: '',
        start_date: moment().startOf('month').format('YYYY-MM-DD'),
        end_date: moment().endOf('month').format('YYYY-MM-DD'),
        notes: ''
    });

    // Form States (Payment)
    const [paymentForm, setPaymentForm] = useState({
        customer_id: '',
        amount: '',
        payment_method: 'Bank Transfer',
        reference_number: '',
        notes: '',
        application_mode: 'Auto' // Auto apply to oldest, or specify invoice
    });

    // Edit Ticket State
    const [showEditTicket, setShowEditTicket] = useState(false);
    const [selectedTicketForEdit, setSelectedTicketForEdit] = useState(null);
    const [editTicketForm, setEditTicketForm] = useState({
        quantity: '',
        bill_rate: ''
    });

    // Fetch initial data
    useEffect(() => {
        fetchCustomers();
        if (activeTab === 'invoices') fetchInvoices();
        if (activeTab === 'payments') fetchPayments();
    }, [activeTab]);

    const fetchCustomers = async () => {
        try {
            const res = await axiosInstance.get('/admin/customers');
            if (res.data.success) {
                setCustomers(res.data.data.filter(c => c.status === 'Active' && c.billing_enabled));
            }
        } catch (err) { }
    };

    const fetchInvoices = async () => {
        setLoading(true);
        try {
            const res = await axiosInstance.get('/admin/billing/invoices');
            if (res.data.success) setInvoices(res.data.data);
        } catch (err) {
            setError('Failed to fetch invoices');
        } finally {
            setLoading(false);
        }
    };

    const fetchPayments = async () => {
        setLoading(true);
        try {
            const res = await axiosInstance.get('/admin/billing/payments');
            if (res.data.success) setPayments(res.data.data);
        } catch (err) {
            setError('Failed to fetch payments');
        } finally {
            setLoading(false);
        }
    };

    // --- INVOICE ACTIONS ---

    const handlePreviewUninvoiced = async () => {
        if (!invoiceForm.customer_id) return;
        try {
            const res = await axiosInstance.get(`/admin/billing/invoices/uninvoiced-tickets?customerId=${invoiceForm.customer_id}&startDate=${invoiceForm.start_date}&endDate=${invoiceForm.end_date}`);
            if (res.data.success) {
                setUninvoicedTickets(res.data.data);
            }
        } catch (err) {
            setError('Failed to fetch preview tickets');
        }
    };

    useEffect(() => {
        if (showCreateInvoice && invoiceForm.customer_id) {
            handlePreviewUninvoiced();
        } else {
            setUninvoicedTickets([]);
        }
    }, [invoiceForm.customer_id, invoiceForm.start_date, invoiceForm.end_date, showCreateInvoice]);

    const handleCreateInvoice = async (e) => {
        e.preventDefault();
        if (uninvoicedTickets.length === 0) {
            setError('No tickets to invoice for this period.');
            return;
        }
        setActionLoading(true);
        try {
            const items = uninvoicedTickets.map(t => ({
                ticket_id: t.id,
                description: `Ticket #${t.ticket_number} - ${t.truck_number} - ${t.equipment_type || t.job_type || ''}`,
                quantity: parseFloat(t.quantity || 1),
                unit_price: parseFloat(t.bill_rate || 0)
            }));

            const res = await axiosInstance.post('/admin/billing/invoices', {
                ...invoiceForm,
                items: items,
                invoice_date: moment().format('YYYY-MM-DD'),
                due_date: moment().add(30, 'days').format('YYYY-MM-DD')
            });
            if (res.data.success) {
                setSuccess('Invoice created successfully!');
                alert('✅ Invoice created successfully!');
                setShowCreateInvoice(false);
                fetchInvoices();
                setInvoiceForm(prev => ({ ...prev, customer_id: '', notes: '' }));
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create invoice');
        } finally {
            setActionLoading(false);
        }
    };

    const handleMarkPaid = async (id) => {
        const inv = invoices.find(i => i.id === id);
        if (!inv) return;

        if (!window.confirm(`Are you sure you want to mark Invoice ${inv.invoice_number} as Paid? This will record a full payment.`)) return;
        setActionLoading(true);
        try {
            const paymentData = {
                customer_id: inv.customer_id,
                amount: inv.balance_due,
                payment_method: 'Bank Transfer',
                reference_number: `Auto-Paid ${inv.invoice_number}`,
                payment_date: moment().format('YYYY-MM-DD'),
                application_mode: 'Manual',
                invoice_allocations: [{ invoice_id: inv.id, amount_applied: inv.balance_due }]
            };
            const res = await axiosInstance.post('/admin/billing/payments', paymentData);
            if (res.data.success) {
                setSuccess('Invoice paid and payment recorded!');
                alert('✅ Invoice paid and payment recorded!');
                fetchInvoices();
                fetchPayments();
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to record payment');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteInvoice = async (id) => {
        if (!window.confirm('Are you sure you want to delete this invoice? Tickets will be returned to uninvoiced status.')) return;
        setActionLoading(true);
        try {
            const res = await axiosInstance.delete(`/admin/billing/invoices/${id}`);
            if (res.data.success) {
                setSuccess('Invoice deleted successfully!');
                alert('✅ Invoice deleted successfully!');
                fetchInvoices();
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete invoice');
        } finally {
            setActionLoading(false);
        }
    };

    const handleViewInvoice = async (id) => {
        setViewLoadingId(id);
        try {
            const res = await axiosInstance.get(`/admin/billing/invoices/${id}`);
            if (res.data.success) {
                setSelectedInvoice(res.data.data);
                setShowViewInvoice(true);
            }
        } catch (err) {
            setError('Failed to load invoice details');
        } finally {
            setViewLoadingId(null);
        }
    };

    const pdfRef = useRef();
    const [downloadingPdf, setDownloadingPdf] = useState(false);

    const handleDownloadPDF = async () => {
        const input = pdfRef.current;
        if (!input) return;
        setDownloadingPdf(true);
        try {
            const canvas = await html2canvas(input, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            // If the height exceeds a single page, we can just print it as one long page, or let it overflow
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`${selectedInvoice?.invoice_number}.pdf`);
        } catch (error) {
            console.error('Error downloading PDF', error);
            setError('Failed to download PDF preview');
        } finally {
            setDownloadingPdf(false);
        }
    };

    // --- PAYMENT ACTIONS ---

    const handleReceivePayment = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            const res = await axiosInstance.post('/admin/billing/payments', {
                ...paymentForm,
                payment_date: moment().format('YYYY-MM-DD')
            });
            if (res.data.success) {
                setSuccess('Payment recorded successfully!');
                alert('✅ Payment recorded successfully!');
                setShowReceivePayment(false);
                fetchPayments();
                setPaymentForm({
                    customer_id: '',
                    amount: '',
                    payment_method: 'Bank Transfer',
                    reference_number: '',
                    notes: '',
                    application_mode: 'Auto'
                });
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to record payment');
        } finally {
            setActionLoading(false);
        }
    };

    const handleOpenEditTicket = (t) => {
        setSelectedTicketForEdit(t);
        setEditTicketForm({
            quantity: t.quantity || 0,
            bill_rate: t.bill_rate || 0
        });
        setShowEditTicket(true);
    };

    const handleSaveTicketUpdate = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            const res = await axiosInstance.put(`/admin/tickets/${selectedTicketForEdit.id}`, {
                quantity: parseFloat(editTicketForm.quantity),
                bill_rate: parseFloat(editTicketForm.bill_rate)
            });
            if (res.data.success) {
                setShowEditTicket(false);
                handlePreviewUninvoiced(); // Refetch
                setSuccess('Ticket updated successfully!');
                setTimeout(() => setSuccess(null), 3000);
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update ticket');
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <Container fluid className="p-4" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 style={{ color: primaryColor, fontWeight: 'bold' }}>Billing & Payments</h2>
                <div>
                    <Button
                        className="me-2"
                        style={{ backgroundColor: primaryColor, border: 'none' }}
                        onClick={() => setShowCreateInvoice(true)}
                    >
                        <FaFileInvoiceDollar className="me-2" />
                        Create Invoice
                    </Button>
                    <Button
                        variant="success"
                        onClick={() => setShowReceivePayment(true)}
                    >
                        <FaMoneyBillWave className="me-2" />
                        Receive Payment
                    </Button>
                </div>
            </div>

            {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}
            {success && <Alert variant="success" onClose={() => setSuccess(null)} dismissible>{success}</Alert>}

            <Card className="shadow-sm border-0 rounded-lg">
                <Card.Body>
                    <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-4">

                        {/* INVOICES TAB */}
                        <Tab eventKey="invoices" title="Invoices">
                            {loading ? (
                                <div className="text-center p-5"><Spinner animation="border" style={{ color: primaryColor }} /></div>
                            ) : (
                                <Table responsive hover className="align-middle">
                                    <thead style={{ backgroundColor: lightBackgroundColor }}>
                                        <tr>
                                            <th>Invoice #</th>
                                            <th>Customer</th>
                                            <th>Issue Date</th>
                                            <th>Due Date</th>
                                            <th>Amount</th>
                                            <th>Balance</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {invoices.length === 0 ? (
                                            <tr><td colSpan="8" className="text-center text-muted py-4">No invoices found.</td></tr>
                                        ) : invoices.map(inv => (
                                            <tr key={inv.id}>
                                                <td className="fw-bold">{inv.invoice_number}</td>
                                                <td>{customers.find(c => c.id === inv.customer_id)?.name || 'Unknown'}</td>
                                                <td>{moment(inv.issue_date).format('DD MMM YYYY')}</td>
                                                <td>{moment(inv.due_date).format('DD MMM YYYY')}</td>
                                                <td className="fw-bold">${parseFloat(inv.total_amount).toFixed(2)}</td>
                                                <td className="fw-bold text-danger">${parseFloat(inv.balance_due).toFixed(2)}</td>
                                                <td>
                                                    <Badge bg={
                                                        inv.status === 'Paid' ? 'success' :
                                                            inv.status === 'Draft' ? 'secondary' :
                                                                inv.status === 'Sent' ? 'primary' : 'warning'
                                                    }>
                                                        {inv.status}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <Button variant="light" size="sm" className="me-2" onClick={() => handleViewInvoice(inv.id)} title="View" disabled={viewLoadingId === inv.id}>
                                                        {viewLoadingId === inv.id ? <Spinner size="sm" animation="border" style={{ color: primaryColor }} /> : <FaEye color={primaryColor} />}
                                                    </Button>
                                                    {inv.status !== 'Paid' && (
                                                        <Button variant="light" size="sm" className="me-2 text-success" onClick={() => handleMarkPaid(inv.id)} title="Mark Paid">
                                                            <FaCheckCircle />
                                                        </Button>
                                                    )}
                                                    <Button variant="light" size="sm" className="text-danger" onClick={() => handleDeleteInvoice(inv.id)} title="Delete (Reverts Tickets)">
                                                        <FaTrash />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Tab>

                        {/* PAYMENTS TAB */}
                        <Tab eventKey="payments" title="Payments Received">
                            {loading ? (
                                <div className="text-center p-5"><Spinner animation="border" style={{ color: primaryColor }} /></div>
                            ) : (
                                <Table responsive hover className="align-middle">
                                    <thead style={{ backgroundColor: lightBackgroundColor }}>
                                        <tr>
                                            <th>Date</th>
                                            <th>Customer</th>
                                            <th>Amount</th>
                                            <th>Method</th>
                                            <th>Reference</th>
                                            <th>Allocated</th>
                                            <th>Unallocated</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {payments.length === 0 ? (
                                            <tr><td colSpan="7" className="text-center text-muted py-4">No payments recorded yet.</td></tr>
                                        ) : payments.map(pay => (
                                            <tr key={pay.id}>
                                                <td>{moment(pay.payment_date).format('DD MMM YYYY')}</td>
                                                <td>{customers.find(c => c.id === pay.customer_id)?.name || 'Unknown'}</td>
                                                <td className="fw-bold text-success">${parseFloat(pay.amount).toFixed(2)}</td>
                                                <td><Badge bg="info">{pay.payment_method}</Badge></td>
                                                <td>{pay.reference_number || '-'}</td>
                                                <td>${parseFloat(pay.allocated_amount || 0).toFixed(2)}</td>
                                                <td>${(parseFloat(pay.amount) - parseFloat(pay.allocated_amount || 0)).toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </Tab>

                    </Tabs>
                </Card.Body>
            </Card>

            {/* CREATE INVOICE MODAL */}
            <Modal show={showCreateInvoice} onHide={() => setShowCreateInvoice(false)} size="lg" centered>
                <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
                    <Modal.Title>Generate Ledger Invoice</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleCreateInvoice}>
                        <Row className="mb-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Customer *</Form.Label>
                                    <Form.Select
                                        required
                                        value={invoiceForm.customer_id}
                                        onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_id: e.target.value })}
                                    >
                                        <option value="">Select a customer</option>
                                        {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group>
                                    <Form.Label>Start Date</Form.Label>
                                    <Form.Control type="date" value={invoiceForm.start_date} onChange={(e) => setInvoiceForm({ ...invoiceForm, start_date: e.target.value })} required />
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group>
                                    <Form.Label>End Date</Form.Label>
                                    <Form.Control type="date" value={invoiceForm.end_date} onChange={(e) => setInvoiceForm({ ...invoiceForm, end_date: e.target.value })} required />
                                </Form.Group>
                            </Col>
                        </Row>

                        {invoiceForm.customer_id && (
                            <div className="mb-3 mt-4 border rounded p-3 bg-light">
                                <h6 className="mb-3 fw-bold text-secondary">Preview: Uninvoiced Approved Tickets</h6>
                                {uninvoicedTickets.length === 0 ? (
                                    <div className="text-danger small">No approved, uninvoiced tickets found for this period.</div>
                                ) : (
                                    <>
                                        <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                            <Table size="sm" striped bordered>
                                                <thead>
                                                    <tr>
                                                        <th>Date</th>
                                                        <th>Ticket #</th>
                                                        <th>Truck</th>
                                                        <th>Job</th>
                                                        <th>Total</th>
                                                        <th>Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {uninvoicedTickets.map(t => (
                                                        <tr key={t.id}>
                                                            <td>{moment(t.date).format('DD MMM')}</td>
                                                            <td>{t.ticket_number}</td>
                                                            <td>{t.truck_number}</td>
                                                            <td>{t.equipment_type || t.job_type}</td>
                                                            <td className="fw-bold">${parseFloat(t.total_bill || 0).toFixed(2)}</td>
                                                            <td>
                                                                <Button variant="link" size="sm" onClick={() => handleOpenEditTicket(t)}>
                                                                    <FaEdit style={{ color: primaryColor }} />
                                                                </Button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                        <div className="text-end mt-2 fw-bold text-success">
                                            Total Tickets Value: ${uninvoicedTickets.reduce((sum, t) => sum + parseFloat(t.total_bill || 0), 0).toFixed(2)}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Notes / Terms</Form.Label>
                            <Form.Control as="textarea" rows={2} value={invoiceForm.notes} onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })} placeholder="Net 30 days, please make cheques payable to Noor Trucking..." />
                        </Form.Group>

                        <div className="text-end mt-4">
                            <Button variant="secondary" className="me-2" onClick={() => setShowCreateInvoice(false)}>Cancel</Button>
                            <Button type="submit" disabled={actionLoading || uninvoicedTickets.length === 0} style={{ backgroundColor: primaryColor, border: 'none' }}>
                                {actionLoading ? <Spinner size="sm" animation="border" /> : 'Generate Invoice & Lock Tickets'}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* RECEIVE PAYMENT MODAL */}
            <Modal show={showReceivePayment} onHide={() => setShowReceivePayment(false)} centered>
                <Modal.Header closeButton style={{ backgroundColor: '#198754', color: 'white' }}>
                    <Modal.Title>Receive Payment</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleReceivePayment}>
                        <Form.Group className="mb-3">
                            <Form.Label>Customer *</Form.Label>
                            <Form.Select required value={paymentForm.customer_id} onChange={(e) => setPaymentForm({ ...paymentForm, customer_id: e.target.value })}>
                                <option value="">Select a customer</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </Form.Select>
                        </Form.Group>

                        <Row className="mb-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Amount ($) *</Form.Label>
                                    <Form.Control type="number" step="0.01" min="0.01" required value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} placeholder="0.00" />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Payment Method *</Form.Label>
                                    <Form.Select required value={paymentForm.payment_method} onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}>
                                        <option value="Bank Transfer">Bank Transfer / EFT</option>
                                        <option value="Cheque">Cheque</option>
                                        <option value="Cash">Cash</option>
                                        <option value="Credit Card">Credit Card</option>
                                        <option value="Other">Other</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Reference/Cheque Number</Form.Label>
                            <Form.Control type="text" value={paymentForm.reference_number} onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })} placeholder="e.g. EFT-987654" />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Application Mode</Form.Label>
                            <Form.Select required value={paymentForm.application_mode} onChange={(e) => setPaymentForm({ ...paymentForm, application_mode: e.target.value })}>
                                <option value="Auto">Auto-Apply to Oldest Unpaid Invoices</option>
                                <option value="Manual" disabled>Manual Apply (Coming Soon)</option>
                            </Form.Select>
                            <Form.Text className="text-muted">Currently, all payments are automatically applied to the oldest open invoices first.</Form.Text>
                        </Form.Group>

                        <div className="text-end mt-4">
                            <Button variant="secondary" className="me-2" onClick={() => setShowReceivePayment(false)}>Cancel</Button>
                            <Button type="submit" variant="success" disabled={actionLoading}>
                                {actionLoading ? <Spinner size="sm" animation="border" /> : 'Record Payment'}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* VIEW INVOICE MODAL */}
            <Modal show={showViewInvoice} onHide={() => setShowViewInvoice(false)} size="lg" centered>
                <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
                    <Modal.Title>Invoice Detail: {selectedInvoice?.invoice_number}</Modal.Title>
                </Modal.Header>
                <Modal.Body className="bg-light p-4">
                    {selectedInvoice && (
                        <div className="bg-white p-4 shadow-sm border rounded" ref={pdfRef} style={{ padding: '20px' }}>
                            <div className="d-flex justify-content-between border-bottom pb-4 mb-4">
                                <div className="d-flex align-items-start">
                                    <div className="me-3 p-2 rounded text-white d-flex align-items-center justify-content-center"
                                        style={{ backgroundColor: primaryColor, width: '50px', height: '50px', fontSize: '24px', fontWeight: 'bold' }}>
                                        N
                                    </div>
                                    <div>
                                        <h4 className="fw-bold mb-0" style={{ color: primaryColor }}>Noor Trucking Inc.</h4>
                                        <div className="text-muted small mt-1">Accounting Department</div>
                                    </div>
                                </div>
                                <div className="text-end">
                                    <h2 className="fw-bold mb-0" style={{ letterSpacing: '-1px' }}>{selectedInvoice.invoice_number}</h2>
                                    <div className="text-primary small fw-bold mt-1 mb-2">GST # 818440612RT0001</div>
                                    <Badge bg={
                                        selectedInvoice.status === 'Paid' ? 'success' :
                                            selectedInvoice.status === 'Draft' ? 'secondary' :
                                                selectedInvoice.status === 'Sent' ? 'primary' : 'warning'
                                    } className="px-3 py-2 mt-1 shadow-sm" style={{ fontSize: '13px', borderRadius: '20px' }}>
                                        {selectedInvoice.status}
                                    </Badge>
                                </div>
                            </div>

                            <div className="row mb-4">
                                <div className="col-6">
                                    <h6 className="text-uppercase text-muted fw-bold small mb-2">Billed To:</h6>
                                    <h5 className="fw-bold mb-1" style={{ color: '#333' }}>{customers.find(c => c.id === selectedInvoice.customer_id)?.name}</h5>
                                    {selectedInvoice.customer_email && <div className="text-muted small mb-1">{selectedInvoice.customer_email}</div>}
                                    {selectedInvoice.customer_phone && <div className="text-muted small mb-1">{selectedInvoice.customer_phone}</div>}
                                </div>
                                <div className="col-6 text-end">
                                    <div className="mb-2">
                                        <span className="text-muted small fw-bold me-2">ISSUE DATE:</span>
                                        <span className="fw-bold small">{moment(selectedInvoice.issue_date).format('DD MMM YYYY')}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted small fw-bold me-2">DUE DATE:</span>
                                        <span className="fw-bold small text-danger">{moment(selectedInvoice.due_date).format('DD MMM YYYY')}</span>
                                    </div>
                                </div>
                            </div>

                            <Table size="sm" bordered>
                                <thead className="bg-light">
                                    <tr>
                                        <th className="text-center">Item Type</th>
                                        <th className="text-center">Description</th>
                                        <th className="text-center">Quantity</th>
                                        <th className="text-center">Rate</th>
                                        <th className="text-center">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedInvoice.items && selectedInvoice.items.map(item => (
                                        <tr key={item.id}>
                                            <td><Badge bg="info">{item.item_type}</Badge></td>
                                            <td>{item.description}</td>
                                            <td className="text-end">{parseFloat(item.quantity || 0).toFixed(2)}</td>
                                            <td className="text-end">${parseFloat(item.unit_price || 0).toFixed(2)}</td>
                                            <td className="text-end fw-bold">${parseFloat(item.total || item.total_price || 0).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                    {!selectedInvoice.items || selectedInvoice.items.length === 0 && (
                                        <tr><td colSpan="5" className="text-center text-muted">No items found.</td></tr>
                                    )}
                                </tbody>
                            </Table>

                            <div className="row justify-content-end mt-4">
                                <div className="col-md-5">
                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Subtotal:</span>
                                        <span>${parseFloat(selectedInvoice.subtotal || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Tax:</span>
                                        <span>${parseFloat(selectedInvoice.tax_amount || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="d-flex justify-content-between mb-2 fw-bold pb-2 border-bottom" style={{ fontSize: '18px' }}>
                                        <span>Total:</span>
                                        <span>${parseFloat(selectedInvoice.total_amount || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="d-flex justify-content-between mt-2 fw-bold text-danger pb-2" style={{ fontSize: '18px' }}>
                                        <span>Balance Due:</span>
                                        <span>${parseFloat(selectedInvoice.balance_due || 0).toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowViewInvoice(false)}>Close</Button>
                    <Button
                        style={{ backgroundColor: primaryColor, border: 'none' }}
                        onClick={handleDownloadPDF}
                        disabled={downloadingPdf}
                    >
                        {downloadingPdf ? (
                            <><Spinner size="sm" animation="border" className="me-2" />Generating PDF...</>
                        ) : (
                            <><FaFileDownload className="me-2" /> Download PDF</>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* EDIT TICKET MODAL (POPUP) */}
            <Modal show={showEditTicket} onHide={() => setShowEditTicket(false)} centered size="sm">
                <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
                    <Modal.Title>Edit: Ticket #{selectedTicketForEdit?.ticket_number}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleSaveTicketUpdate}>
                        <Form.Group className="mb-3">
                            <Form.Label>Quantity</Form.Label>
                            <Form.Control
                                type="number"
                                step="0.1"
                                value={editTicketForm.quantity}
                                onChange={(e) => setEditTicketForm({ ...editTicketForm, quantity: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Bill Rate ($)</Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                value={editTicketForm.bill_rate}
                                onChange={(e) => setEditTicketForm({ ...editTicketForm, bill_rate: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <div className="d-flex justify-content-end gap-2">
                            <Button variant="secondary" onClick={() => setShowEditTicket(false)}>Cancel</Button>
                            <Button type="submit" disabled={actionLoading} style={{ backgroundColor: primaryColor, border: 'none' }}>
                                {actionLoading ? <Spinner size="sm" animation="border" /> : 'Save Update'}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

        </Container>
    );
};

export default AdminBilling;

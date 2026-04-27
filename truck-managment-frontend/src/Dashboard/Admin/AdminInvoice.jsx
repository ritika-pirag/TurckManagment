// src/components/Invoicing.jsx

import React, { useState, useEffect, useRef } from 'react'; // 👈 useRef added
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Table,
  Alert,
  Spinner,
  Modal,
} from 'react-bootstrap';
import { FaFileDownload, FaEnvelope } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const AdminInvoice = () => {
  // --- Custom Colors ---
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
  const lightBorderColor = 'rgba(94, 172, 131, 0.8)';

  // --- Ref for PDF content ---
  const printRef = useRef(); // 👈 Ref to capture invoice

  // --- State for Controls ---
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [subcontractors, setSubcontractors] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [sort, setSort] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [selectedRows, setSelectedRows] = useState([]);
  const [selectedRowsCount, setSelectedRowsCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [modalPhotoUrl, setModalPhotoUrl] = useState('');
  const [invoiceData, setInvoiceData] = useState({
    customer: '',
    customerGstNumber: null,
    customerEmail: null,
    tickets: [],
    subtotal: 0,
    gst: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Deterministic invoice number based on customer + period (matches backend)
  const getInvoiceNumber = () => {
    if (!selectedCustomerId || !startDate || !endDate) return '';
    const dateHash = (startDate + endDate).replace(/-/g, '').slice(-8);
    return `INV-${selectedCustomerId}-${dateHash}`;
  };

  // Initialize dates on mount
  useEffect(() => {
    const today = new Date();
    const firstDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
    const lastDayObj = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const lastDay = `${lastDayObj.getFullYear()}-${String(lastDayObj.getMonth() + 1).padStart(2, '0')}-${String(lastDayObj.getDate()).padStart(2, '0')}`;
    setStartDate(firstDay);
    setEndDate(lastDay);
  }, []);

  // Fetch customers on mount
  useEffect(() => {
    fetchCustomers();
  }, []);

  // Fetch invoice data when filters change
  useEffect(() => {
    if (selectedCustomerId && startDate && endDate) {
      fetchInvoice();
    } else {
      setInvoiceData({
        customer: '',
        customerGstNumber: null,
        customerEmail: null,
        tickets: [],
        subtotal: 0,
        gst: 0,
        total: 0,
      });
    }
  }, [selectedCustomerId, startDate, endDate]);

  // Fetch customers list (only Active customers with billing enabled)
  const fetchCustomers = async () => {
    try {
      const response = await axiosInstance.get('/admin/customers');
      if (response.data.success) {
        // Filter only Active customers with billing_enabled = true/1
        const activeCustomers = response.data.data.filter(customer => {
          // Check if customer is Active
          const isActive = customer.status === undefined || customer.status === null || customer.status === 'Active';

          // Check if billing is enabled (handle both boolean true/false and 0/1)
          const billingEnabled = customer.billing_enabled === true ||
            customer.billing_enabled === 1 ||
            customer.billing_enabled === '1' ||
            (customer.billing_enabled === undefined && isActive); // If billing_enabled doesn't exist, include if active

          // Only include if both Active AND billing enabled
          return isActive && billingEnabled;
        });
        setCustomers(activeCustomers);
        if (activeCustomers.length > 0 && !selectedCustomerId) {
          setSelectedCustomerId(activeCustomers[0].id.toString());
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
    }
  };

  // Format date to YYYY-MM-DD for API
  const formatDateForAPI = (dateString) => {
    if (!dateString) return '';
    // If already in YYYY-MM-DD format, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }
    // Convert from other formats
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  };

  // Fetch invoice data
  const fetchInvoice = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const formattedStartDate = formatDateForAPI(startDate);
      const formattedEndDate = formatDateForAPI(endDate);

      const params = new URLSearchParams({
        customerId: selectedCustomerId,
        startDate: formattedStartDate,
        endDate: formattedEndDate,
      });
      const response = await axiosInstance.get(`/admin/invoices/generate?${params.toString()}`);

      if (response.data.success) {
        setInvoiceData(response.data.data);
        setSuccess('Invoice generated successfully');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate invoice');
    } finally {
      setLoading(false);
    }
  };

  // ✅ NEW: Generate PDF from frontend (no backend needed)
  // Handle download PDF from backend API
  const handleDownloadPdf = async () => {
    if (!selectedCustomerId || !startDate || !endDate) {
      setError('Please select customer and date range before downloading');
      return;
    }

    if (invoiceData.tickets.length === 0) {
      setError('No tickets available to download');
      return;
    }

    setDownloading(true);
    setError('');

    try {
      const formattedStartDate = formatDateForAPI(startDate);
      const formattedEndDate = formatDateForAPI(endDate);

      if (!formattedStartDate || !formattedEndDate) {
        setError('Invalid date format. Please select valid dates.');
        setDownloading(false);
        return;
      }

      const params = new URLSearchParams({
        startDate: formattedStartDate,
        endDate: formattedEndDate,
      });

      console.log(`[PDF Download] Requesting PDF: /admin/invoices/download/${selectedCustomerId}?${params.toString()}`);

      const response = await axiosInstance.get(
        `/admin/invoices/download/${selectedCustomerId}?${params.toString()}`,
        {
          responseType: 'blob',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache',
          },
        }
      );

      // Check Content-Type header
      const contentType = response.headers['content-type'] || '';
      const status = response.status;
      console.log(`[PDF Download] Response Status: ${status}`);
      console.log(`[PDF Download] Response Content-Type: ${contentType}`);
      console.log(`[PDF Download] Response size: ${response.data?.size || 0} bytes`);

      // If backend returned JSON error (even with 200 status), parse and show it
      if (contentType.includes('application/json')) {
        console.error('[PDF Download] Backend returned JSON instead of PDF');
        try {
          const text = await response.data.text();
          const jsonData = JSON.parse(text);
          throw new Error(jsonData.message || 'Failed to generate PDF');
        } catch (parseErr) {
          if (parseErr.message && parseErr.message !== 'Failed to generate PDF') {
            throw parseErr;
          }
          throw new Error('Backend returned an error instead of PDF');
        }
      }

      // Check if status is not 200
      if (status !== 200) {
        const errorText = await response.data.text();
        try {
          const jsonData = JSON.parse(errorText);
          throw new Error(jsonData.message || `Server returned status ${status}`);
        } catch (parseErr) {
          throw new Error(`Server returned status ${status}: ${errorText.substring(0, 200)}`);
        }
      }

      // Validate that we received PDF data
      if (!contentType.includes('application/pdf')) {
        console.error(`[PDF Download] Unexpected Content-Type: ${contentType}`);
        // Try to read as text to see what we got
        const text = await response.data.text();
        console.error('[PDF Download] Response body (first 200 chars):', text.substring(0, 200));
        throw new Error(`Server returned unexpected content type: ${contentType}`);
      }

      // Validate blob size
      if (!response.data || response.data.size === 0) {
        throw new Error('Received empty PDF file');
      }

      // Validate PDF header (first 4 bytes should be "%PDF")
      const blobSlice = response.data.slice(0, 4);
      const headerText = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsText(blobSlice);
      });

      if (!headerText || !headerText.startsWith('%PDF')) {
        console.error('[PDF Download] Invalid PDF header:', headerText);
        // Try to read full response as text to see error message
        const fullText = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsText(response.data);
        });
        console.error('[PDF Download] Full response:', fullText);
        throw new Error('Downloaded file is not a valid PDF. It may be an error message.');
      }

      // Use the blob directly from response.data (since responseType: 'blob' is used)
      const blob = response.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Generate filename
      const customerName = invoiceData.customer || 'Customer';
      const sanitizedCustomerName = customerName.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `Invoice-${sanitizedCustomerName}-${formattedStartDate}-${formattedEndDate}.pdf`;

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();

      // Cleanup
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        link.remove();
      }, 100);

      console.log(`[PDF Download] PDF downloaded successfully: ${filename}`);
      setSuccess('PDF downloaded successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('[PDF Download] Error:', err);
      console.error('[PDF Download] Error details:', {
        message: err.message,
        response: err.response,
        status: err.response?.status,
        statusText: err.response?.statusText,
        headers: err.response?.headers,
      });

      // Handle axios errors
      if (err.response) {
        const contentType = err.response.headers?.['content-type'] || '';
        const status = err.response.status;

        // If error response is JSON, parse it
        if (contentType.includes('application/json')) {
          try {
            const jsonData = typeof err.response.data === 'string'
              ? JSON.parse(err.response.data)
              : err.response.data;
            setError(jsonData.message || `Failed to download invoice PDF (${status})`);
          } catch (parseErr) {
            setError(`Failed to download invoice PDF (${status})`);
          }
        }
        // If error response is blob (might be JSON error sent as blob)
        else if (err.response.data instanceof Blob) {
          const reader = new FileReader();
          reader.onerror = () => {
            setError(`Failed to download PDF: ${status} ${err.response.statusText || 'Unknown error'}`);
          };
          reader.onload = () => {
            try {
              const jsonData = JSON.parse(reader.result);
              setError(jsonData.message || `Failed to download invoice PDF (${status})`);
            } catch (parseErr) {
              // If it's not JSON, try to show the text content
              const text = reader.result;
              if (text && text.length > 0) {
                setError(`Server error: ${text.substring(0, 200)}`);
              } else {
                setError(`Failed to download PDF: ${status} ${err.response.statusText || 'Unknown error'}`);
              }
            }
          };
          reader.readAsText(err.response.data);
          return; // Don't set error twice
        }
        // If error response is text/plain
        else if (contentType.includes('text/plain') || contentType.includes('text/html')) {
          try {
            const text = typeof err.response.data === 'string'
              ? err.response.data
              : await err.response.data.text();
            setError(`Server error: ${text.substring(0, 200)}`);
          } catch (textErr) {
            setError(`Failed to download PDF: ${status} ${err.response.statusText || 'Unknown error'}`);
          }
        }
        // Other error types
        else {
          const errorMsg = status === 400
            ? 'Invalid request. Please check your selections and try again.'
            : status === 404
              ? 'Invoice data not found. Please verify customer and date range.'
              : status === 500
                ? 'Server error occurred. Please try again later.'
                : `Failed to download PDF: ${status} ${err.response.statusText || 'Unknown error'}`;
          setError(errorMsg);
        }
      }
      // Network or other errors
      else if (err.request) {
        setError('Network error: Unable to connect to server. Please check your connection and try again.');
      }
      // Other errors (like validation errors)
      else {
        setError(err.message || 'Failed to download invoice PDF. Please try again.');
      }
    } finally {
      setDownloading(false);
    }
  };

  // Format date for display — "20 February 2026" (no time)
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    // Parse date safely without timezone shift
    const [year, month, day] = String(dateStr).split('T')[0].split('-');
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Format today's invoice date — "20 February 2026"
  const formatInvoiceDate = () => {
    const today = new Date();
    return today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Handle send invoice email
  const handleSendEmail = async () => {
    if (!emailAddress || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!selectedCustomerId || !startDate || !endDate) {
      setError('Please select customer and date range before sending');
      return;
    }

    if (invoiceData.tickets.length === 0) {
      setError('No tickets available to send');
      return;
    }

    setSendingEmail(true);
    setError('');
    setSuccess('');

    try {
      const formattedStartDate = formatDateForAPI(startDate);
      const formattedEndDate = formatDateForAPI(endDate);

      const response = await axiosInstance.post('/admin/invoices/send', {
        customerId: selectedCustomerId,
        startDate: formattedStartDate,
        endDate: formattedEndDate,
        email: emailAddress,
      });

      if (response.data.success) {
        const invoiceNum = response.data.data?.invoiceNumber || getInvoiceNumber();
        const recipient = response.data.data?.recipientEmail || emailAddress;
        setSuccess(`✅ Invoice ${invoiceNum} sent successfully to ${recipient}`);
        setShowEmailModal(false);
        setEmailAddress('');
        setTimeout(() => setSuccess(''), 7000);
      }
    } catch (err) {
      const errData = err.response?.data;
      const errorMsg = errData?.message || 'Failed to send invoice email';
      // Show SMTP hint if it's a config issue
      const hint = errData?.hint ? `\n\n💡 ${errData.hint}` : '';
      setError(errorMsg + hint);
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <Container fluid className="p-4" style={{ backgroundColor: lightBackgroundColor }}>
      <h1 className="mb-4" style={{ color: primaryColor }}>Invoicing (Customer Reports)</h1>

      {error && <Alert variant="danger" className="mb-3" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" className="mb-3" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Row>
        {/* --- Left Column: Controls --- */}
        <Col md={5} className="mb-4">
          <Card style={{
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            borderLeft: `4px solid ${primaryColor}`,
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
          }}>
            <Card.Body>
              <Card.Title as="h5" style={{ color: primaryColor }}>Generate Invoice</Card.Title>
              <Form>
                <Form.Group className="mb-3" controlId="selectCustomer">
                  <Form.Label style={{ color: primaryColor, fontWeight: '500' }}>Select Customer</Form.Label>
                  <Form.Select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    style={{ borderColor: lightBorderColor }}
                  >
                    <option value="">Select Customer</option>
                    {customers.map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        {cust.name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Row className="g-2 mb-3">
                  <Col md={6}>
                    <Form.Group controlId="startDate">
                      <Form.Label style={{ color: primaryColor, fontWeight: '500' }}>Start Date</Form.Label>
                      <Form.Control
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        style={{ borderColor: lightBorderColor }}
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="endDate">
                      <Form.Label style={{ color: primaryColor, fontWeight: '500' }}>End Date</Form.Label>
                      <Form.Control
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        style={{ borderColor: lightBorderColor }}
                        required
                      />
                    </Form.Group>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* --- Right Column: Invoice Preview --- */}
        <Col md={7}>
          <Card className="bg-white shadow-sm" style={{
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            borderLeft: `4px solid ${primaryColor}`,
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
          }}>
            <Card.Body>
              {loading ? (
                <div className="text-center p-4">
                  <Spinner animation="border" role="status" style={{ color: primaryColor }}>
                    <span className="visually-hidden">Loading invoice...</span>
                  </Spinner>
                  <p className="mt-2">Generating invoice...</p>
                </div>
              ) : invoiceData.tickets.length > 0 ? (
                <>
                  {/* 👇 Wrap entire invoice in div with printRef */}
                  <div ref={printRef} style={{ padding: '30px', backgroundColor: '#fff', color: '#333' }}>
                    {/* --- PROFESSIONAL COMPANY HEADER --- */}
                    <div className="d-flex justify-content-between align-items-start mb-5 pb-3 border-bottom">
                      <div className="d-flex align-items-center">
                        {invoiceData.company?.company_logo && (
                          <div className="me-4">
                            <img
                              src={
                                // base64 data URL — use directly
                                invoiceData.company.company_logo.startsWith('data:')
                                  ? invoiceData.company.company_logo
                                  // http URL — use directly
                                  : invoiceData.company.company_logo.startsWith('http')
                                    ? invoiceData.company.company_logo
                                    // legacy path — prepend server base URL
                                    : `${axiosInstance.defaults.baseURL.replace('/api', '')}${invoiceData.company.company_logo}`
                              }
                              alt="Company Logo"
                              style={{ maxHeight: '80px', maxWidth: '150px', objectFit: 'contain' }}
                            />
                          </div>
                        )}
                        <div>
                          <h1 className="fw-bold mb-1" style={{ color: primaryColor, fontSize: '24px' }}>
                            {invoiceData.company?.company_name || 'Noor Trucking Inc.'}
                          </h1>
                          <div style={{ fontSize: '13px', color: '#555', lineHeight: '1.4' }}>
                            {invoiceData.company?.address && (
                              <div style={{ whiteSpace: 'pre-line', marginBottom: '5px' }}>
                                {invoiceData.company.address}
                              </div>
                            )}
                            {invoiceData.company?.phone && <div><strong>Phone:</strong> {invoiceData.company.phone}</div>}
                            {invoiceData.company?.email && <div><strong>Email:</strong> {invoiceData.company.email}</div>}
                            {invoiceData.company?.website && <div><strong>Web:</strong> {invoiceData.company.website}</div>}
                          </div>
                        </div>
                      </div>
                      <div className="text-end">
                        <h2 className="fw-bold mb-2" style={{ color: primaryColor, fontSize: '32px', letterSpacing: '2px' }}>INVOICE</h2>
                        <div style={{ fontSize: '14px' }}>
                          <div className="mb-1"><strong>Invoice #:</strong> {getInvoiceNumber()}</div>
                          <div className="mb-1"><strong>Date:</strong> {formatInvoiceDate()}</div>
                          <div><strong>GST #:</strong> 818440612RT0001</div>
                        </div>
                      </div>
                    </div>

                    {/* Customer Information Section */}
                    <div className="row mb-5">
                      <div className="col-6">
                        <h5 className="fw-bold mb-2" style={{ color: primaryColor, borderBottom: `2px solid ${primaryColor}`, display: 'inline-block', paddingRight: '20px' }}>
                          BILL TO:
                        </h5>
                        <div className="ps-1">
                          <div className="fw-bold fs-5">{invoiceData.customer}</div>
                          {invoiceData.customerEmail && <div className="text-muted small mt-1">{invoiceData.customerEmail}</div>}
                        </div>
                      </div>
                      <div className="col-6 text-end">
                        <div className="mt-4">
                          <strong>Period:</strong><br />
                          {formatDateDisplay(startDate)} to {formatDateDisplay(endDate)}
                        </div>
                      </div>
                    </div>

                    {/* Invoice Table */}
                    <Table bordered responsive style={{ fontSize: '12px', border: '1px solid #dee2e6' }}>
                      <thead style={{ backgroundColor: primaryColor, color: 'white' }}>
                        <tr>
                          <th className="py-2">Date</th>
                          <th className="py-2">Ticket #</th>
                          <th className="py-2">Truck #</th>
                          <th className="py-2">Description</th>
                          <th className="py-2">Driver</th>
                          <th className="py-2 text-end">Qty</th>
                          <th className="py-2 text-end">Rate</th>
                          <th className="py-2 text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceData.tickets.map((ticket) => (
                          <tr key={ticket.id}>
                            <td className="py-2">{formatDateDisplay(ticket.date)}</td>
                            <td className="py-2">{ticket.ticket_number}</td>
                            <td className="py-2">{ticket.truck_number || '-'}</td>
                            <td className="py-2">{ticket.equipment_type || ticket.job_type || ticket.description || '-'}</td>
                            <td className="py-2">{ticket.driver_name || '-'}</td>
                            <td className="py-2 text-end">{parseFloat(ticket.quantity || 0).toFixed(1)}</td>
                            <td className="py-2 text-end">${parseFloat(ticket.bill_rate || 0).toFixed(2)}</td>
                            <td className="py-2 text-end fw-bold">
                              ${parseFloat(ticket.total_bill || 0).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>

                    {/* Invoice Totals */}
                    <div className="row justify-content-end mt-4">
                      <div className="col-md-5">
                        <Card className="border-0 bg-light">
                          <Card.Body className="p-3">
                            <div className="d-flex justify-content-between mb-2">
                              <span>Subtotal:</span>
                              <span>${invoiceData.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
                              <div className="d-flex flex-column">
                                <span>GST (5%)</span>
                              </div>
                              <span>${invoiceData.gst.toFixed(2)}</span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center">
                              <h4 className="fw-bold mb-0" style={{ color: primaryColor }}>Total Amount:</h4>
                              <h4 className="fw-bold mb-0" style={{ color: primaryColor }}>${invoiceData.total.toFixed(2)}</h4>
                            </div>
                          </Card.Body>
                        </Card>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons (outside printRef!) */}
                  <div className="d-flex justify-content-end gap-2 mt-4">
                    <Button
                      variant="outline-primary"
                      style={{ borderColor: primaryColor, color: primaryColor }}
                      onClick={() => {
                        setEmailAddress(invoiceData.company?.email || 'info@noortruckinginc.com');
                        setShowEmailModal(true);
                      }}
                      disabled={sendingEmail}
                    >
                      <FaEnvelope className="me-2" /> Send Invoice
                    </Button>
                    <Button
                      style={{ backgroundColor: primaryColor, border: "none" }}
                      onClick={handleDownloadPdf}
                      disabled={downloading}
                    >
                      {downloading ? (
                        <>
                          <Spinner as="span" animation="border" size="sm" className="me-2" />
                          Downloading...
                        </>
                      ) : (
                        <>
                          <FaFileDownload className="me-2" /> Download PDF
                        </>
                      )}
                    </Button>
                  </div>
                </>
              ) : (
                <Alert
                  variant="info"
                  className="text-center"
                  style={{ backgroundColor: lightBackgroundColor, borderColor: lightBorderColor }}
                >
                  {selectedCustomerId && startDate && endDate
                    ? `No approved tickets found for the selected customer within the selected date range.`
                    : 'Please select a customer and date range to generate invoice.'}
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Email Modal */}
      <Modal show={showEmailModal} onHide={() => !sendingEmail && setShowEmailModal(false)} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaEnvelope className="me-2" />Send Invoice via Email</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Recipient Email Address</Form.Label>
              <Form.Control
                type="email"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="Enter email address"
                disabled={sendingEmail}
                required
              />
              <Form.Text className="text-muted">
                Default: {invoiceData.company?.email || 'info@noortruckinginc.com'}
              </Form.Text>
            </Form.Group>
            <Alert variant="info" className="mb-0" style={{ fontSize: '13px' }}>
              <strong>Invoice Details</strong><br />
              <table style={{ width: '100%', marginTop: '6px' }}>
                <tbody>
                  <tr><td>Invoice #</td><td className="text-end"><strong>{getInvoiceNumber()}</strong></td></tr>
                  <tr><td>Customer</td><td className="text-end">{invoiceData.customer}</td></tr>
                  <tr><td>Period</td><td className="text-end">{formatDateDisplay(startDate)} – {formatDateDisplay(endDate)}</td></tr>
                  <tr style={{ borderTop: '1px solid #cce5ff', paddingTop: '4px' }}>
                    <td><strong>Total Amount</strong></td>
                    <td className="text-end"><strong style={{ color: '#295b52' }}>${invoiceData.total.toFixed(2)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </Alert>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowEmailModal(false)}
            disabled={sendingEmail}
          >
            Cancel
          </Button>
          <Button
            style={{ backgroundColor: primaryColor, border: "none" }}
            onClick={handleSendEmail}
            disabled={sendingEmail || !emailAddress}
          >
            {sendingEmail ? (
              <>
                <Spinner as="span" animation="border" size="sm" className="me-2" />
                Sending...
              </>
            ) : (
              <>
                <FaEnvelope className="me-2" /> Send Invoice
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default AdminInvoice;
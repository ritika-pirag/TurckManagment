// src/components/Settlements.jsx

import React, { useState, useEffect, useRef } from 'react';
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
  Badge,
  Modal
} from 'react-bootstrap';
import { FaFileDownload, FaEnvelope } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import moment from 'moment';

const AdminSettlements = () => {
  // --- Custom Colors ---
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
  const lightBorderColor = 'rgba(94, 172, 131, 0.8)';

  // --- State ---
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [drivers, setDrivers] = useState([]);
  const [statementData, setStatementData] = useState({
    driver: { name: '', user_id_code: '' },
    tickets: [],
    totalPay: 0,
  });
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const printRef = useRef();

  // Initialize dates
  useEffect(() => {
    const today = new Date();
    const firstDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
    const lastDayObj = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const lastDay = `${lastDayObj.getFullYear()}-${String(lastDayObj.getMonth() + 1).padStart(2, '0')}-${String(lastDayObj.getDate()).padStart(2, '0')}`;
    setStartDate(firstDay);
    setEndDate(lastDay);
  }, []);

  // Fetch drivers
  useEffect(() => {
    fetchDrivers();
  }, []);

  // Fetch settlement
  useEffect(() => {
    if (selectedDriverId && startDate && endDate) {
      fetchSettlement();
    } else {
      setStatementData({ driver: { name: '', user_id_code: '' }, tickets: [], totalPay: 0 });
    }
  }, [selectedDriverId, startDate, endDate]);

  const fetchDrivers = async () => {
    try {
      const res = await axiosInstance.get('/admin/drivers');
      if (res.data.success) {
        setDrivers(res.data.data);
        if (res.data.data.length > 0 && !selectedDriverId) {
          setSelectedDriverId(res.data.data[0].id.toString());
        }
      }
    } catch (err) {
      setError('Failed to load drivers');
    }
  };

  const fetchSettlement = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        driverId: selectedDriverId,
        startDate,
        endDate,
      });
      const res = await axiosInstance.get(`/admin/settlements/generate?${params.toString()}`);
      if (res.data.success) {
        setStatementData(res.data.data);
        setSuccess('Settlement loaded successfully');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load settlement');
    } finally {
      setLoading(false);
    }
  };

  // ✅ FIXED: PDF Generation - Now uses backend API like invoice
  const handleDownloadPdf = async () => {
    if (!statementData.tickets || statementData.tickets.length === 0) {
      setError('No data to download');
      return;
    }

    if (!selectedDriverId || !startDate || !endDate) {
      setError('Please select driver and date range before downloading');
      return;
    }

    setDownloading(true);
    setError('');

    try {
      const response = await axiosInstance.get(
        `/admin/settlements/download/${selectedDriverId}`,
        {
          params: { startDate, endDate },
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

      console.log(`[Settlement Download] Response Status: ${status}`);
      console.log(`[Settlement Download] Response Content-Type: ${contentType}`);
      console.log(`[Settlement Download] Response size: ${response.data?.size || 0} bytes`);

      // If backend returned JSON error, parse and show it
      if (contentType.includes('application/json')) {
        const text = await response.data.text();
        const jsonData = JSON.parse(text);
        throw new Error(jsonData.message || 'Failed to generate PDF');
      }

      // Validate that we received PDF data
      if (!contentType.includes('application/pdf')) {
        throw new Error(`Server returned unexpected content type: ${contentType}`);
      }

      // Validate PDF header (first 4 bytes should be "%PDF")
      const blobSlice = response.data.slice(0, 4);
      const headerText = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsText(blobSlice);
      });

      if (!headerText || !headerText.startsWith('%PDF')) {
        console.error('[Settlement Download] Invalid PDF header:', headerText);
        throw new Error('Downloaded file is not a valid PDF.');
      }

      // Use the blob directly from response.data (since responseType: 'blob' is used)
      const blob = response.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      const driverCode = statementData.driver?.user_id_code || 'driver';
      const filename = `Settlement-${driverCode}-${startDate}-${endDate}.pdf`.replace(/\s+/g, '_');

      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();

      // Cleanup
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        link.remove();
      }, 100);

      setSuccess(`PDF saved as ${filename}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('[Settlement Download] Error:', err);
      setError(err.message || 'Failed to generate PDF. Try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailAddress || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!selectedDriverId || !startDate || !endDate) {
      setError('Please select driver and date range before sending');
      return;
    }

    setEmailing(true);
    setError('');
    setSuccess('');

    try {
      const response = await axiosInstance.post('/admin/settlements/send', {
        driverId: selectedDriverId,
        startDate,
        endDate,
        email: emailAddress,
      });

      if (response.data.success) {
        setSuccess(`✅ Settlement email sent successfully to ${emailAddress}`);
        setShowEmailModal(false);
        setEmailAddress('');
        // Add a visible pop-up for the user
        alert(`✅ Settlement email sent successfully to ${emailAddress}`);
        setTimeout(() => setSuccess(''), 7000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send settlement email');
    } finally {
      setEmailing(false);
    }
  };

  const handleEmailDriver = () => {
    // Determine default email if available
    const driver = drivers.find(d => d.id.toString() === selectedDriverId);
    setEmailAddress(driver?.email || '');
    setShowEmailModal(true);
  };

  const getCustomerInvoiceData = () => {
    const customerMap = {};
    statementData.tickets.forEach((ticket) => {
      const customer = ticket.customer_name || ticket.customer || 'Unknown Customer';
      if (!customerMap[customer]) {
        customerMap[customer] = {
          name: customer,
          tickets: [],
          subtotal: 0,
          gst: 0,
          total: 0,
        };
      }
      customerMap[customer].tickets.push(ticket);
      customerMap[customer].subtotal += parseFloat(ticket.total_bill || 0);
    });

    Object.values(customerMap).forEach((cust) => {
      cust.gst = cust.subtotal * 0.05;
      cust.total = cust.subtotal + cust.gst;
    });

    return Object.values(customerMap);
  };

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = String(dateStr).split('T')[0].split('-');
      if (parts.length !== 3) return dateStr;
      const [year, month, day] = parts;
      const date = new Date(Number(year), Number(month) - 1, Number(day));
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  const customerInvoices = getCustomerInvoiceData();

  return (
    <Container fluid className="p-4" style={{ backgroundColor: lightBackgroundColor }}>
      <h1 className="mb-4" style={{ color: primaryColor }}>Driver Settlement & Customer Billing</h1>

      {error && <Alert variant="danger" className="mb-3" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" className="mb-3" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Row>
        {/* Controls */}
        <Col md={5} className="mb-4">
          <Card style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderLeft: `4px solid ${primaryColor}`,
            boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
          }}>
            <Card.Body>
              <Card.Title as="h5" style={{ color: primaryColor }}>Generate Driver Settlement</Card.Title>
              <Form>
                <Form.Group className="mb-3" controlId="selectDriver">
                  <Form.Label style={{ color: primaryColor, fontWeight: '500' }}>Select Driver</Form.Label>
                  <Form.Select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    style={{ borderColor: lightBorderColor }}
                  >
                    <option value="">Select Driver</option>
                    {drivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name} ({driver.user_id_code})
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

        {/* Preview */}
        <Col md={7}>
          <Card className="bg-white shadow-sm" style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderLeft: `4px solid ${primaryColor}`,
            boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
          }}>
            <Card.Body>
              {loading ? (
                <div className="text-center p-4">
                  <Spinner animation="border" role="status" style={{ color: primaryColor }} />
                  <p className="mt-2">Loading settlement...</p>
                </div>
              ) : customerInvoices.length > 0 ? (
                <div ref={printRef}>
                  {/* Hidden style for PDF (won't affect screen) */}
                  <div style={{ padding: '20px', backgroundColor: '#fff', fontFamily: 'Arial, sans-serif' }}>
                    {/* Driver Info */}
                    <div className="mb-4 p-3 bg-light rounded">
                      <h4 className="mb-2" style={{ color: primaryColor, fontSize: '18px' }}>
                        Driver: {statementData.driver?.name} ({statementData.driver?.user_id_code})
                        <Badge bg={statementData.driver?.pay_mode === 'Sub-contractor' ? 'info' : 'secondary'} className="ms-2">
                          {statementData.driver?.pay_mode || 'Driver'}
                        </Badge>
                      </h4>
                      {statementData.driver?.pay_mode === 'Sub-contractor' && statementData.driver?.gst_number && (
                        <p className="mb-1" style={{ fontSize: '14px' }}>
                          <strong>GST #:</strong> {statementData.driver.gst_number}
                        </p>
                      )}
                      <p className="mb-0" style={{ fontSize: '14px' }}>
                        Period: {startDate} to {endDate}
                      </p>
                    </div>

                    {/* Customer-wise Invoices */}
                    {customerInvoices.map((cust, idx) => (
                      <div key={cust.name} className="mb-4 bg-white p-4 shadow-sm border rounded">
                        <div className="d-flex justify-content-between border-bottom pb-3 mb-4">
                          <div>
                            <h4 className="fw-bold mb-1" style={{ color: primaryColor }}>Invoice for: {cust.name}</h4>
                          </div>
                        </div>

                        <Table size="sm" bordered>
                          <thead className="bg-light">
                            <tr>
                              <th>Date</th>
                              <th>Ticket #:</th>
                              <th>Job Type</th>
                              <th>Truck</th>
                              <th className="text-end">Qty</th>
                              <th className="text-end">Bill Rate</th>
                              <th className="text-end">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {cust.tickets.map((ticket) => (
                              <tr key={ticket.id}>
                                <td>{formatDateDisplay(ticket.date)}</td>
                                <td><Badge bg="secondary">{ticket.ticket_number || '-'}</Badge></td>
                                <td>{ticket.equipment_type || ticket.job_type || '-'}</td>
                                <td>{ticket.truck_number || '-'}</td>
                                <td className="text-end">{parseFloat(ticket.quantity || 0).toFixed(1)}</td>
                                <td className="text-end">${parseFloat(ticket.bill_rate || 0).toFixed(2)}</td>
                                <td className="text-end fw-bold">${parseFloat(ticket.total_bill || 0).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>

                        <div className="row justify-content-end mt-4">
                          <div className="col-md-6">
                            <div className="d-flex justify-content-between mb-2">
                              <span>Subtotal:</span>
                              <span>${cust.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="d-flex justify-content-between mb-2">
                              <span>Tax (5% GST):</span>
                              <span>${cust.gst.toFixed(2)}</span>
                            </div>
                            <div className="d-flex justify-content-between mb-2 fw-bold pb-2 pt-2 border-top" style={{ fontSize: '18px' }}>
                              <span>Total:</span>
                              <span>${cust.total.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="text-end mt-3 pt-3 border-top">
                      <div className="d-flex justify-content-end mb-1">
                        <span className="me-4">Total Base Pay:</span>
                        <span className="fw-bold">${(statementData.totalPay || 0).toFixed(2)}</span>
                      </div>
                      {statementData.driver?.pay_mode === 'Sub-contractor' && (
                        <div className="d-flex justify-content-end mb-2">
                          <span className="me-4">Total GST (5%):</span>
                          <span className="fw-bold">${(statementData.totalGst || 0).toFixed(2)}</span>
                        </div>
                      )}
                      <h5 className="fw-bold fs-5" style={{ color: primaryColor }}>
                        Grand Total: ${(statementData.grandTotal || statementData.totalPay || 0).toFixed(2)}
                      </h5>
                    </div>
                  </div>
                </div>
              ) : (
                <Alert
                  variant="info"
                  className="text-center"
                  style={{ backgroundColor: lightBackgroundColor, borderColor: lightBorderColor }}
                >
                  {selectedDriverId && startDate && endDate
                    ? `No tickets found for this period.`
                    : 'Select a driver and date range to generate settlement.'}
                </Alert>
              )}

              {/* Action Buttons (outside printRef) */}
              {customerInvoices.length > 0 && (
                <div className="text-end mt-4">
                  <Button
                    style={{ backgroundColor: primaryColor, border: "none" }}
                    className="me-2"
                    onClick={handleEmailDriver}
                    disabled={emailing}
                  >
                    <FaEnvelope className="me-2" /> Email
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
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Email Modal */}
      <Modal show={showEmailModal} onHide={() => !emailing && setShowEmailModal(false)} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaEnvelope className="me-2" />Send Settlement via Email</Modal.Title>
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
                disabled={emailing}
                required
              />
            </Form.Group>
            <Alert variant="info" className="mb-0" style={{ fontSize: '13px' }}>
              <strong>Settlement Details</strong><br />
              <table style={{ width: '100%', marginTop: '6px' }}>
                <tbody>
                  <tr><td>Driver</td><td className="text-end"><strong>{statementData.driver?.name}</strong></td></tr>
                  <tr><td>Period</td><td className="text-end">{startDate} – {endDate}</td></tr>
                  <tr style={{ borderTop: '1px solid #cce5ff', paddingTop: '4px' }}>
                    <td><strong>Total Pay</strong></td>
                    <td className="text-end"><strong style={{ color: '#295b52' }}>${statementData.totalPay.toFixed(2)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </Alert>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEmailModal(false)} disabled={emailing}>
            Cancel
          </Button>
          <Button
            style={{ backgroundColor: primaryColor, border: "none" }}
            onClick={handleSendEmail}
            disabled={emailing || !emailAddress}
          >
            {emailing ? (
              <>
                <Spinner as="span" animation="border" size="sm" className="me-2" />
                Sending...
              </>
            ) : (
              <>
                <FaEnvelope className="me-2" /> Send Email
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container >
  );
};

export default AdminSettlements;
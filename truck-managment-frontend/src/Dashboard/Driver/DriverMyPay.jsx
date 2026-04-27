import React, { useState, useEffect, useMemo } from 'react';
import { Container, Card, Form, Table, Alert, Pagination, Row, Col } from 'react-bootstrap';
import axiosInstance from '../../api/axiosInstance';

const DriverMyPay = () => {
  const primaryColor = "#295b52";
  const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
  const cardBg = "rgba(255, 255, 255, 0.9)";

  const today = new Date();
  const firstDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
  const lastDayObj = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const lastDay = `${lastDayObj.getFullYear()}-${String(lastDayObj.getMonth() + 1).padStart(2, '0')}-${String(lastDayObj.getDate()).padStart(2, '0')}`;

  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [availableMonths, setAvailableMonths] = useState([]);
  const [payData, setPayData] = useState({
    summary: { totalHours: 0, grossPay: 0, status: '' },
    tickets: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Fetch available months and pay history on mount
  useEffect(() => {
    fetchMonths();
  }, []);

  useEffect(() => {
    fetchPayHistory();
  }, [startDate, endDate, status, search]);

  // Handler for Month select (Quick select)
  const handleMonthChange = (e) => {
    const val = e.target.value;
    if (val) {
      const [year, month] = val.split('-');
      const s = `${year}-${month.padStart(2, '0')}-01`;
      const eDateObj = new Date(year, month, 0);
      const eDate = `${eDateObj.getFullYear()}-${String(eDateObj.getMonth() + 1).padStart(2, '0')}-${String(eDateObj.getDate()).padStart(2, '0')}`;
      setStartDate(s);
      setEndDate(eDate);
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  const fetchMonths = async () => {
    try {
      // 1. Generate full list for last 24 months as a baseline always
      const generatedMonths = [];
      const now = new Date();
      for (let i = 0; i < 24; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthVal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = d.toLocaleString('default', { month: 'long', year: 'numeric' });
        generatedMonths.push({ month_val: monthVal, month_label: monthLabel });
      }

      setAvailableMonths(generatedMonths);

      // 2. Fetch actually available months from backend
      const response = await axiosInstance.get('/driver/months');
      if (response.data.success && response.data.data.length > 0) {
        const apiMonths = response.data.data;
        const currentGenerated = generatedMonths;
        const missing = apiMonths.filter(am => !currentGenerated.some(gm => gm.month_val === am.month_val));
        if (missing.length > 0) {
          setAvailableMonths([...currentGenerated, ...missing].sort((a, b) => b.month_val.localeCompare(a.month_val)));
        }
      }
    } catch (err) {
      console.error('Failed to fetch months:', err);
    }
  };

  // Fetch pay history
  const fetchPayHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        startDate,
        endDate,
        status,
        search
      });
      const response = await axiosInstance.get(`/driver/pay?${params.toString()}`);

      if (response.data.success) {
        setPayData(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load pay history');
    } finally {
      setLoading(false);
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const parts = String(dateString).split('T')[0].split('-');
      if (parts.length !== 3) return dateString;
      const [year, month, day] = parts;
      const date = new Date(Number(year), Number(month) - 1, Number(day));
      // Format as "Apr 20" or similar
      const monthLabel = date.toLocaleString('default', { month: 'short' });
      return `${monthLabel} ${date.getDate()}`;
    } catch (e) {
      return dateString;
    }
  };

  // Pagination
  const totalPages = Math.ceil((payData.tickets?.length || 0) / itemsPerPage);
  const paginatedTickets = useMemo(() => {
    if (!payData.tickets || payData.tickets.length === 0) return [];
    const startIndex = (currentPage - 1) * itemsPerPage;
    return payData.tickets.slice(startIndex, startIndex + itemsPerPage);
  }, [payData.tickets, currentPage, itemsPerPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate, status, search]);

  return (
    <Container
      fluid
      style={{
        minHeight: "100vh",
        padding: "20px",
        backgroundColor: lightBackgroundColor
      }}
    >
      {/* Page Title */}
      <h2
        style={{
          color: primaryColor,
          marginBottom: "20px",
          fontWeight: "bold"
        }}
      >
        MY PAY HISTORY
      </h2>

      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

      {/* Month Select */}
      <Card style={{ backgroundColor: cardBg, padding: "20px", borderLeft: `5px solid ${primaryColor}` }}>
        <Card.Body>
          <Row className="g-3 mb-4 align-items-end">
            <Col md={3}>
              <Form.Group>
                <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Quick Select Month:</Form.Label>
                <Form.Select
                  value={(startDate && startDate.length >= 7) ? startDate.substring(0, 7) : ""}
                  onChange={handleMonthChange}
                  style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
                >
                  <option value="">All History...</option>
                  {availableMonths.map((m) => (
                    <option key={m.month_val} value={m.month_val}>
                      {m.month_label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group>
                <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Start Date:</Form.Label>
                <Form.Control
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
                />
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group>
                <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>End Date:</Form.Label>
                <Form.Control
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
                />
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group>
                <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Status:</Form.Label>
                <Form.Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
                >
                  <option value="All">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Search (Ticket#):</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Ticket#..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Summary */}
          {loading ? (
            <div className="text-center p-3">Loading...</div>
          ) : (
            <div
              style={{
                border: `1px solid ${primaryColor}`,
                borderRadius: "10px",
                padding: "15px",
                backgroundColor: "white"
              }}
            >
              <h5 style={{ color: primaryColor }}>SUMMARY</h5>
              <hr />

              <p style={{ fontSize: "16px" }}>
                <strong>Invoice Hours:</strong> {payData.summary?.totalHours?.toFixed(1) || 0}
              </p>
              <p style={{ fontSize: "16px" }}>
                <strong>Pay Hours:</strong> {payData.summary?.payHours?.toFixed(1) || 0}
              </p>
              <p style={{ fontSize: "16px" }}>
                <strong>Extra Hours:</strong> <span className="text-success">+{payData.summary?.extraHours?.toFixed(1) || 0}</span>
              </p>
              <p style={{ fontSize: "16px" }}>
                <strong>Base Pay:</strong> {formatCurrency(payData.summary?.grossPay || 0)}
              </p>
              {payData.summary?.payMode === 'Sub-contractor' && (
                <p style={{ fontSize: "16px" }}>
                  <strong>5% GST:</strong> {formatCurrency(payData.summary?.totalGst || 0)}
                </p>
              )}
              <h5 style={{ color: primaryColor, marginTop: '15px' }}>
                <strong>Total Net Pay:</strong> {formatCurrency(payData.summary?.netPay || payData.summary?.grossPay || 0)}
              </h5>
              <p style={{ fontSize: "14px", color: 'gray' }}>
                <strong>Status:</strong> {payData.summary?.status || 'N/A'} | <strong>Mode:</strong> <span className={`badge ${payData.summary?.payMode === 'Sub-contractor' ? 'bg-info' : 'bg-secondary'}`}>
                  {payData.summary?.payMode || 'Driver'}
                </span>
              </p>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Pay Tickets List */}
      <h4
        className="mt-4"
        style={{ color: primaryColor }}
      >
        PAY TICKETS LIST
      </h4>

      <Card style={{ backgroundColor: cardBg }}>
        <Card.Body>
          {loading ? (
            <div className="text-center p-4">Loading tickets...</div>
          ) : payData.tickets?.length > 0 ? (
            <Table bordered hover responsive>
              <thead style={{ backgroundColor: primaryColor, color: "white" }}>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Ticket#</th>
                  <th>Inv. Hours</th>
                  <th>Pay Hours</th>
                  <th>Extra</th>
                  <th>Amount</th>
                  {payData.summary?.payMode === 'Sub-contractor' && <th>GST</th>}
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {paginatedTickets.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center text-muted py-4">
                      No pay records found for the selected month.
                    </td>
                  </tr>
                ) : (
                  paginatedTickets.map((ticket, index) => {
                    const globalIndex = (currentPage - 1) * itemsPerPage + index;
                    return (
                      <tr key={globalIndex}>
                        <td>{formatDate(ticket.date)}</td>
                        <td>{ticket.customer}</td>
                        <td>{ticket.ticket_number}</td>
                        <td className="text-muted">{parseFloat(ticket.hours || 0).toFixed(1)}</td>
                        <td>{parseFloat(ticket.pay_quantity || ticket.hours || 0).toFixed(1)}</td>
                        <td className="text-success">+{parseFloat(ticket.extra_hours || 0).toFixed(1)}</td>
                        <td className="fw-bold">{formatCurrency(ticket.amount || 0)}</td>
                        {payData.summary?.payMode === 'Sub-contractor' && <td>{formatCurrency(ticket.gst_amount || 0)}</td>}
                        <td>{ticket.status}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          ) : (
            <div className="text-center p-4">
              <p>No pay records found for the selected month.</p>
            </div>
          )}

          {/* Pagination */}
          {payData.tickets?.length > itemsPerPage && (
            <div className="d-flex justify-content-center mt-4">
              <Pagination>
                <Pagination.First
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                />
                <Pagination.Prev
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                />
                {[...Array(totalPages)].map((_, idx) => {
                  const pageNum = idx + 1;
                  if (
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    (pageNum >= currentPage - 2 && pageNum <= currentPage + 2)
                  ) {
                    return (
                      <Pagination.Item
                        key={pageNum}
                        active={pageNum === currentPage}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Pagination.Item>
                    );
                  } else if (
                    pageNum === currentPage - 3 ||
                    pageNum === currentPage + 3
                  ) {
                    return <Pagination.Ellipsis key={pageNum} />;
                  }
                  return null;
                })}
                <Pagination.Next
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                />
                <Pagination.Last
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>

    </Container>
  );
};

export default DriverMyPay;

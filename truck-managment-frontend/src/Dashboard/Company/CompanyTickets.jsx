import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Table, Alert, InputGroup, Pagination, Spinner } from 'react-bootstrap';
import { FaList, FaSearch } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const CompanyTickets = () => {
  const primaryColor = '#295b52';
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    fetchTickets();
  }, []);

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket =>
      ticket.ticket_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.customer?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.driver_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [tickets, searchTerm]);

  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);
  const paginatedTickets = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTickets.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTickets, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const fetchTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/company/tickets');
      if (response.data.success) {
        setTickets(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'Approved': return 'success';
      case 'Rejected': return 'danger';
      default: return 'warning';
    }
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

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', padding: '2rem' }}>
      <Container>
        <Row className="justify-content-center">
          <Col xs={12}>
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '1.5rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              marginTop: '2rem'
            }}>
              <h2 className="mb-4" style={{ color: primaryColor, fontWeight: 600 }}>
                <FaList className="me-2" />Company Tickets
              </h2>

              {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

              <div className="mb-3">
                <InputGroup>
                  <InputGroup.Text style={{ backgroundColor: primaryColor, color: 'white' }}>
                    <FaSearch />
                  </InputGroup.Text>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by ticket number, customer, or driver..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ borderLeft: 'none' }}
                  />
                </InputGroup>
              </div>

              {loading ? (
                <div className="text-center p-4">
                  <Spinner animation="border" role="status" style={{ color: primaryColor }}>
                    <span className="visually-hidden">Loading...</span>
                  </Spinner>
                </div>
              ) : (
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Date</th>
                      <th>Ticket Number</th>
                      <th>Driver</th>
                      <th>Customer</th>
                      <th>Equipment Type</th>
                      <th>Quantity</th>
                      <th>Total Bill</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTickets.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="text-center text-muted py-4">
                          {searchTerm ? 'No tickets found matching your search.' : 'No tickets found.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedTickets.map((ticket, index) => {
                        const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                        return (
                          <tr key={ticket.id}>
                            <td>{globalIndex}</td>
                            <td>{formatDateDisplay(ticket.date)}</td>
                            <td style={{ fontWeight: 500, color: primaryColor }}>{ticket.ticket_number}</td>
                            <td>{ticket.driver_name || '-'}</td>
                            <td>{ticket.customer}</td>
                            <td>{ticket.equipment_type || ticket.job_type || '-'}</td>
                            <td>{parseFloat(ticket.quantity).toFixed(2)}</td>
                            <td>${parseFloat(ticket.total_bill).toFixed(2)}</td>
                            <td>
                              <span className={`badge bg-${getStatusBadgeColor(ticket.status)}`}>
                                {ticket.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </Table>
              )}

              {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-4">
                  <Pagination>
                    <Pagination.First onClick={() => setCurrentPage(1)} disabled={currentPage === 1} />
                    <Pagination.Prev onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1} />
                    {[...Array(totalPages)].map((_, index) => {
                      const page = index + 1;
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                        return (
                          <Pagination.Item key={page} active={page === currentPage} onClick={() => setCurrentPage(page)}>
                            {page}
                          </Pagination.Item>
                        );
                      } else if (page === currentPage - 2 || page === currentPage + 2) {
                        return <Pagination.Ellipsis key={page} />;
                      }
                      return null;
                    })}
                    <Pagination.Next onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages} />
                    <Pagination.Last onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} />
                  </Pagination>
                </div>
              )}
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default CompanyTickets;


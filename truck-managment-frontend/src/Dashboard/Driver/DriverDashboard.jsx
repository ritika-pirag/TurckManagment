import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Card, Button, Table, Pagination } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { FaUsers } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const DriverDashboard = () => {
  const navigate = useNavigate();
  const primaryColor = "#295b52";
  const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
  const cardBg = "rgba(255, 255, 255, 0.9)";

  // State for dashboard data
  const [dashboardData, setDashboardData] = useState({
    driver: { name: '', user_id_code: '' },
    weeklySnapshot: { totalHours: 0, estimatedPay: 0 },
    recentTickets: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Fetch dashboard data on component mount
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get('/driver/dashboard');

        if (response.data.success) {
          setDashboardData(response.data.data);
        } else {
          setError('Failed to load dashboard data');
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
        // Show error toast
        console.error('Dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const month = date.toLocaleString('default', { month: 'short' });
    const day = date.getDate();
    return `${month} ${day}`;
  };

  const handleNewTicket = () => {
    navigate('/driver/add-ticket');
  };

  const handleManageCustomers = () => {
    navigate('/driver/profile');
  };

  // Pagination for recent tickets
  const totalPages = Math.ceil((dashboardData.recentTickets?.length || 0) / itemsPerPage);
  const paginatedTickets = useMemo(() => {
    if (!dashboardData.recentTickets || dashboardData.recentTickets.length === 0) return [];
    const startIndex = (currentPage - 1) * itemsPerPage;
    return dashboardData.recentTickets.slice(startIndex, startIndex + itemsPerPage);
  }, [dashboardData.recentTickets, currentPage, itemsPerPage]);

  if (loading) {
    return (
      <Container fluid
        style={{
          minHeight: "100vh",
          padding: "20px",
          backgroundColor: lightBackgroundColor,
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <div>Loading dashboard...</div>
      </Container>
    );
  }

  if (error) {
    return (
      <Container fluid
        style={{
          minHeight: "100vh",
          padding: "20px",
          backgroundColor: lightBackgroundColor
        }}
      >
        <div className="alert alert-danger">{error}</div>
      </Container>
    );
  }

  return (
    <Container fluid
      style={{
        minHeight: "100vh",
        padding: "20px",
        paddingBottom: "40px",
        backgroundColor: lightBackgroundColor
      }}
    >

      {/* Top Header */}
      <div
        style={{
          width: "100%",
          backgroundColor: primaryColor,
          color: "white",
          padding: "15px 20px",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderRadius: "8px",
          fontSize: "18px"
        }}
      >
        <strong>NOOR TRUCKING INC.</strong>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span className={`badge ${dashboardData.driver?.pay_mode === 'Sub-contractor' ? 'bg-info' : 'bg-secondary'}`} style={{ fontSize: '14px' }}>
            {dashboardData.driver?.pay_mode || 'Driver'}
          </span>
          <div>User ID: <strong>{dashboardData.driver?.user_id_code || 'N/A'}</strong></div>
        </div>
      </div>

      {/* Weekly Snapshot */}
      <Card style={{ borderLeft: `5px solid ${primaryColor}`, backgroundColor: cardBg }}>
        <Card.Body>
          <h4 style={{ color: primaryColor }}>WEEKLY SNAPSHOT</h4>
          <p>This Week</p>

          <Row>
            <Col xs={12} md={6}>
              <p style={{ fontSize: "18px" }}>
                <strong>Total Hours:</strong> {dashboardData.weeklySnapshot?.totalHours?.toFixed(1) || 0}
              </p>
            </Col>
            <Col xs={12} md={6}>
              <p style={{ fontSize: "18px" }}>
                <strong>Estimated Pay:</strong> {formatCurrency(dashboardData.weeklySnapshot?.estimatedPay || 0)}
              </p>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Action Buttons */}
      <Row className="mt-4 g-3">
        <Col xs={12} md={6}>
          <Button
            onClick={handleNewTicket}
            style={{
              backgroundColor: primaryColor,
              borderColor: primaryColor,
              width: "100%",
              padding: "15px",
              fontSize: "18px",
              fontWeight: "bold"
            }}
          >
            + NEW TICKET
          </Button>
        </Col>
        <Col xs={12} md={6}>
          <Button
            onClick={handleManageCustomers}
            variant="outline-primary"
            style={{
              borderColor: primaryColor,
              color: primaryColor,
              width: "100%",
              padding: "15px",
              fontSize: "18px",
              fontWeight: "bold"
            }}
          >
            <FaUsers className="me-2" /> MANAGE CUSTOMERS
          </Button>
        </Col>
      </Row>

      {/* Recent Tickets */}
      <h4 className="mt-5" style={{ color: primaryColor }}>RECENT TICKETS</h4>

      <Card style={{ backgroundColor: cardBg }}>
        <Card.Body>
          {dashboardData.recentTickets?.length > 0 ? (
            <>
              <Table bordered hover responsive>
                <thead style={{ backgroundColor: primaryColor, color: "white" }}>
                  <tr>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Hours</th>
                    <th>Status</th>
                    <th>Ticket#</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTickets.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center text-muted py-4">
                        No tickets found on this page.
                      </td>
                    </tr>
                  ) : (
                    paginatedTickets.map((ticket, index) => {
                      const globalIndex = (currentPage - 1) * itemsPerPage + index;
                      return (
                        <tr key={globalIndex}>
                          <td>{formatDate(ticket.date)}</td>
                          <td>{ticket.customer}</td>
                          <td>{ticket.hours?.toFixed(1) || 0}</td>
                          <td>{ticket.status}</td>
                          <td>{ticket.ticket_number}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>

              {/* Pagination */}
              {dashboardData.recentTickets.length > itemsPerPage && (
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
            </>
          ) : (
            <div className="text-center py-4">
              <p>No recent tickets found.</p>
            </div>
          )}
        </Card.Body>
      </Card>

    </Container>
  );
};

export default DriverDashboard;
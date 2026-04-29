import React, { useState, useEffect, useMemo } from 'react';
import { Container, Card, Button, Form, Alert, Table, Modal, Spinner, InputGroup, Pagination } from 'react-bootstrap';
import { FaPlus, FaTrash, FaSearch } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const DriverProfile = () => {
  const primaryColor = "#295b52";
  const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
  const cardBg = "rgba(255, 255, 255, 0.9)";

  const [driverInfo, setDriverInfo] = useState({
    name: localStorage.getItem('userName') || 'Driver',
    email: localStorage.getItem('userEmail') || '',
    user_id_code: localStorage.getItem('userId') || '',
    pay_mode: 'Driver',
    phone: ''
  });

  const [myCustomers, setMyCustomers] = useState([]);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Load driver's data
  useEffect(() => {
    fetchProfile();
    loadMyCustomers();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await axiosInstance.get('/driver/profile');
      if (response.data.success) {
        setDriverInfo(response.data.data);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  // Filter and paginate customers
  const filteredCustomers = useMemo(() => {
    return myCustomers.filter(customer =>
      customer.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [myCustomers, searchTerm]);

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCustomers, currentPage, itemsPerPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const loadMyCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/driver/customers');
      if (response.data.success) {
        setMyCustomers(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableCustomers = async () => {
    try {
      const response = await axiosInstance.get('/driver/customers/available');
      if (response.data.success) {
        setAvailableCustomers(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load available customers');
    }
  };

  const handleShowAddModal = () => {
    setShowAddModal(true);
    loadAvailableCustomers();
    setSelectedCustomerId('');
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setSelectedCustomerId('');
    setError('');
  };

  const handleAddCustomer = async () => {
    if (!selectedCustomerId) {
      setError('Please select a customer');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await axiosInstance.post('/driver/customers', {
        customer_id: parseInt(selectedCustomerId)
      });

      if (response.data.success) {
        setSuccess('Customer added successfully!');
        handleCloseAddModal();
        loadMyCustomers();
        setTimeout(() => setSuccess(''), 5000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add customer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveCustomer = async (customerId) => {
    if (!window.confirm('Are you sure you want to remove this customer from your list?')) {
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await axiosInstance.delete(`/driver/customers/${customerId}`);

      if (response.data.success) {
        setSuccess('Customer removed successfully!');
        loadMyCustomers();
        setTimeout(() => setSuccess(''), 5000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove customer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container
      fluid
      style={{
        minHeight: "100vh",
        padding: "20px",
        backgroundColor: lightBackgroundColor
      }}
    >
      <h2
        style={{
          color: primaryColor,
          marginBottom: "20px",
          fontWeight: "bold"
        }}
      >
        MY PROFILE
      </h2>

      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
      {success && <Alert variant="success" className="mb-3">{success}</Alert>}

      <Card style={{ backgroundColor: cardBg, padding: "20px", borderLeft: `5px solid ${primaryColor}`, marginBottom: "20px" }}>
        <Card.Body>
          <div style={{ marginBottom: "20px" }}>
            <h5 style={{ color: primaryColor }}>Driver Information</h5>
            <hr />
            <p style={{ fontSize: "16px" }}>
              <strong>Name:</strong> {driverInfo.name}
            </p>
            <p style={{ fontSize: "16px" }}>
              <strong>Email:</strong> {driverInfo.email || 'N/A'}
            </p>
            <p style={{ fontSize: "16px" }}>
              <strong>User ID:</strong> {driverInfo.user_id_code}
            </p>
            <p style={{ fontSize: "16px" }}>
              <strong>Pay Mode:</strong>{' '}
              <span className={`badge ${driverInfo.pay_mode === 'Sub-contractor' ? 'bg-info' : 'bg-secondary'}`}>
                {driverInfo.pay_mode || 'Driver'}
              </span>
            </p>
            {driverInfo.pay_mode === 'Sub-contractor' && (
              <p style={{ fontSize: "16px" }}>
                <strong>GST Number:</strong> {driverInfo.gst_number || 'N/A'}
              </p>
            )}
            {driverInfo.phone && (
              <p style={{ fontSize: "16px" }}>
                <strong>Phone:</strong> {driverInfo.phone}
              </p>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Customer Management Section */}
      <Card style={{ backgroundColor: cardBg, padding: "20px", borderLeft: `5px solid ${primaryColor}` }}>
        <Card.Body>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: "20px" }}>
            <h5 style={{ color: primaryColor, margin: 0 }}>My Customers</h5>
            <Button
              variant="primary"
              onClick={handleShowAddModal}
              style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
            >
              <FaPlus className="me-2" /> Add Customer
            </Button>
          </div>
          <hr />

          {/* Search Bar */}
          {!loading && myCustomers.length > 0 && (
            <div className="mb-3">
              <InputGroup>
                <InputGroup.Text style={{ backgroundColor: primaryColor, color: 'white' }}>
                  <FaSearch />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search by customer name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ borderLeft: 'none' }}
                />
              </InputGroup>
              {searchTerm && (
                <div className="mt-2 text-muted" style={{ fontSize: '14px' }}>
                  Showing {filteredCustomers.length} of {myCustomers.length} customers
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="text-center p-4">
              <Spinner animation="border" />
            </div>
          ) : myCustomers.length === 0 ? (
            <p className="text-muted">No customers added yet. Click "Add Customer" to get started.</p>
          ) : (
            <>
              <Table striped bordered hover>
                <thead style={{ backgroundColor: primaryColor, color: 'white' }}>
                  <tr>
                    <th>Customer Name</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCustomers.length === 0 ? (
                    <tr>
                      <td colSpan="2" className="text-center text-muted py-4">
                        {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
                      </td>
                    </tr>
                  ) : (
                    paginatedCustomers.map(customer => (
                      <tr key={customer.id}>
                        <td>{customer.name}</td>
                        <td>
                          <Button
                            variant="link"
                            className="p-1"
                            onClick={() => handleRemoveCustomer(customer.id)}
                            title="Remove customer"
                            style={{ color: '#dc3545' }}
                            disabled={submitting}
                          >
                            <FaTrash />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>

              {/* Pagination */}
              {filteredCustomers.length > itemsPerPage && (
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
          )}
        </Card.Body>
      </Card>

      {/* Add Customer Modal */}
      <Modal show={showAddModal} onHide={handleCloseAddModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaPlus className="me-2" />Add Customer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Select Customer <span className="text-danger">*</span></Form.Label>
              <Form.Select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                required
                style={{
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23343a40' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.75rem center',
                  backgroundSize: '16px 12px',
                  paddingRight: '2.5rem',
                  cursor: 'pointer'
                }}
              >
                <option value="">Select Customer</option>
                {availableCustomers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </Form.Select>
              {availableCustomers.length === 0 && (
                <Form.Text className="text-muted">
                  No available customers to add. All customers are already in your list.
                </Form.Text>
              )}
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseAddModal}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleAddCustomer}
            disabled={submitting || !selectedCustomerId}
            style={{ backgroundColor: primaryColor }}
          >
            {submitting ? <Spinner as="span" animation="border" size="sm" /> : 'Add Customer'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default DriverProfile;

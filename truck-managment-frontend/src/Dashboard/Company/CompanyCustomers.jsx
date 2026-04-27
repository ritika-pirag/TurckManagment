import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Table, Alert, InputGroup, Pagination, Toast } from 'react-bootstrap';
import { FaPlus, FaTrash, FaEdit, FaTimes, FaSearch, FaEye, FaBuilding } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const CompanyCustomers = () => {
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
  const lightBorderColor = 'rgba(94, 172, 131, 0.8)';
  const dangerColor = '#dc3545';

  const [customers, setCustomers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [customerToEdit, setCustomerToEdit] = useState(null);
  const [customerToView, setCustomerToView] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  
  // Toast states
  const [showToast, setShowToast] = useState(false);
  const [showDeleteToast, setShowDeleteToast] = useState(false);
  const [showEditToast, setShowEditToast] = useState(false);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    default_bill_rate: '',
  });

  // Fetch customers on component mount
  useEffect(() => {
    fetchCustomers();
  }, []);

  // Filter and paginate customers
  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => 
      customer.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [customers, searchTerm]);

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCustomers, currentPage, itemsPerPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Fetch all customers
  const fetchCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/company/customers');
      if (response.data.success) {
        setCustomers(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevState => ({
      ...prevState,
      [name]: value
    }));
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  // Validate form
  const validateForm = () => {
    let newErrors = {};
    if (!formData.name) newErrors.name = 'Customer name is required.';
    if (!formData.default_bill_rate) newErrors.default_bill_rate = 'Default bill rate is required.';
    return newErrors;
  };

  // Handle form submission (Create Customer)
  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const response = await axiosInstance.post('/company/customers', {
        name: formData.name,
        default_bill_rate: parseFloat(formData.default_bill_rate),
      });
      
      if (response.data.success) {
        setShowToast(true);
        handleCloseModal();
        fetchCustomers();
        setFormData({ name: '', default_bill_rate: '' });
        setTimeout(() => setShowToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to create customer';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle edit customer
  const handleEditCustomer = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    if (!customerToEdit) return;

    setSubmitting(true);
    setErrors({});

    try {
      const response = await axiosInstance.put(`/company/customers/${customerToEdit.id}`, {
        name: formData.name,
        default_bill_rate: parseFloat(formData.default_bill_rate),
      });
      
      if (response.data.success) {
        setShowEditToast(true);
        handleCloseEditModal();
        fetchCustomers();
        setTimeout(() => setShowEditToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update customer';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle delete customer
  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;
    
    setSubmitting(true);
    
    try {
      const response = await axiosInstance.delete(`/company/customers/${customerToDelete.id}`);
      
      if (response.data.success) {
        setShowDeleteToast(true);
        handleCloseDeleteModal();
        fetchCustomers();
        setTimeout(() => setShowDeleteToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to delete customer';
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleShowViewModal = (customer) => {
    setCustomerToView(customer);
    setShowViewModal(true);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setCustomerToView(null);
  };

  const handleShowEditModal = (customer) => {
    setCustomerToEdit(customer);
    setFormData({
      name: customer.name,
      default_bill_rate: customer.default_bill_rate,
    });
    setErrors({});
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setCustomerToEdit(null);
    setFormData({ name: '', default_bill_rate: '' });
    setErrors({});
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({ name: '', default_bill_rate: '' });
    setErrors({});
  };

  const handleShowModal = () => setShowModal(true);

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setCustomerToDelete(null);
  };

  const handleShowDeleteModal = (customer) => {
    setCustomerToDelete(customer);
    setShowDeleteModal(true);
  };

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', padding: '2rem' }}>
      <Container>
        <Row className="justify-content-center">
          <Col xs={12}>
            <div className="customers-table-container" style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '1.5rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              marginTop: '2rem'
            }}>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="table-header" style={{ color: primaryColor, fontWeight: 600 }}>
                  <FaBuilding className="me-2" />Manage Customers
                </h2>
                <Button variant="primary" className="btn-add-customer" onClick={handleShowModal} style={{
                  backgroundColor: primaryColor,
                  borderColor: primaryColor,
                  padding: '0.6rem 1.5rem',
                  fontWeight: 500
                }}>
                  <FaPlus className="me-2" /> Add Customer
                </Button>
              </div>

              {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

              {/* Search Bar */}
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
                    Showing {filteredCustomers.length} of {customers.length} customers
                  </div>
                )}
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
                      <th>Customer Name</th>
                      <th>Default Bill Rate</th>
                      <th>Created At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCustomers.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-muted py-4">
                          {searchTerm ? 'No customers found matching your search.' : 'No customers found. Click "Add Customer" to add one.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedCustomers.map((customer, index) => {
                        const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                        return (
                          <tr key={customer.id}>
                            <td>{globalIndex}</td>
                            <td style={{ fontWeight: 500, color: primaryColor }}>{customer.name}</td>
                            <td>${parseFloat(customer.default_bill_rate).toFixed(2)}</td>
                            <td>{new Date(customer.created_at).toLocaleDateString()}</td>
                            <td>
                              <Button 
                                variant="link" 
                                className="p-1 me-2" 
                                onClick={() => handleShowViewModal(customer)}
                                title="View customer details"
                                style={{ color: primaryColor }}
                              >
                                <FaEye />
                              </Button>
                              <Button 
                                variant="link" 
                                className="p-1 me-2" 
                                onClick={() => handleShowEditModal(customer)}
                                title="Edit customer"
                                style={{ color: primaryColor }}
                              >
                                <FaEdit />
                              </Button>
                              <Button 
                                variant="link" 
                                className="btn-delete p-1" 
                                onClick={() => handleShowDeleteModal(customer)}
                                title="Delete customer"
                                style={{ color: dangerColor }}
                              >
                                <FaTrash />
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </Table>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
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
                    {[...Array(totalPages)].map((_, index) => {
                      const page = index + 1;
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <Pagination.Item
                            key={page}
                            active={page === currentPage}
                            onClick={() => setCurrentPage(page)}
                          >
                            {page}
                          </Pagination.Item>
                        );
                      } else if (
                        page === currentPage - 2 ||
                        page === currentPage + 2
                      ) {
                        return <Pagination.Ellipsis key={page} />;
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
            </div>
          </Col>
        </Row>
      </Container>

      {/* Add Customer Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaPlus className="me-2" /> Add New Customer
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Customer Name <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                placeholder="Enter customer name"
              />
              {errors.name && (
                <Form.Control.Feedback type="invalid">
                  {errors.name}
                </Form.Control.Feedback>
              )}
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Default Bill Rate <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                name="default_bill_rate"
                value={formData.default_bill_rate}
                onChange={handleChange}
                isInvalid={!!errors.default_bill_rate}
                placeholder="Enter default bill rate"
              />
              {errors.default_bill_rate && (
                <Form.Control.Feedback type="invalid">
                  {errors.default_bill_rate}
                </Form.Control.Feedback>
              )}
            </Form.Group>

            {errors.submit && (
              <Alert variant="danger" className="mt-3">
                {errors.submit}
              </Alert>
            )}

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button variant="secondary" onClick={handleCloseModal}>
                Cancel
              </Button>
              <Button 
                variant="primary" 
                type="submit" 
                disabled={submitting}
                style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
              >
                {submitting ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Adding...
                  </>
                ) : (
                  <>
                    <FaPlus className="me-2" /> Add Customer
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal show={showEditModal} onHide={handleCloseEditModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaEdit className="me-2" /> Edit Customer
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleEditCustomer}>
            <Form.Group className="mb-3">
              <Form.Label>Customer Name <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                placeholder="Enter customer name"
              />
              {errors.name && (
                <Form.Control.Feedback type="invalid">
                  {errors.name}
                </Form.Control.Feedback>
              )}
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Default Bill Rate <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                name="default_bill_rate"
                value={formData.default_bill_rate}
                onChange={handleChange}
                isInvalid={!!errors.default_bill_rate}
                placeholder="Enter default bill rate"
              />
              {errors.default_bill_rate && (
                <Form.Control.Feedback type="invalid">
                  {errors.default_bill_rate}
                </Form.Control.Feedback>
              )}
            </Form.Group>

            {errors.submit && (
              <Alert variant="danger" className="mt-3">
                {errors.submit}
              </Alert>
            )}

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button variant="secondary" onClick={handleCloseEditModal}>
                Cancel
              </Button>
              <Button 
                variant="primary" 
                type="submit" 
                disabled={submitting}
                style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
              >
                {submitting ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Updating...
                  </>
                ) : (
                  <>
                    <FaEdit className="me-2" /> Update Customer
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* View Customer Modal */}
      <Modal show={showViewModal} onHide={handleCloseViewModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaEye className="me-2" /> Customer Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {customerToView && (
            <div>
              <Row className="mb-3">
                <Col sm={4}><strong>Customer ID:</strong></Col>
                <Col sm={8}>{customerToView.id}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Customer Name:</strong></Col>
                <Col sm={8} style={{ color: primaryColor, fontWeight: 500 }}>{customerToView.name}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Default Bill Rate:</strong></Col>
                <Col sm={8}>${parseFloat(customerToView.default_bill_rate).toFixed(2)}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Created At:</strong></Col>
                <Col sm={8}>{new Date(customerToView.created_at).toLocaleString()}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Updated At:</strong></Col>
                <Col sm={8}>{new Date(customerToView.updated_at).toLocaleString()}</Col>
              </Row>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseViewModal}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: dangerColor, color: 'white' }}>
          <Modal.Title>
            <FaTrash className="me-2" /> Delete Customer
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {customerToDelete && (
            <div>
              <p>Are you sure you want to delete the customer <strong style={{ color: primaryColor }}>{customerToDelete.name}</strong>?</p>
              <Alert variant="warning" className="mt-3">
                <strong>Warning:</strong> This action cannot be undone.
              </Alert>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDeleteModal}>
            Cancel
          </Button>
          <Button 
            variant="danger" 
            onClick={handleDeleteCustomer}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Deleting...
              </>
            ) : (
              <>
                <FaTrash className="me-2" /> Delete Customer
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Toast Notifications */}
      <div style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        zIndex: 9999
      }}>
        <Toast show={showToast} onClose={() => setShowToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Customer added successfully!</Toast.Body>
        </Toast>

        <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Customer updated successfully!</Toast.Body>
        </Toast>

        <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Customer deleted successfully!</Toast.Body>
        </Toast>

        <Toast show={showErrorToast} onClose={() => setShowErrorToast(false)} delay={7000} autohide>
          <Toast.Header style={{ backgroundColor: dangerColor, color: 'white' }}>
            <strong className="me-auto">Error</strong>
          </Toast.Header>
          <Toast.Body>{toastMessage || 'An error occurred'}</Toast.Body>
        </Toast>
      </div>
    </div>
  );
};

export default CompanyCustomers;


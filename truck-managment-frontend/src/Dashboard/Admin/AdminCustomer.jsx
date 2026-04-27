import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Table, Alert, InputGroup, Pagination, Toast } from 'react-bootstrap';
import { FaPlus, FaTrash, FaEdit, FaTimes, FaSearch, FaEye, FaToggleOn, FaToggleOff } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const AdminCustomer = () => {
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
  const lightBorderColor = 'rgba(94, 172, 131, 0.8)';
  const dangerColor = '#dc3545';
  const warningColor = '#ffc107';

  const [customers, setCustomers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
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
    contact_person: '',
    phone: '',
    email: '',
    gst_number: '',
    billing_enabled: true,
    status: 'Active',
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
      const response = await axiosInstance.get('/admin/customers');
      if (response.data.success) {
        setCustomers(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
      // Show error toast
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
    if (!formData.contact_person) newErrors.contact_person = 'Contact person is required.';
    if (!formData.phone) newErrors.phone = 'Phone number is required.';
    if (!formData.email) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }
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
      const response = await axiosInstance.post('/admin/customers', {
        name: formData.name,
        contact_person: formData.contact_person,
        phone: formData.phone,
        email: formData.email,
        gst_number: formData.gst_number || null,
        billing_enabled: formData.billing_enabled,
        status: formData.status,
        default_bill_rate: parseFloat(formData.default_bill_rate),
      });
      
      if (response.data.success) {
        setShowToast(true);
        setSuccess('Customer created successfully!');
        handleCloseModal();
        fetchCustomers();
        setFormData({ 
          name: '', 
          contact_person: '',
          phone: '',
          email: '',
          gst_number: '',
          billing_enabled: true,
          status: 'Active',
          default_bill_rate: '' 
        });
        setTimeout(() => {
          setShowToast(false);
          setSuccess('');
        }, 5000);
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

  // Handle delete customer
  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;
    
    setSubmitting(true);
    
    try {
      const response = await axiosInstance.delete(`/admin/customers/${customerToDelete.id}`);
      
      if (response.data.success) {
        setShowDeleteToast(true);
        setSuccess('Customer deleted successfully!');
        handleCloseDeleteModal();
        fetchCustomers();
        setTimeout(() => {
          setShowDeleteToast(false);
          setSuccess('');
        }, 5000);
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

  // Handle edit customer
  const handleEditCustomer = async () => {
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const response = await axiosInstance.put(`/admin/customers/${customerToEdit.id}`, {
        name: formData.name,
        contact_person: formData.contact_person,
        phone: formData.phone,
        email: formData.email,
        gst_number: formData.gst_number || null,
        billing_enabled: formData.billing_enabled,
        status: formData.status,
        default_bill_rate: parseFloat(formData.default_bill_rate),
      });
      
      if (response.data.success) {
        setShowEditToast(true);
        setSuccess('Customer updated successfully!');
        handleCloseEditModal();
        fetchCustomers();
        setTimeout(() => {
          setShowEditToast(false);
          setSuccess('');
        }, 5000);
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

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({ 
      name: '', 
      contact_person: '',
      phone: '',
      email: '',
      billing_enabled: true,
      status: 'Active',
      default_bill_rate: '' 
    });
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

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setCustomerToEdit(null);
    setFormData({ 
      name: '', 
      contact_person: '',
      phone: '',
      email: '',
      gst_number: '',
      billing_enabled: true,
      status: 'Active',
      default_bill_rate: '' 
    });
    setErrors({});
  };

  const handleShowEditModal = (customer) => {
    setCustomerToEdit(customer);
    setFormData({
      name: customer.name || '',
      contact_person: customer.contact_person || '',
      phone: customer.phone || '',
      email: customer.email || '',
      gst_number: customer.gst_number || '',
      billing_enabled: customer.billing_enabled !== undefined ? customer.billing_enabled : true,
      status: customer.status || 'Active',
      default_bill_rate: customer.default_bill_rate || '',
    });
    setShowEditModal(true);
  };

  const handleShowViewModal = (customer) => {
    setCustomerToView(customer);
    setShowViewModal(true);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setCustomerToView(null);
  };

  // Toggle billing enabled
  const handleToggleBilling = async (customer) => {
    try {
      const response = await axiosInstance.put(`/admin/customers/${customer.id}`, {
        billing_enabled: !customer.billing_enabled,
      });
      
      if (response.data.success) {
        fetchCustomers();
        setToastMessage(`Billing ${!customer.billing_enabled ? 'enabled' : 'disabled'} successfully`);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update billing status';
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    }
  };

  // Toggle status (Active/Inactive)
  const handleToggleStatus = async (customer) => {
    try {
      const newStatus = customer.status === 'Active' ? 'Inactive' : 'Active';
      const response = await axiosInstance.put(`/admin/customers/${customer.id}`, {
        status: newStatus,
      });
      
      if (response.data.success) {
        fetchCustomers();
        setToastMessage(`Customer ${newStatus.toLowerCase()} successfully`);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update status';
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    }
  };

  return (
    <Container fluid className="p-4" style={{ backgroundColor: lightBackgroundColor }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 style={{ color: primaryColor }}>Manage Customers</h1>
        <Button 
          variant="primary" 
          onClick={handleShowModal}
          style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
        >
          <FaPlus className="me-2" /> Add Customer
        </Button>
      </div>

      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
      {success && <Alert variant="success" className="mb-3">{success}</Alert>}

      {/* Search Bar */}
      {!loading && customers.length > 0 && (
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
      )}

      {loading ? (
        <div className="text-center p-4">Loading customers...</div>
      ) : (
        <>
          <div className="table-responsive shadow-sm" style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', borderRadius: '5px' }}>
            <Table striped bordered hover>
              <thead style={{ backgroundColor: primaryColor, color: 'white' }}>
                <tr>
                  <th>Customer Name</th>
                  <th>Contact Person</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Billing</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {searchTerm ? 'No customers found matching your search.' : 'No customers found. Click "Add Customer" to add one.'}
                    </td>
                  </tr>
                ) : (
                  paginatedCustomers.map(customer => (
                    <tr key={customer.id}>
                      <td style={{ fontWeight: 500, color: primaryColor }}>{customer.name}</td>
                      <td>{customer.contact_person || '-'}</td>
                      <td>{customer.phone || '-'}</td>
                      <td>{customer.email || '-'}</td>
                      <td>
                        <Button
                          variant="link"
                          className="p-0"
                          onClick={() => handleToggleBilling(customer)}
                          title={customer.billing_enabled ? 'Disable billing' : 'Enable billing'}
                          style={{ color: customer.billing_enabled ? primaryColor : '#6c757d' }}
                        >
                          {customer.billing_enabled ? <FaToggleOn size={24} /> : <FaToggleOff size={24} />}
                        </Button>
                      </td>
                      <td>
                        <Button
                          variant="link"
                          className="p-0"
                          onClick={() => handleToggleStatus(customer)}
                          title={customer.status === 'Active' ? 'Deactivate customer' : 'Activate customer'}
                          style={{ color: customer.status === 'Active' ? primaryColor : '#6c757d' }}
                        >
                          {customer.status === 'Active' ? <FaToggleOn size={24} /> : <FaToggleOff size={24} />}
                        </Button>
                      </td>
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
                          style={{ color: warningColor }}
                        >
                          <FaEdit />
                        </Button>
                        <Button 
                          variant="link" 
                          className="p-1" 
                          onClick={() => handleShowDeleteModal(customer)}
                          title="Delete customer"
                          style={{ color: dangerColor }}
                        >
                          <FaTrash />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>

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

      {/* Add Customer Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaPlus className="me-2" />Create New Customer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Fields marked with <span className="text-danger">*</span> are required.</p>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleSubmit} noValidate>
            <Form.Group className="mb-3">
              <Form.Label>Customer / Company Name <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Aecon Construction"
                isInvalid={!!errors.name}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.name}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Contact Person <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="contact_person"
                value={formData.contact_person}
                onChange={handleChange}
                placeholder="e.g., John Doe"
                isInvalid={!!errors.contact_person}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.contact_person}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Phone <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g., +1-234-567-8900"
                isInvalid={!!errors.phone}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.phone}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Email <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g., contact@aecon.com"
                isInvalid={!!errors.email}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.email}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>GST Number</Form.Label>
              <Form.Control
                type="text"
                name="gst_number"
                value={formData.gst_number}
                onChange={handleChange}
                placeholder="e.g., 818440612RT0001"
              />
              <Form.Text className="text-muted">
                Customer GST number (optional)
              </Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Billing Enabled <span className="text-danger">*</span></Form.Label>
              <Form.Select
                name="billing_enabled"
                value={formData.billing_enabled}
                onChange={(e) => setFormData({ ...formData, billing_enabled: e.target.value === 'true' })}
                required
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Status <span className="text-danger">*</span></Form.Label>
              <Form.Select
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Default Bill Rate <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                name="default_bill_rate"
                value={formData.default_bill_rate}
                onChange={handleChange}
                placeholder="e.g., 135.00"
                step="0.01"
                min="0"
                isInvalid={!!errors.default_bill_rate}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.default_bill_rate}
              </Form.Control.Feedback>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button variant="primary" disabled={submitting} onClick={handleSubmit} style={{ backgroundColor: primaryColor }}>
            {submitting ? <Spinner as="span" animation="border" size="sm" /> : 'Create Customer'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal show={showEditModal} onHide={handleCloseEditModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: warningColor }}>
          <Modal.Title><FaEdit className="me-2" />Update Customer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Fields marked with <span className="text-danger">*</span> are required.</p>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleEditCustomer} noValidate>
            <Form.Group className="mb-3">
              <Form.Label>Customer / Company Name <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.name}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Contact Person <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="contact_person"
                value={formData.contact_person}
                onChange={handleChange}
                isInvalid={!!errors.contact_person}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.contact_person}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Phone <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                isInvalid={!!errors.phone}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.phone}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Email <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                isInvalid={!!errors.email}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.email}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>GST Number</Form.Label>
              <Form.Control
                type="text"
                name="gst_number"
                value={formData.gst_number}
                onChange={handleChange}
                placeholder="e.g., 818440612RT0001"
              />
              <Form.Text className="text-muted">
                Customer GST number (optional)
              </Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Billing Enabled <span className="text-danger">*</span></Form.Label>
              <Form.Select
                name="billing_enabled"
                value={formData.billing_enabled}
                onChange={(e) => setFormData({ ...formData, billing_enabled: e.target.value === 'true' })}
                required
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Status <span className="text-danger">*</span></Form.Label>
              <Form.Select
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Default Bill Rate <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                name="default_bill_rate"
                value={formData.default_bill_rate}
                onChange={handleChange}
                step="0.01"
                min="0"
                isInvalid={!!errors.default_bill_rate}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.default_bill_rate}
              </Form.Control.Feedback>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseEditModal}>
            Cancel
          </Button>
          <Button variant="primary" disabled={submitting} onClick={handleEditCustomer} style={{ backgroundColor: primaryColor }}>
            {submitting ? <Spinner as="span" animation="border" size="sm" /> : 'Update Customer'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: dangerColor, color: 'white' }}>
          <Modal.Title><FaTrash className="me-2" />Delete Customer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {customerToDelete && (
            <p>Are you sure you want to delete <strong>{customerToDelete.name}</strong>? This action cannot be undone.</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDeleteModal}>
            <FaTimes className="me-1" /> Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteCustomer} disabled={submitting}>
            {submitting ? <Spinner as="span" animation="border" size="sm" /> : <><FaTrash className="me-1" /> Delete</>}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* View Customer Modal */}
      <Modal show={showViewModal} onHide={handleCloseViewModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaEye className="me-2" />Customer Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {customerToView && (
            <div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Customer / Company Name:</strong>
                <p className="mt-1">{customerToView.name}</p>
              </div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Contact Person:</strong>
                <p className="mt-1">{customerToView.contact_person || '-'}</p>
              </div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Phone:</strong>
                <p className="mt-1">{customerToView.phone || '-'}</p>
              </div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Email:</strong>
                <p className="mt-1">{customerToView.email || '-'}</p>
              </div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Billing Enabled:</strong>
                <p className="mt-1">
                  <span className={`badge ${customerToView.billing_enabled ? 'bg-success' : 'bg-secondary'}`}>
                    {customerToView.billing_enabled ? 'Yes' : 'No'}
                  </span>
                </p>
              </div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Status:</strong>
                <p className="mt-1">
                  <span className={`badge ${customerToView.status === 'Active' ? 'bg-success' : 'bg-secondary'}`}>
                    {customerToView.status || 'Active'}
                  </span>
                </p>
              </div>
              <div className="mb-3">
                <strong style={{ color: primaryColor }}>Default Bill Rate:</strong>
                <p className="mt-1">${parseFloat(customerToView.default_bill_rate || 0).toFixed(2)}</p>
              </div>
              {customerToView.created_at && (
                <div className="mb-3">
                  <strong style={{ color: primaryColor }}>Created Date:</strong>
                  <p className="mt-1">{new Date(customerToView.created_at).toLocaleDateString()}</p>
                </div>
              )}
              {customerToView.updated_at && (
                <div className="mb-3">
                  <strong style={{ color: primaryColor }}>Last Updated:</strong>
                  <p className="mt-1">{new Date(customerToView.updated_at).toLocaleString()}</p>
                </div>
              )}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseViewModal}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Success Toast Notifications */}
      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 1050 }}>
        <Toast show={showToast} onClose={() => setShowToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success!</strong>
          </Toast.Header>
          <Toast.Body>
            Customer <strong>{formData.name}</strong> has been created successfully.
          </Toast.Body>
        </Toast>
        
        <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: dangerColor, color: 'white' }}>
            <strong className="me-auto">Deleted!</strong>
          </Toast.Header>
          <Toast.Body>
            Customer <strong>{customerToDelete?.name}</strong> has been deleted successfully.
          </Toast.Body>
        </Toast>
        
        <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: warningColor, color: 'black' }}>
            <strong className="me-auto">Updated!</strong>
          </Toast.Header>
          <Toast.Body>
            Customer <strong>{formData.name}</strong> has been updated successfully.
          </Toast.Body>
        </Toast>

        <Toast show={showErrorToast} onClose={() => setShowErrorToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: dangerColor, color: 'white' }}>
            <strong className="me-auto">Error!</strong>
          </Toast.Header>
          <Toast.Body>
            {toastMessage}
          </Toast.Body>
        </Toast>
      </div>
    </Container>
  );
};

export default AdminCustomer;


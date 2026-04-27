import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Toast, Table, Alert, InputGroup, Pagination } from 'react-bootstrap';
import { FaUsers, FaSearch, FaEye, FaPlus, FaEdit, FaTrash, FaPhoneAlt, FaDollarSign, FaUserPlus } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const primaryColor = '#295b52';
const dangerColor = '#dc3545';

const RequiredLabel = ({ htmlFor, children }) => (
  <Form.Label htmlFor={htmlFor}>
    {children} <span className="text-danger">*</span>
  </Form.Label>
);

const CompanyDrivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [showDeleteToast, setShowDeleteToast] = useState(false);
  const [showEditToast, setShowEditToast] = useState(false);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [driverToDelete, setDriverToDelete] = useState(null);
  const [driverToEdit, setDriverToEdit] = useState(null);
  const [driverToView, setDriverToView] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [formData, setFormData] = useState({
    user_id_code: '',
    name: '',
    phone: '',
    default_pay_rate: '',
    pin: '',
  });

  useEffect(() => {
    fetchDrivers();
  }, []);

  const filteredDrivers = useMemo(() => {
    return drivers.filter(driver => 
      driver.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      driver.user_id_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [drivers, searchTerm]);

  const totalPages = Math.ceil(filteredDrivers.length / itemsPerPage);
  const paginatedDrivers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredDrivers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredDrivers, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const fetchDrivers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/company/drivers');
      if (response.data.success) {
        setDrivers(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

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

  const validateForm = () => {
    let newErrors = {};
    if (!formData.user_id_code) newErrors.user_id_code = 'User ID is required.';
    if (!formData.name) newErrors.name = 'Driver name is required.';
    if (!formData.default_pay_rate) newErrors.default_pay_rate = 'Pay rate is required.';
    if (!formData.pin) {
      newErrors.pin = 'PIN is required.';
    } else if (formData.pin.length !== 4 || !/^\d{4}$/.test(formData.pin)) {
      newErrors.pin = 'PIN must be a 4-digit number.';
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = await axiosInstance.post('/company/drivers', formData);
      
      if (response.data.success) {
        setShowToast(true);
        handleCloseModal();
        fetchDrivers();
        setFormData({ user_id_code: '', name: '', phone: '', default_pay_rate: '', pin: '' });
        setTimeout(() => setShowToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to create driver';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditDriver = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    if (!driverToEdit) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await axiosInstance.put(`/company/drivers/${driverToEdit.id}`, formData);
      
      if (response.data.success) {
        setShowEditToast(true);
        handleCloseEditModal();
        fetchDrivers();
        setTimeout(() => setShowEditToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update driver';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteDriver = async () => {
    if (!driverToDelete) return;
    
    setIsLoading(true);
    
    try {
      const response = await axiosInstance.delete(`/company/drivers/${driverToDelete.id}`);
      
      if (response.data.success) {
        setShowDeleteToast(true);
        handleCloseDeleteModal();
        fetchDrivers();
        setTimeout(() => setShowDeleteToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to delete driver';
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowViewModal = (driver) => {
    setDriverToView(driver);
    setShowViewModal(true);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setDriverToView(null);
  };

  const handleShowEditModal = (driver) => {
    setDriverToEdit(driver);
    setFormData({
      user_id_code: driver.user_id_code,
      name: driver.name,
      phone: driver.phone || '',
      default_pay_rate: driver.default_pay_rate,
      pin: '', // Don't show PIN for security
    });
    setErrors({});
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setDriverToEdit(null);
    setFormData({ user_id_code: '', name: '', phone: '', default_pay_rate: '', pin: '' });
    setErrors({});
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({ user_id_code: '', name: '', phone: '', default_pay_rate: '', pin: '' });
    setErrors({});
  };

  const handleShowModal = () => setShowModal(true);

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setDriverToDelete(null);
  };

  const handleShowDeleteModal = (driver) => {
    setDriverToDelete(driver);
    setShowDeleteModal(true);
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
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="table-header" style={{ color: primaryColor, fontWeight: 600 }}>
                  <FaUsers className="me-2" />Company Drivers
                </h2>
                <Button variant="primary" className="btn-add-driver" onClick={handleShowModal} style={{
                  backgroundColor: primaryColor,
                  borderColor: primaryColor,
                  padding: '0.6rem 1.5rem',
                  fontWeight: 500
                }}>
                  <FaPlus className="me-2" /> Add Driver
                </Button>
              </div>

              {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

              <div className="mb-3">
                <InputGroup>
                  <InputGroup.Text style={{ backgroundColor: primaryColor, color: 'white' }}>
                    <FaSearch />
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Search by driver name or ID code..."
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
                      <th>Driver ID Code</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Default Pay Rate</th>
                      <th>Created At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedDrivers.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="text-center text-muted py-4">
                          {searchTerm ? 'No drivers found matching your search.' : 'No drivers found. Click "Add Driver" to add one.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedDrivers.map((driver, index) => {
                        const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                        return (
                          <tr key={driver.id}>
                            <td>{globalIndex}</td>
                            <td style={{ fontWeight: 500, color: primaryColor }}>{driver.user_id_code}</td>
                            <td>{driver.name}</td>
                            <td>{driver.email}</td>
                            <td>{driver.phone || '-'}</td>
                            <td>${parseFloat(driver.default_pay_rate).toFixed(2)}</td>
                            <td>{new Date(driver.created_at).toLocaleDateString()}</td>
                            <td>
                              <Button 
                                variant="link" 
                                className="p-1 me-2" 
                                onClick={() => handleShowViewModal(driver)}
                                title="View driver details"
                                style={{ color: primaryColor }}
                              >
                                <FaEye />
                              </Button>
                              <Button 
                                variant="link" 
                                className="p-1 me-2" 
                                onClick={() => handleShowEditModal(driver)}
                                title="Edit driver"
                                style={{ color: primaryColor }}
                              >
                                <FaEdit />
                              </Button>
                              <Button 
                                variant="link" 
                                className="btn-delete p-1" 
                                onClick={() => handleShowDeleteModal(driver)}
                                title="Delete driver"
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

      {/* Add Driver Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered size="lg">
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaUserPlus className="me-2" /> Add New Driver
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Row>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="user_id_code">User ID Code</RequiredLabel>
                <Form.Control
                  id="user_id_code"
                  type="text"
                  name="user_id_code"
                  value={formData.user_id_code}
                  onChange={handleChange}
                  placeholder="e.g., DRV001"
                  isInvalid={!!errors.user_id_code}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.user_id_code}
                </Form.Control.Feedback>
              </Col>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="name">Driver Name</RequiredLabel>
                <Form.Control
                  id="name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., John Doe"
                  isInvalid={!!errors.name}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.name}
                </Form.Control.Feedback>
              </Col>
            </Row>
            <Row>
              <Col md={6} className="mb-3">
                <Form.Label htmlFor="phone"><FaPhoneAlt className="me-1" /> Phone (Optional)</Form.Label>
                <Form.Control
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="e.g., 555-0102"
                />
              </Col>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="default_pay_rate"><FaDollarSign className="me-1" /> Default Pay Rate</RequiredLabel>
                <Form.Control
                  id="default_pay_rate"
                  type="number"
                  name="default_pay_rate"
                  value={formData.default_pay_rate}
                  onChange={handleChange}
                  placeholder="e.g., 25.50"
                  step="0.01"
                  min="0"
                  isInvalid={!!errors.default_pay_rate}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.default_pay_rate}
                </Form.Control.Feedback>
              </Col>
            </Row>
            <Row>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="pin">4-Digit PIN</RequiredLabel>
                <Form.Control
                  id="pin"
                  type="password"
                  name="pin"
                  value={formData.pin}
                  onChange={handleChange}
                  placeholder="e.g., 1234"
                  maxLength={4}
                  isInvalid={!!errors.pin}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.pin}
                </Form.Control.Feedback>
                <Form.Text className="text-muted">
                  PIN must be exactly 4 digits
                </Form.Text>
              </Col>
            </Row>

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
                disabled={isLoading}
                style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
              >
                {isLoading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Adding...
                  </>
                ) : (
                  <>
                    <FaPlus className="me-2" /> Add Driver
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Edit Driver Modal */}
      <Modal show={showEditModal} onHide={handleCloseEditModal} centered size="lg">
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaEdit className="me-2" /> Edit Driver
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleEditDriver}>
            <Row>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="edit-user_id_code">User ID Code</RequiredLabel>
                <Form.Control
                  id="edit-user_id_code"
                  type="text"
                  name="user_id_code"
                  value={formData.user_id_code}
                  onChange={handleChange}
                  placeholder="e.g., DRV001"
                  isInvalid={!!errors.user_id_code}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.user_id_code}
                </Form.Control.Feedback>
              </Col>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="edit-name">Driver Name</RequiredLabel>
                <Form.Control
                  id="edit-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., John Doe"
                  isInvalid={!!errors.name}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.name}
                </Form.Control.Feedback>
              </Col>
            </Row>
            <Row>
              <Col md={6} className="mb-3">
                <Form.Label htmlFor="edit-phone"><FaPhoneAlt className="me-1" /> Phone (Optional)</Form.Label>
                <Form.Control
                  id="edit-phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="e.g., 555-0102"
                />
              </Col>
              <Col md={6} className="mb-3">
                <RequiredLabel htmlFor="edit-default_pay_rate"><FaDollarSign className="me-1" /> Default Pay Rate</RequiredLabel>
                <Form.Control
                  id="edit-default_pay_rate"
                  type="number"
                  name="default_pay_rate"
                  value={formData.default_pay_rate}
                  onChange={handleChange}
                  placeholder="e.g., 25.50"
                  step="0.01"
                  min="0"
                  isInvalid={!!errors.default_pay_rate}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.default_pay_rate}
                </Form.Control.Feedback>
              </Col>
            </Row>
            <Row>
              <Col md={6} className="mb-3">
                <Form.Label htmlFor="edit-pin">4-Digit PIN (Leave blank to keep current)</Form.Label>
                <Form.Control
                  id="edit-pin"
                  type="password"
                  name="pin"
                  value={formData.pin}
                  onChange={handleChange}
                  placeholder="Enter new PIN or leave blank"
                  maxLength={4}
                  isInvalid={!!errors.pin}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.pin}
                </Form.Control.Feedback>
                <Form.Text className="text-muted">
                  Leave blank to keep current PIN, or enter new 4-digit PIN
                </Form.Text>
              </Col>
            </Row>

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
                disabled={isLoading}
                style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
              >
                {isLoading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Updating...
                  </>
                ) : (
                  <>
                    <FaEdit className="me-2" /> Update Driver
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* View Driver Modal */}
      <Modal show={showViewModal} onHide={handleCloseViewModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaEye className="me-2" /> Driver Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {driverToView && (
            <div>
              <Row className="mb-3">
                <Col sm={4}><strong>Driver ID:</strong></Col>
                <Col sm={8}>{driverToView.id}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>User ID Code:</strong></Col>
                <Col sm={8} style={{ color: primaryColor, fontWeight: 500 }}>{driverToView.user_id_code}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Name:</strong></Col>
                <Col sm={8}>{driverToView.name}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Email:</strong></Col>
                <Col sm={8}>{driverToView.email}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Phone:</strong></Col>
                <Col sm={8}>{driverToView.phone || '-'}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Default Pay Rate:</strong></Col>
                <Col sm={8}>${parseFloat(driverToView.default_pay_rate).toFixed(2)}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Created At:</strong></Col>
                <Col sm={8}>{new Date(driverToView.created_at).toLocaleString()}</Col>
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
            <FaTrash className="me-2" /> Delete Driver
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {driverToDelete && (
            <div>
              <p>Are you sure you want to delete the driver <strong style={{ color: primaryColor }}>{driverToDelete.name}</strong> ({driverToDelete.user_id_code})?</p>
              <Alert variant="warning" className="mt-3">
                <strong>Warning:</strong> This action cannot be undone. All tickets associated with this driver will also be deleted.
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
            onClick={handleDeleteDriver}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Deleting...
              </>
            ) : (
              <>
                <FaTrash className="me-2" /> Delete Driver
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
          <Toast.Body>Driver added successfully!</Toast.Body>
        </Toast>

        <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Driver updated successfully!</Toast.Body>
        </Toast>

        <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Driver deleted successfully!</Toast.Body>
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

export default CompanyDrivers;

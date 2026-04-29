import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Toast, Table, Alert, InputGroup, Pagination } from 'react-bootstrap';
import { FaUserPlus, FaDollarSign, FaPhoneAlt, FaPlus, FaTrash, FaTimes, FaEdit, FaEye, FaSearch } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

// --- Your Custom Color Scheme ---
const primaryColor = '#295b52';
const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
const lightBorderColor = 'rgba(94, 172, 131, 0.8)';
const dangerColor = '#dc3545';
const warningColor = '#ffc107';

// --- Helper Component for Required Labels ---
const RequiredLabel = ({ htmlFor, children }) => (
  <Form.Label htmlFor={htmlFor}>
    {children} <span className="text-danger">*</span>
  </Form.Label>
);

function AddDriver() {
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
    email: '',
    phone: '',
    default_pay_rate: '',
    pin: '',
    pay_mode: 'Driver',
    gst_number: '',
  });

  // Fetch drivers on component mount
  useEffect(() => {
    fetchDrivers();
  }, []);

  // Filter and paginate drivers
  const filteredDrivers = useMemo(() => {
    return drivers.filter(driver =>
      driver.user_id_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      driver.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      driver.phone?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [drivers, searchTerm]);

  const totalPages = Math.ceil(filteredDrivers.length / itemsPerPage);
  const paginatedDrivers = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredDrivers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredDrivers, currentPage, itemsPerPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Fetch all drivers
  const fetchDrivers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/admin/drivers');
      if (response.data.success) {
        setDrivers(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load drivers');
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
    // Clear error for the current field when user starts typing
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  // Function to validate the form
  const validateForm = () => {
    let newErrors = {};
    if (!formData.user_id_code) newErrors.user_id_code = 'User ID is required.';
    if (!formData.name) newErrors.name = 'Driver name is required.';
    if (!formData.email) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.default_pay_rate) newErrors.default_pay_rate = 'Pay rate is required.';
    if (!formData.pin) {
      newErrors.pin = 'PIN is required.';
    } else if (formData.pin.length !== 4 || !/^\d{4}$/.test(formData.pin)) {
      newErrors.pin = 'PIN must be a 4-digit number.';
    }

    if (formData.pay_mode === 'Sub-contractor' && !formData.gst_number) {
      newErrors.gst_number = 'GST Number is required for sub-contractors.';
    }
    return newErrors;
  };

  // Handle form submission (Create Driver)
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
      const response = await axiosInstance.post('/admin/drivers', formData);

      if (response.data.success) {
        setShowToast(true);
        handleCloseModal();
        fetchDrivers(); // Reload drivers list
        setFormData({
          user_id_code: '',
          name: '',
          email: '',
          phone: '',
          default_pay_rate: '',
          pin: '',
          pay_mode: 'Driver',
          gst_number: '',
        });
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

  // Handle delete driver
  const handleDeleteDriver = async () => {
    if (!driverToDelete) return;

    setIsLoading(true);

    try {
      const response = await axiosInstance.delete(`/admin/drivers/${driverToDelete.id}`);

      if (response.data.success) {
        setShowDeleteToast(true);
        handleCloseDeleteModal();
        fetchDrivers(); // Reload drivers list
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

  // Handle edit driver
  const handleEditDriver = async () => {
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const updateData = { ...formData };
      // Don't send PIN if it's empty (to keep current PIN)
      if (!updateData.pin) {
        delete updateData.pin;
      }

      const response = await axiosInstance.put(`/admin/drivers/${driverToEdit.id}`, updateData);

      if (response.data.success) {
        setShowEditToast(true);
        handleCloseEditModal();
        fetchDrivers(); // Reload drivers list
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

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({
      user_id_code: '',
      name: '',
      email: '',
      phone: '',
      default_pay_rate: '',
      pin: '',
      pay_mode: 'Driver',
      gst_number: '',
    });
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

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setDriverToEdit(null);
    setFormData({
      user_id_code: '',
      name: '',
      email: '',
      phone: '',
      default_pay_rate: '',
      pin: '',
      gst_number: '',
    });
    setErrors({});
  };

  const handleShowEditModal = (driver) => {
    setDriverToEdit(driver);
    setFormData({
      user_id_code: driver.user_id_code,
      name: driver.name,
      email: driver.email || '',
      phone: driver.phone || '',
      default_pay_rate: driver.default_pay_rate,
      pin: '', // Don't show PIN
      pay_mode: driver.pay_mode || 'Driver',
      gst_number: driver.gst_number || '',
    });
    setShowEditModal(true);
  };

  const handleShowViewModal = (driver) => {
    setDriverToView(driver);
    setShowViewModal(true);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setDriverToView(null);
  };

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', padding: '1rem' }}>
      <Container fluid>
        <Row className="justify-content-center">
          <Col xs={12}>
            <div className="drivers-table-container" style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '1rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              marginTop: '1rem'
            }}>
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-3 mb-md-4 gap-2">
                <h2 className="table-header mb-0" style={{ color: primaryColor, fontWeight: 600, fontSize: '1.5rem' }}>Manage Drivers</h2>
                <Button variant="primary" className="btn-add-driver" onClick={handleShowModal} style={{
                  backgroundColor: primaryColor,
                  borderColor: primaryColor,
                  padding: '0.5rem 1rem',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  minWidth: 'auto'
                }}>
                  <FaPlus className="me-2" /> Add Driver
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
                    placeholder="Search by User ID, Name, or Phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ borderLeft: 'none' }}
                  />
                </InputGroup>
                {searchTerm && (
                  <div className="mt-2 text-muted" style={{ fontSize: '14px' }}>
                    Showing {filteredDrivers.length} of {drivers.length} drivers
                  </div>
                )}
              </div>

              {loading ? (
                <div className="text-center p-4">Loading drivers...</div>
              ) : (
                <>
                  <div className="table-responsive">
                    <Table hover className="mb-0">
                      <thead>
                        <tr>
                          <th style={{ minWidth: '100px' }}>User ID</th>
                          <th style={{ minWidth: '150px' }}>Driver Name</th>
                          <th className="d-none d-md-table-cell" style={{ minWidth: '150px' }}>Email</th>
                          <th className="d-none d-md-table-cell" style={{ minWidth: '120px' }}>Phone</th>
                          <th className="d-none d-lg-table-cell" style={{ minWidth: '130px' }}>Default Pay Rate</th>
                          <th style={{ minWidth: '120px' }}>Pay Mode</th>
                          <th style={{ minWidth: '100px', width: '120px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedDrivers.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="text-center text-muted py-4">
                              {searchTerm ? 'No drivers found matching your search.' : 'No drivers found. Click "Add Driver" to add one.'}
                            </td>
                          </tr>
                        ) : (
                          paginatedDrivers.map(driver => (
                            <tr key={driver.id}>
                              <td>
                                <div className="fw-semibold" style={{ color: primaryColor }}>{driver.user_id_code}</div>
                                <div className="d-md-none small text-muted mt-1">
                                  {driver.phone && <><FaPhoneAlt className="me-1" />{driver.phone}</>}
                                </div>
                                <div className="d-lg-none small text-muted mt-1">
                                  ${parseFloat(driver.default_pay_rate || 0).toFixed(2)}
                                </div>
                              </td>
                              <td>{driver.name}</td>
                              <td className="d-none d-md-table-cell">{driver.email || '-'}</td>
                              <td className="d-none d-md-table-cell">{driver.phone || '-'}</td>
                              <td className="d-none d-lg-table-cell">${parseFloat(driver.default_pay_rate || 0).toFixed(2)}</td>
                              <td>
                                <span className={`badge ${driver.pay_mode === 'Sub-contractor' ? 'bg-info' : 'bg-secondary'}`}>
                                  {driver.pay_mode || 'Driver'}
                                </span>
                              </td>
                              <td>
                                <div className="d-flex gap-1">
                                  <Button
                                    variant="link"
                                    className="p-1"
                                    onClick={() => handleShowViewModal(driver)}
                                    title="View driver details"
                                    style={{ color: primaryColor, minWidth: '32px' }}
                                  >
                                    <FaEye />
                                  </Button>
                                  <Button
                                    variant="link"
                                    className="btn-edit p-1"
                                    onClick={() => handleShowEditModal(driver)}
                                    title="Edit driver"
                                    style={{ color: warningColor, minWidth: '32px' }}
                                  >
                                    <FaEdit />
                                  </Button>
                                  <Button
                                    variant="link"
                                    className="btn-delete p-1"
                                    onClick={() => handleShowDeleteModal(driver)}
                                    title="Delete driver"
                                    style={{ color: dangerColor, minWidth: '32px' }}
                                  >
                                    <FaTrash />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {filteredDrivers.length > itemsPerPage && (
                    <div className="d-flex justify-content-center mt-3 mt-md-4">
                      <Pagination className="flex-wrap">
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
            </div>
          </Col>
        </Row>
      </Container>

      {/* Add Driver Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered size="lg">
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaUserPlus className="me-2" />Create New Driver</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Fields marked with <span className="text-danger">*</span> are required.</p>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleSubmit} noValidate>
            <Row>
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="user_id_code">User ID</RequiredLabel>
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
              <Col xs={12} md={6} className="mb-3">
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
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="email">Email Address</RequiredLabel>
                <Form.Control
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="e.g., driver@example.com"
                  isInvalid={!!errors.email}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.email}
                </Form.Control.Feedback>
              </Col>
              <Col xs={12} md={6} className="mb-3">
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
            </Row>
            <Row>
              <Col xs={12} md={6} className="mb-3">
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
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="pin">4-Digit PIN</RequiredLabel>
                <Form.Control
                  id="pin"
                  type="password"
                  name="pin"
                  value={formData.pin}
                  onChange={handleChange}
                  placeholder="Enter 4-digit PIN"
                  maxLength={4}
                  isInvalid={!!errors.pin}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.pin}
                </Form.Control.Feedback>
                <Form.Text className="text-muted">
                  This PIN will be used by the driver to log in.
                </Form.Text>
              </Col>
              <Col xs={12} md={6} className="mb-3">
                <Form.Label htmlFor="pay_mode">Pay Mode</Form.Label>
                <Form.Select
                  id="pay_mode"
                  name="pay_mode"
                  value={formData.pay_mode}
                  onChange={handleChange}
                >
                  <option value="Driver">Company Driver</option>
                  <option value="Sub-contractor">Sub-contractor (Individual)</option>
                </Form.Select>
                <Form.Text className="text-muted">
                  Sub-contractors get automatic 5% GST on their pay.
                </Form.Text>
              </Col>
              {formData.pay_mode === 'Sub-contractor' && (
                <Col xs={12} md={6} className="mb-3">
                  <Form.Label htmlFor="gst_number">GST Number</Form.Label>
                  <Form.Control
                    id="gst_number"
                    type="text"
                    name="gst_number"
                    value={formData.gst_number}
                    onChange={handleChange}
                    placeholder="e.g., 123456789 RT0001"
                    isInvalid={!!errors.gst_number}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.gst_number}
                  </Form.Control.Feedback>
                </Col>
              )}
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading} onClick={handleSubmit} style={{ backgroundColor: primaryColor }}>
            {isLoading ? <Spinner as="span" animation="border" size="sm" /> : 'Create Driver'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Driver Modal */}
      <Modal show={showEditModal} onHide={handleCloseEditModal} centered size="lg">
        <Modal.Header closeButton style={{ backgroundColor: warningColor }}>
          <Modal.Title><FaEdit className="me-2" />Update Driver</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Fields marked with <span className="text-danger">*</span> are required.</p>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleEditDriver} noValidate>
            <Row>
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="edit_user_id_code">User ID</RequiredLabel>
                <Form.Control
                  id="edit_user_id_code"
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
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="edit_name">Driver Name</RequiredLabel>
                <Form.Control
                  id="edit_name"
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
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="edit_email">Email Address</RequiredLabel>
                <Form.Control
                  id="edit_email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="e.g., driver@example.com"
                  isInvalid={!!errors.email}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.email}
                </Form.Control.Feedback>
              </Col>
              <Col xs={12} md={6} className="mb-3">
                <Form.Label htmlFor="edit_phone"><FaPhoneAlt className="me-1" /> Phone (Optional)</Form.Label>
                <Form.Control
                  id="edit_phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="e.g., 555-0102"
                />
              </Col>
            </Row>
            <Row>
              <Col xs={12} md={6} className="mb-3">
                <RequiredLabel htmlFor="edit_default_pay_rate"><FaDollarSign className="me-1" /> Default Pay Rate</RequiredLabel>
                <Form.Control
                  id="edit_default_pay_rate"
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
              <Col xs={12} md={6} className="mb-3">
                <Form.Label htmlFor="edit_pin">4-Digit PIN</Form.Label>
                <Form.Control
                  id="edit_pin"
                  type="password"
                  name="pin"
                  value={formData.pin}
                  onChange={handleChange}
                  placeholder="Enter new 4-digit PIN or leave blank to keep current"
                  maxLength={4}
                  isInvalid={!!errors.pin}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.pin}
                </Form.Control.Feedback>
                <Form.Text className="text-muted">
                  Leave blank to keep current PIN.
                </Form.Text>
              </Col>
              <Col xs={12} md={6} className="mb-3">
                <Form.Label htmlFor="edit_pay_mode">Pay Mode</Form.Label>
                <Form.Select
                  id="edit_pay_mode"
                  name="pay_mode"
                  value={formData.pay_mode}
                  onChange={handleChange}
                >
                  <option value="Driver">Company Driver</option>
                  <option value="Sub-contractor">Sub-contractor (Individual)</option>
                </Form.Select>
              </Col>
              {formData.pay_mode === 'Sub-contractor' && (
                <Col xs={12} md={6} className="mb-3">
                  <Form.Label htmlFor="edit_gst_number">GST Number</Form.Label>
                  <Form.Control
                    id="edit_gst_number"
                    type="text"
                    name="gst_number"
                    value={formData.gst_number}
                    onChange={handleChange}
                    placeholder="e.g., 123456789 RT0001"
                    isInvalid={!!errors.gst_number}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.gst_number}
                  </Form.Control.Feedback>
                </Col>
              )}
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseEditModal}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading} onClick={handleEditDriver} style={{ backgroundColor: primaryColor }}>
            {isLoading ? <Spinner as="span" animation="border" size="sm" /> : 'Update Driver'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* View Driver Modal */}
      <Modal show={showViewModal} onHide={handleCloseViewModal} centered size="lg">
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaEye className="me-2" />Driver Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {driverToView && (
            <div>
              <Row className="mb-3">
                <Col sm={4}><strong>User ID:</strong></Col>
                <Col sm={8} style={{ color: primaryColor, fontWeight: 500 }}>
                  {driverToView.user_id_code}
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Driver Name:</strong></Col>
                <Col sm={8}>{driverToView.name}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Phone:</strong></Col>
                <Col sm={8}>{driverToView.phone || '-'}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Email:</strong></Col>
                <Col sm={8}>{driverToView.email || '-'}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Default Pay Rate:</strong></Col>
                <Col sm={8}>${parseFloat(driverToView.default_pay_rate || 0).toFixed(2)}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Pay Mode:</strong></Col>
                <Col sm={8}>
                  <span className={`badge ${driverToView.pay_mode === 'Sub-contractor' ? 'bg-info' : 'bg-secondary'}`}>
                    {driverToView.pay_mode || 'Driver'}
                  </span>
                </Col>
              </Row>
              {driverToView.pay_mode === 'Sub-contractor' && (
                <Row className="mb-3">
                  <Col sm={4}><strong>GST Number:</strong></Col>
                  <Col sm={8}>{driverToView.gst_number || '-'}</Col>
                </Row>
              )}
              <Row className="mb-3">
                <Col sm={4}><strong>Created At:</strong></Col>
                <Col sm={8}>
                  {driverToView.created_at ? new Date(driverToView.created_at).toLocaleString() : '-'}
                </Col>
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
          <Modal.Title><FaTrash className="me-2" />Delete Driver</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {driverToDelete && (
            <p>Are you sure you want to delete <strong>{driverToDelete.name}</strong> (User ID: {driverToDelete.user_id_code})? This action cannot be undone.</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDeleteModal}>
            <FaTimes className="me-1" /> Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteDriver} disabled={isLoading}>
            {isLoading ? <Spinner as="span" animation="border" size="sm" /> : <><FaTrash className="me-1" /> Delete</>}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Success Toast Notifications */}
      <div style={{ position: 'fixed', top: 20, right: 20, left: 20, zIndex: 1050 }} className="toast-container">
        <div className="d-flex flex-column gap-2" style={{ maxWidth: '400px', marginLeft: 'auto' }}>
          <Toast show={showToast} onClose={() => setShowToast(false)} delay={5000} autohide>
            <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
              <strong className="me-auto">Success!</strong>
            </Toast.Header>
            <Toast.Body>
              Driver <strong>{formData.name}</strong> (User ID: {formData.user_id_code}) has been created successfully.
            </Toast.Body>
          </Toast>

          <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
            <Toast.Header style={{ backgroundColor: dangerColor, color: 'white' }}>
              <strong className="me-auto">Deleted!</strong>
            </Toast.Header>
            <Toast.Body>
              Driver <strong>{driverToDelete?.name}</strong> (User ID: {driverToDelete?.user_id_code}) has been deleted successfully.
            </Toast.Body>
          </Toast>

          <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
            <Toast.Header style={{ backgroundColor: warningColor, color: 'black' }}>
              <strong className="me-auto">Updated!</strong>
            </Toast.Header>
            <Toast.Body>
              Driver <strong>{formData.name}</strong> (User ID: {formData.user_id_code}) has been updated successfully.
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
      </div>
    </div>
  );
}

export default AddDriver;

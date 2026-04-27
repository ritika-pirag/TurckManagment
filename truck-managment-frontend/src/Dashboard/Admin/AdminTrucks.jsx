import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Toast, Table, Alert, InputGroup, Pagination } from 'react-bootstrap';
import { FaTruck, FaPlus, FaTrash, FaTimes, FaEye, FaSearch, FaEdit, FaToggleOn, FaToggleOff } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

// --- Your Custom Color Scheme ---
const primaryColor = '#295b52';
const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
const lightBorderColor = 'rgba(94, 172, 131, 0.8)';
const dangerColor = '#dc3545';

// --- Helper Component for Required Labels ---
const RequiredLabel = ({ htmlFor, children }) => (
  <Form.Label htmlFor={htmlFor}>
    {children} <span className="text-danger">*</span>
  </Form.Label>
);

function AdminTrucks() {
  const [trucks, setTrucks] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [showEditToast, setShowEditToast] = useState(false);
  const [showDeleteToast, setShowDeleteToast] = useState(false);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [truckToDelete, setTruckToDelete] = useState(null);
  const [truckToEdit, setTruckToEdit] = useState(null);
  const [truckToView, setTruckToView] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [formData, setFormData] = useState({
    truck_number: '',
    truck_type: '',
    assigned_customer_id: '',
    status: 'Active',
    notes: '',
  });

  // Fetch trucks and customers on component mount
  useEffect(() => {
    fetchTrucks();
    fetchCustomers();
    fetchEquipmentTypes();
  }, []);

  // Fetch equipment types for dropdown
  const fetchEquipmentTypes = async () => {
    try {
      const response = await axiosInstance.get('/admin/master/equipment-types');
      if (response.data.success) {
        setEquipmentTypes(response.data.data);
      }
    } catch (err) {
      console.error('Failed to load equipment types:', err);
    }
  };

  // Fetch customers for dropdown
  const fetchCustomers = async () => {
    try {
      const response = await axiosInstance.get('/admin/customers');
      if (response.data.success) {
        setCustomers(response.data.data);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  // Filter and paginate trucks
  const filteredTrucks = useMemo(() => {
    return trucks.filter(truck =>
      truck.truck_number.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [trucks, searchTerm]);

  const totalPages = Math.ceil(filteredTrucks.length / itemsPerPage);
  const paginatedTrucks = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTrucks.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTrucks, currentPage, itemsPerPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Fetch all trucks
  const fetchTrucks = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/admin/trucks');
      if (response.data.success) {
        setTrucks(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load trucks');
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
    if (!formData.truck_number || formData.truck_number.trim() === '') {
      newErrors.truck_number = 'Truck number is required.';
    }
    if (!formData.truck_type) {
      newErrors.truck_type = 'Truck type is required.';
    }
    return newErrors;
  };

  // Handle form submission (Create Truck)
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
      const payload = {
        truck_number: formData.truck_number.trim(),
        truck_type: formData.truck_type,
        assigned_customer_id: formData.assigned_customer_id || null,
        status: formData.status,
        notes: formData.notes || null,
      };

      const response = await axiosInstance.post('/admin/trucks', payload);

      if (response.data.success) {
        setShowToast(true);
        handleCloseModal();
        fetchTrucks(); // Reload trucks list
        setFormData({
          truck_number: '',
          truck_type: '',
          assigned_customer_id: '',
          status: 'Active',
          notes: '',
        });
        setTimeout(() => setShowToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to create truck';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle delete truck
  const handleDeleteTruck = async () => {
    if (!truckToDelete) return;

    setIsLoading(true);

    try {
      const response = await axiosInstance.delete(`/admin/trucks/${truckToDelete.id}`);

      if (response.data.success) {
        setShowDeleteToast(true);
        handleCloseDeleteModal();
        fetchTrucks(); // Reload trucks list
        setTimeout(() => setShowDeleteToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to delete truck';
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowViewModal = (truck) => {
    setTruckToView(truck);
    setShowViewModal(true);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setTruckToView(null);
  };

  // Handle edit truck
  const handleEditTruck = async () => {
    if (!truckToEdit) return;

    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const payload = {
        truck_number: formData.truck_number.trim(),
        truck_type: formData.truck_type,
        assigned_customer_id: formData.assigned_customer_id || null,
        status: formData.status,
        notes: formData.notes || null,
      };

      const response = await axiosInstance.put(`/admin/trucks/${truckToEdit.id}`, payload);

      if (response.data.success) {
        setShowEditToast(true);
        handleCloseEditModal();
        fetchTrucks();
        setTimeout(() => setShowEditToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update truck';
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
      truck_number: '',
      truck_type: '',
      assigned_customer_id: '',
      status: 'Active',
      notes: '',
    });
    setErrors({});
  };

  const handleShowModal = () => setShowModal(true);

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setTruckToEdit(null);
    setFormData({
      truck_number: '',
      truck_type: '',
      assigned_customer_id: '',
      status: 'Active',
      notes: '',
    });
    setErrors({});
  };

  const handleShowEditModal = (truck) => {
    setTruckToEdit(truck);
    setFormData({
      truck_number: truck.truck_number || '',
      truck_type: truck.truck_type || '',
      assigned_customer_id: truck.assigned_customer_id || '',
      status: truck.status || 'Active',
      notes: truck.notes || '',
    });
    setShowEditModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setTruckToDelete(null);
  };

  const handleShowDeleteModal = (truck) => {
    setTruckToDelete(truck);
    setShowDeleteModal(true);
  };

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', padding: '2rem' }}>
      <Container>
        <Row className="justify-content-center">
          <Col xs={12}>
            <div className="trucks-table-container" style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '1.5rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              marginTop: '2rem'
            }}>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="table-header" style={{ color: primaryColor, fontWeight: 600 }}>
                  <FaTruck className="me-2" />Manage Trucks
                </h2>
                <Button variant="primary" className="btn-add-truck" onClick={handleShowModal} style={{
                  backgroundColor: primaryColor,
                  borderColor: primaryColor,
                  padding: '0.6rem 1.5rem',
                  fontWeight: 500
                }}>
                  <FaPlus className="me-2" /> Add Truck Number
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
                    placeholder="Search by truck number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ borderLeft: 'none' }}
                  />
                </InputGroup>
                {searchTerm && (
                  <div className="mt-2 text-muted" style={{ fontSize: '14px' }}>
                    Showing {filteredTrucks.length} of {trucks.length} trucks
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
                      <th>Truck Number</th>
                      <th>Truck Type</th>
                      <th>Assigned Customer</th>
                      <th>Status</th>
                      <th>Created At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTrucks.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center text-muted py-4">
                          {searchTerm ? 'No trucks found matching your search.' : 'No trucks found. Click "Add Truck Number" to add one.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedTrucks.map((truck, index) => {
                        const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                        const assignedCustomer = customers.find(c => c.id === truck.assigned_customer_id);
                        return (
                          <tr key={truck.id}>
                            <td>{globalIndex}</td>
                            <td style={{ fontWeight: 500, color: primaryColor }}>{truck.truck_number}</td>
                            <td>
                              <span className="badge bg-info">{truck.truck_type || '-'}</span>
                            </td>
                            <td>{assignedCustomer ? assignedCustomer.name : '-'}</td>
                            <td>
                              <span className={`badge ${truck.status === 'Active' ? 'bg-success' : 'bg-secondary'}`}>
                                {truck.status || 'Active'}
                              </span>
                            </td>
                            <td>{new Date(truck.created_at).toLocaleString([], { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                            <td>
                              <Button
                                variant="link"
                                className="p-1 me-2"
                                onClick={() => handleShowViewModal(truck)}
                                title="View truck details"
                                style={{ color: primaryColor }}
                              >
                                <FaEye />
                              </Button>
                              <Button
                                variant="link"
                                className="p-1 me-2"
                                onClick={() => handleShowEditModal(truck)}
                                title="Edit truck"
                                style={{ color: '#ffc107' }}
                              >
                                <FaEdit />
                              </Button>
                              <Button
                                variant="link"
                                className="btn-delete p-1"
                                onClick={() => handleShowDeleteModal(truck)}
                                title="Delete truck"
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
              {filteredTrucks.length > itemsPerPage && (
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
            </div>
          </Col>
        </Row>
      </Container>

      {/* Add Truck Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaTruck className="me-2" />Add New Truck Number</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Fields marked with <span className="text-danger">*</span> are required.</p>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleSubmit} noValidate>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="truck_number">Truck Number</RequiredLabel>
              <Form.Control
                id="truck_number"
                type="text"
                name="truck_number"
                value={formData.truck_number}
                onChange={handleChange}
                placeholder="e.g., TRUCK-001"
                isInvalid={!!errors.truck_number}
                autoFocus
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.truck_number}
              </Form.Control.Feedback>
              <Form.Text className="text-muted">
                Enter a unique truck number. This will be available for drivers to select when creating tickets.
              </Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="truck_type">Truck Type</RequiredLabel>
              <Form.Select
                id="truck_type"
                name="truck_type"
                value={formData.truck_type}
                onChange={handleChange}
                isInvalid={!!errors.truck_type}
                required
              >
                <option value="">Select truck type</option>
                {equipmentTypes.map(type => (
                  <option key={type.id} value={type.equipment_name}>
                    {type.equipment_name}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.truck_type}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="assigned_customer_id">Assigned Customer (Optional)</Form.Label>
              <Form.Select
                id="assigned_customer_id"
                name="assigned_customer_id"
                value={formData.assigned_customer_id}
                onChange={handleChange}
              >
                <option value="">None</option>
                {customers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="status">Status</RequiredLabel>
              <Form.Select
                id="status"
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
              <Form.Label htmlFor="notes">Notes (Optional)</Form.Label>
              <Form.Control
                id="notes"
                as="textarea"
                rows={3}
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter any remarks or notes about this truck..."
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading} onClick={handleSubmit} style={{ backgroundColor: primaryColor }}>
            {isLoading ? <Spinner as="span" animation="border" size="sm" /> : 'Add Truck'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Truck Modal */}
      <Modal show={showEditModal} onHide={handleCloseEditModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: '#ffc107' }}>
          <Modal.Title><FaEdit className="me-2" />Edit Truck</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Fields marked with <span className="text-danger">*</span> are required.</p>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleEditTruck} noValidate>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="edit_truck_number">Truck Number</RequiredLabel>
              <Form.Control
                id="edit_truck_number"
                type="text"
                name="truck_number"
                value={formData.truck_number}
                onChange={handleChange}
                isInvalid={!!errors.truck_number}
                required
              />
              <Form.Control.Feedback type="invalid">
                {errors.truck_number}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="edit_truck_type">Truck Type</RequiredLabel>
              <Form.Select
                id="edit_truck_type"
                name="truck_type"
                value={formData.truck_type}
                onChange={handleChange}
                isInvalid={!!errors.truck_type}
                required
              >
                <option value="">Select truck type</option>
                {equipmentTypes.map(type => (
                  <option key={type.id} value={type.equipment_name}>
                    {type.equipment_name}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.truck_type}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="edit_assigned_customer_id">Assigned Customer (Optional)</Form.Label>
              <Form.Select
                id="edit_assigned_customer_id"
                name="assigned_customer_id"
                value={formData.assigned_customer_id}
                onChange={handleChange}
              >
                <option value="">None</option>
                {customers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="edit_status">Status</RequiredLabel>
              <Form.Select
                id="edit_status"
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
              <Form.Label htmlFor="edit_notes">Notes (Optional)</Form.Label>
              <Form.Control
                id="edit_notes"
                as="textarea"
                rows={3}
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter any remarks or notes about this truck..."
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseEditModal}>
            Cancel
          </Button>
          <Button variant="primary" disabled={isLoading} onClick={handleEditTruck} style={{ backgroundColor: primaryColor }}>
            {isLoading ? <Spinner as="span" animation="border" size="sm" /> : 'Update Truck'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* View Truck Modal */}
      <Modal show={showViewModal} onHide={handleCloseViewModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaEye className="me-2" />Truck Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {truckToView && (
            <div>
              <Row className="mb-3">
                <Col sm={4}><strong>Truck Number:</strong></Col>
                <Col sm={8} style={{ color: primaryColor, fontWeight: 500 }}>
                  {truckToView.truck_number}
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Truck Type:</strong></Col>
                <Col sm={8}>
                  <span className="badge bg-info">{truckToView.truck_type || '-'}</span>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Assigned Customer:</strong></Col>
                <Col sm={8}>
                  {customers.find(c => c.id === truckToView.assigned_customer_id)?.name || '-'}
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Status:</strong></Col>
                <Col sm={8}>
                  <span className={`badge ${truckToView.status === 'Active' ? 'bg-success' : 'bg-secondary'}`}>
                    {truckToView.status || 'Active'}
                  </span>
                </Col>
              </Row>
              {truckToView.notes && (
                <Row className="mb-3">
                  <Col sm={4}><strong>Notes:</strong></Col>
                  <Col sm={8}>{truckToView.notes}</Col>
                </Row>
              )}
              <Row className="mb-3">
                <Col sm={4}><strong>Created At:</strong></Col>
                <Col sm={8}>
                  {new Date(truckToView.created_at).toLocaleString()}
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Updated At:</strong></Col>
                <Col sm={8}>
                  {new Date(truckToView.updated_at).toLocaleString()}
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
          <Modal.Title><FaTrash className="me-2" />Delete Truck</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {truckToDelete && (
            <p>Are you sure you want to delete truck number <strong>{truckToDelete.truck_number}</strong>? This action cannot be undone.</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDeleteModal}>
            <FaTimes className="me-1" /> Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteTruck} disabled={isLoading}>
            {isLoading ? <Spinner as="span" animation="border" size="sm" /> : <><FaTrash className="me-1" /> Delete</>}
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
            Truck number <strong>{formData.truck_number}</strong> has been added successfully.
          </Toast.Body>
        </Toast>

        <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: '#ffc107', color: 'black' }}>
            <strong className="me-auto">Updated!</strong>
          </Toast.Header>
          <Toast.Body>
            Truck number <strong>{formData.truck_number}</strong> has been updated successfully.
          </Toast.Body>
        </Toast>

        <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: dangerColor, color: 'white' }}>
            <strong className="me-auto">Deleted!</strong>
          </Toast.Header>
          <Toast.Body>
            Truck number <strong>{truckToDelete?.truck_number}</strong> has been deleted successfully.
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
  );
}

export default AdminTrucks;


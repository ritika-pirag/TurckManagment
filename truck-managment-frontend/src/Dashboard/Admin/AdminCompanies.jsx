import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Toast, Table, Alert, InputGroup, Pagination } from 'react-bootstrap';
import { FaBuilding, FaPlus, FaTrash, FaTimes, FaEye, FaSearch, FaEdit } from 'react-icons/fa';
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

function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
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
  const [companyToDelete, setCompanyToDelete] = useState(null);
  const [companyToEdit, setCompanyToEdit] = useState(null);
  const [companyToView, setCompanyToView] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [formData, setFormData] = useState({
    name: '',
  });

  // Fetch companies on component mount
  useEffect(() => {
    fetchCompanies();
  }, []);

  // Filter and paginate companies
  const filteredCompanies = useMemo(() => {
    return companies.filter(company => 
      company.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [companies, searchTerm]);

  const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);
  const paginatedCompanies = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCompanies.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCompanies, currentPage, itemsPerPage]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Fetch all companies
  const fetchCompanies = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/admin/companies');
      if (response.data.success) {
        setCompanies(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load companies');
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
    if (!formData.name || formData.name.trim() === '') {
      newErrors.name = 'Company name is required.';
    }
    return newErrors;
  };

  // Handle form submission (Create Company)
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
      const response = await axiosInstance.post('/admin/companies', formData);
      
      if (response.data.success) {
        setShowToast(true);
        handleCloseModal();
        fetchCompanies(); // Reload companies list
        setFormData({
          name: '',
        });
        setTimeout(() => setShowToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to create company';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle edit company
  const handleEditCompany = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    if (!companyToEdit) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await axiosInstance.put(`/admin/companies/${companyToEdit.id}`, formData);
      
      if (response.data.success) {
        setShowEditToast(true);
        handleCloseEditModal();
        fetchCompanies(); // Reload companies list
        setTimeout(() => setShowEditToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to update company';
      setErrors({ submit: errorMsg });
      setToastMessage(errorMsg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle delete company
  const handleDeleteCompany = async () => {
    if (!companyToDelete) return;
    
    setIsLoading(true);
    
    try {
      const response = await axiosInstance.delete(`/admin/companies/${companyToDelete.id}`);
      
      if (response.data.success) {
        setShowDeleteToast(true);
        handleCloseDeleteModal();
        fetchCompanies(); // Reload companies list
        setTimeout(() => setShowDeleteToast(false), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to delete company';
      if (err.response?.data?.details) {
        const details = err.response.data.details;
        setToastMessage(`${errorMsg} (Users: ${details.users}, Drivers: ${details.drivers}, Customers: ${details.customers}, Trucks: ${details.trucks}, Tickets: ${details.tickets})`);
      } else {
        setToastMessage(errorMsg);
      }
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowViewModal = (company) => {
    setCompanyToView(company);
    setShowViewModal(true);
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setCompanyToView(null);
  };

  const handleShowEditModal = (company) => {
    setCompanyToEdit(company);
    setFormData({
      name: company.name,
    });
    setErrors({});
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setCompanyToEdit(null);
    setFormData({
      name: '',
    });
    setErrors({});
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({
      name: '',
    });
    setErrors({});
  };

  const handleShowModal = () => setShowModal(true);

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setCompanyToDelete(null);
  };

  const handleShowDeleteModal = (company) => {
    setCompanyToDelete(company);
    setShowDeleteModal(true);
  };

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', padding: '2rem' }}>
      <Container>
        <Row className="justify-content-center">
          <Col xs={12}>
            <div className="companies-table-container" style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '1.5rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              marginTop: '2rem'
            }}>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="table-header" style={{ color: primaryColor, fontWeight: 600 }}>
                  <FaBuilding className="me-2" />Manage Companies
                </h2>
                <Button variant="primary" className="btn-add-company" onClick={handleShowModal} style={{
                  backgroundColor: primaryColor,
                  borderColor: primaryColor,
                  padding: '0.6rem 1.5rem',
                  fontWeight: 500
                }}>
                  <FaPlus className="me-2" /> Add Company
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
                    placeholder="Search by company name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ borderLeft: 'none' }}
                  />
                </InputGroup>
                {searchTerm && (
                  <div className="mt-2 text-muted" style={{ fontSize: '14px' }}>
                    Showing {filteredCompanies.length} of {companies.length} companies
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
                      <th>Company Name</th>
                      <th>Created At</th>
                      <th>Updated At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCompanies.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-muted py-4">
                          {searchTerm ? 'No companies found matching your search.' : 'No companies found. Click "Add Company" to add one.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedCompanies.map((company, index) => {
                        const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                        return (
                          <tr key={company.id}>
                            <td>{globalIndex}</td>
                            <td style={{ fontWeight: 500, color: primaryColor }}>{company.name}</td>
                            <td>{new Date(company.created_at).toLocaleDateString()}</td>
                            <td>{new Date(company.updated_at).toLocaleDateString()}</td>
                            <td>
                              <Button 
                                variant="link" 
                                className="p-1 me-2" 
                                onClick={() => handleShowViewModal(company)}
                                title="View company details"
                                style={{ color: primaryColor }}
                              >
                                <FaEye />
                              </Button>
                              <Button 
                                variant="link" 
                                className="p-1 me-2" 
                                onClick={() => handleShowEditModal(company)}
                                title="Edit company"
                                style={{ color: primaryColor }}
                              >
                                <FaEdit />
                              </Button>
                              <Button 
                                variant="link" 
                                className="btn-delete p-1" 
                                onClick={() => handleShowDeleteModal(company)}
                                title="Delete company"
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

      {/* Add Company Modal */}
      <Modal show={showModal} onHide={handleCloseModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaPlus className="me-2" /> Add New Company
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="name">Company Name</RequiredLabel>
              <Form.Control
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                placeholder="Enter company name"
                style={{
                  borderColor: errors.name ? dangerColor : lightBorderColor,
                }}
              />
              {errors.name && (
                <Form.Control.Feedback type="invalid">
                  {errors.name}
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
                    <FaPlus className="me-2" /> Add Company
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Edit Company Modal */}
      <Modal show={showEditModal} onHide={handleCloseEditModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaEdit className="me-2" /> Edit Company
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleEditCompany}>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="edit-name">Company Name</RequiredLabel>
              <Form.Control
                type="text"
                id="edit-name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                placeholder="Enter company name"
                style={{
                  borderColor: errors.name ? dangerColor : lightBorderColor,
                }}
              />
              {errors.name && (
                <Form.Control.Feedback type="invalid">
                  {errors.name}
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
                    <FaEdit className="me-2" /> Update Company
                  </>
                )}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* View Company Modal */}
      <Modal show={showViewModal} onHide={handleCloseViewModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>
            <FaEye className="me-2" /> Company Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {companyToView && (
            <div>
              <Row className="mb-3">
                <Col sm={4}><strong>Company ID:</strong></Col>
                <Col sm={8}>{companyToView.id}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Company Name:</strong></Col>
                <Col sm={8} style={{ color: primaryColor, fontWeight: 500 }}>{companyToView.name}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Created At:</strong></Col>
                <Col sm={8}>{new Date(companyToView.created_at).toLocaleString()}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><strong>Updated At:</strong></Col>
                <Col sm={8}>{new Date(companyToView.updated_at).toLocaleString()}</Col>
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
            <FaTrash className="me-2" /> Delete Company
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {companyToDelete && (
            <div>
              <p>Are you sure you want to delete the company <strong style={{ color: primaryColor }}>{companyToDelete.name}</strong>?</p>
              <Alert variant="warning" className="mt-3">
                <strong>Warning:</strong> This action cannot be undone. If the company has associated users, drivers, customers, trucks, or tickets, deletion will be prevented.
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
            onClick={handleDeleteCompany}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Deleting...
              </>
            ) : (
              <>
                <FaTrash className="me-2" /> Delete Company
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
          <Toast.Body>Company added successfully!</Toast.Body>
        </Toast>

        <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Company updated successfully!</Toast.Body>
        </Toast>

        <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success</strong>
          </Toast.Header>
          <Toast.Body>Company deleted successfully!</Toast.Body>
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
}

export default AdminCompanies;


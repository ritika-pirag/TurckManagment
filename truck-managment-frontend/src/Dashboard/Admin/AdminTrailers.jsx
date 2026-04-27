import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Form, Button, Spinner, Modal, Toast, Table, Alert, InputGroup, Pagination } from 'react-bootstrap';
import { FaTruckLoading, FaPlus, FaTrash, FaTimes, FaEdit, FaSearch } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const primaryColor = '#295b52';
const dangerColor = '#dc3545';

const RequiredLabel = ({ htmlFor, children }) => (
  <Form.Label htmlFor={htmlFor}>
    {children} <span className="text-danger">*</span>
  </Form.Label>
);

function AdminTrailers() {
  const [trailers, setTrailers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [showEditToast, setShowEditToast] = useState(false);
  const [showDeleteToast, setShowDeleteToast] = useState(false);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [trailerToDelete, setTrailerToDelete] = useState(null);
  const [trailerToEdit, setTrailerToEdit] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [formData, setFormData] = useState({
    trailer_number: '',
    trailer_type: '',
    status: 'Active',
    notes: '',
  });

  useEffect(() => {
    fetchTrailers();
  }, []);

  const filteredTrailers = useMemo(() => {
    return trailers.filter((t) =>
      (t.trailer_number || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [trailers, searchTerm]);

  const totalPages = Math.ceil(filteredTrailers.length / itemsPerPage);
  const paginatedTrailers = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTrailers.slice(start, start + itemsPerPage);
  }, [filteredTrailers, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const fetchTrailers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosInstance.get('/admin/trailers');
      if (response.data.success) {
        setTrailers(response.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load trailers');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors({ ...errors, [name]: null });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.trailer_number || formData.trailer_number.trim() === '') {
      newErrors.trailer_number = 'Trailer number is required.';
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
      await axiosInstance.post('/admin/trailers', {
        trailer_number: formData.trailer_number.trim(),
        trailer_type: formData.trailer_type || null,
        status: formData.status,
        notes: formData.notes || null,
      });
      setShowToast(true);
      handleCloseModal();
      fetchTrailers();
      setTimeout(() => setShowToast(false), 5000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create trailer';
      setErrors({ submit: msg });
      setToastMessage(msg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditTrailer = async () => {
    if (!trailerToEdit) return;
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }
    setIsLoading(true);
    setErrors({});
    try {
      await axiosInstance.put(`/admin/trailers/${trailerToEdit.id}`, {
        trailer_number: formData.trailer_number.trim(),
        trailer_type: formData.trailer_type || null,
        status: formData.status,
        notes: formData.notes || null,
      });
      setShowEditToast(true);
      handleCloseEditModal();
      fetchTrailers();
      setTimeout(() => setShowEditToast(false), 5000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update trailer';
      setErrors({ submit: msg });
      setToastMessage(msg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTrailer = async () => {
    if (!trailerToDelete) return;
    setIsLoading(true);
    try {
      await axiosInstance.delete(`/admin/trailers/${trailerToDelete.id}`);
      setShowDeleteToast(true);
      handleCloseDeleteModal();
      fetchTrailers();
      setTimeout(() => setShowDeleteToast(false), 5000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete trailer';
      setToastMessage(msg);
      setShowErrorToast(true);
      setTimeout(() => setShowErrorToast(false), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({ trailer_number: '', trailer_type: '', status: 'Active', notes: '' });
    setErrors({});
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setTrailerToEdit(null);
    setFormData({ trailer_number: '', trailer_type: '', status: 'Active', notes: '' });
    setErrors({});
  };

  const handleShowEditModal = (t) => {
    setTrailerToEdit(t);
    setFormData({
      trailer_number: t.trailer_number || '',
      trailer_type: t.trailer_type || '',
      status: t.status || 'Active',
      notes: t.notes || '',
    });
    setShowEditModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setTrailerToDelete(null);
  };

  return (
    <div className="page-wrapper" style={{ backgroundColor: '#f8f9fa', minHeight: '100vh', padding: '2rem' }}>
      <Container>
        <Row className="justify-content-center">
          <Col xs={12}>
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                padding: '1.5rem',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                marginTop: '2rem',
              }}
            >
              <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                <h2 style={{ color: primaryColor, fontWeight: 600 }}>
                  <FaTruckLoading className="me-2" />
                  Manage Trailers
                </h2>
                <Button
                  onClick={() => setShowModal(true)}
                  style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
                >
                  <FaPlus className="me-2" /> Add Trailer
                </Button>
              </div>
              <p className="text-muted small mb-3">
                Trailers you add here appear in the driver daily inspection <strong>TRAILER(S) #</strong> dropdown (Active only).
              </p>

              {error && <Alert variant="danger">{error}</Alert>}

              <InputGroup className="mb-3">
                <InputGroup.Text style={{ backgroundColor: primaryColor, color: 'white' }}>
                  <FaSearch />
                </InputGroup.Text>
                <Form.Control
                  placeholder="Search by trailer number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>

              {loading ? (
                <div className="text-center p-4">
                  <Spinner animation="border" style={{ color: primaryColor }} />
                </div>
              ) : (
                <>
                  <Table responsive hover className="align-middle">
                    <thead style={{ backgroundColor: 'rgba(41, 91, 82, 0.1)' }}>
                      <tr>
                        <th>#</th>
                        <th>Trailer number</th>
                        <th>Type</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedTrailers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center text-muted py-4">
                            No trailers yet. Add one for drivers to select on inspections.
                          </td>
                        </tr>
                      ) : (
                        paginatedTrailers.map((t, idx) => (
                          <tr key={t.id}>
                            <td>{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                            <td style={{ fontWeight: 600, color: primaryColor }}>{t.trailer_number}</td>
                            <td>{t.trailer_type || '—'}</td>
                            <td>
                              <span className={`badge ${t.status === 'Active' ? 'bg-success' : 'bg-secondary'}`}>
                                {t.status}
                              </span>
                            </td>
                            <td className="text-end">
                              <Button variant="outline-warning" size="sm" className="me-1" onClick={() => handleShowEditModal(t)}>
                                <FaEdit />
                              </Button>
                              <Button variant="outline-danger" size="sm" onClick={() => { setTrailerToDelete(t); setShowDeleteModal(true); }}>
                                <FaTrash />
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                  {totalPages > 1 && (
                    <Pagination className="justify-content-center mt-3">
                      {Array.from({ length: totalPages }, (_, i) => (
                        <Pagination.Item key={i + 1} active={currentPage === i + 1} onClick={() => setCurrentPage(i + 1)}>
                          {i + 1}
                        </Pagination.Item>
                      ))}
                    </Pagination>
                  )}
                </>
              )}
            </div>
          </Col>
        </Row>
      </Container>

      <Modal show={showModal} onHide={handleCloseModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>Add trailer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="tn">Trailer number</RequiredLabel>
              <Form.Control
                id="tn"
                name="trailer_number"
                value={formData.trailer_number}
                onChange={handleChange}
                isInvalid={!!errors.trailer_number}
              />
              <Form.Control.Feedback type="invalid">{errors.trailer_number}</Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Type (optional)</Form.Label>
              <Form.Control name="trailer_type" value={formData.trailer_type} onChange={handleChange} placeholder="e.g. Dry Van" />
            </Form.Group>
            <Form.Group className="mb-3">
              <RequiredLabel htmlFor="st">Status</RequiredLabel>
              <Form.Select id="st" name="status" value={formData.status} onChange={handleChange}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Notes</Form.Label>
              <Form.Control as="textarea" rows={2} name="notes" value={formData.notes} onChange={handleChange} />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>Close</Button>
          <Button style={{ backgroundColor: primaryColor, border: 'none' }} disabled={isLoading} onClick={handleSubmit}>
            {isLoading ? <Spinner size="sm" animation="border" /> : 'Add trailer'}
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showEditModal} onHide={handleCloseEditModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: '#ffc107' }}>
          <Modal.Title>Edit trailer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {errors.submit && <Alert variant="danger">{errors.submit}</Alert>}
          <Form.Group className="mb-3">
            <RequiredLabel>Trailer number</RequiredLabel>
            <Form.Control name="trailer_number" value={formData.trailer_number} onChange={handleChange} isInvalid={!!errors.trailer_number} />
            <Form.Control.Feedback type="invalid">{errors.trailer_number}</Form.Control.Feedback>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Type (optional)</Form.Label>
            <Form.Control name="trailer_type" value={formData.trailer_type} onChange={handleChange} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Status</Form.Label>
            <Form.Select name="status" value={formData.status} onChange={handleChange}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Notes</Form.Label>
            <Form.Control as="textarea" rows={2} name="notes" value={formData.notes} onChange={handleChange} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseEditModal}>Cancel</Button>
          <Button style={{ backgroundColor: primaryColor, border: 'none' }} disabled={isLoading} onClick={handleEditTrailer}>
            {isLoading ? <Spinner size="sm" animation="border" /> : 'Update'}
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showDeleteModal} onHide={handleCloseDeleteModal} centered>
        <Modal.Header closeButton style={{ backgroundColor: dangerColor, color: 'white' }}>
          <Modal.Title>Delete trailer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {trailerToDelete && (
            <p>
              Remove trailer <strong>{trailerToDelete.trailer_number}</strong> from the list? (Soft delete; existing reports keep history.)
            </p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDeleteModal}><FaTimes className="me-1" /> Cancel</Button>
          <Button variant="danger" disabled={isLoading} onClick={handleDeleteTrailer}>
            {isLoading ? <Spinner size="sm" animation="border" /> : <><FaTrash className="me-1" /> Delete</>}
          </Button>
        </Modal.Footer>
      </Modal>

      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 1050 }}>
        <Toast show={showToast} onClose={() => setShowToast(false)} delay={5000} autohide>
          <Toast.Header><strong className="me-auto">Success</strong></Toast.Header>
          <Toast.Body>Trailer added.</Toast.Body>
        </Toast>
        <Toast show={showEditToast} onClose={() => setShowEditToast(false)} delay={5000} autohide>
          <Toast.Header><strong className="me-auto">Updated</strong></Toast.Header>
          <Toast.Body>Trailer updated.</Toast.Body>
        </Toast>
        <Toast show={showDeleteToast} onClose={() => setShowDeleteToast(false)} delay={5000} autohide>
          <Toast.Header><strong className="me-auto">Deleted</strong></Toast.Header>
          <Toast.Body>Trailer removed from active list.</Toast.Body>
        </Toast>
        <Toast show={showErrorToast} onClose={() => setShowErrorToast(false)} delay={5000} autohide>
          <Toast.Header className="bg-danger text-white"><strong className="me-auto">Error</strong></Toast.Header>
          <Toast.Body>{toastMessage}</Toast.Body>
        </Toast>
      </div>
    </div>
  );
}

export default AdminTrailers;

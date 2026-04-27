import React, { useState, useEffect } from 'react';
import { Container, Table, Button, Modal, Form, Alert, Toast, Spinner } from 'react-bootstrap';
import { FaPlus, FaTrash } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const MasterDataSettings = () => {
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
  const dangerColor = '#dc3545';

  // Equipment Type Master State
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [showDeleteEquipmentModal, setShowDeleteEquipmentModal] = useState(false);
  const [equipmentToDelete, setEquipmentToDelete] = useState(null);
  const [equipmentFormData, setEquipmentFormData] = useState({
    equipment_name: '',
    status: 'Active'
  });

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Load equipment types
  useEffect(() => {
    fetchEquipmentTypes();
  }, []);

  // ========== EQUIPMENT TYPE MASTER ==========
  const fetchEquipmentTypes = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/admin/master/equipment-types');
      if (response.data.success) {
        setEquipmentTypes(response.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load equipment types:', err);
      setError('Failed to load equipment types');
    } finally {
      setLoading(false);
    }
  };

  const handleEquipmentSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await axiosInstance.post('/admin/master/equipment-types', equipmentFormData);
      if (response.data.success) {
        setShowToast(true);
        setToastMessage('Equipment type added successfully!');
        setShowEquipmentModal(false);
        setEquipmentFormData({ equipment_name: '', status: 'Active' });
        fetchEquipmentTypes();
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add equipment type');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEquipment = async () => {
    if (!equipmentToDelete) return;
    setSubmitting(true);
    try {
      const response = await axiosInstance.delete(`/admin/master/equipment-types/${equipmentToDelete.id}`);
      if (response.data.success) {
        setShowToast(true);
        setToastMessage('Equipment type deleted successfully!');
        setShowDeleteEquipmentModal(false);
        setEquipmentToDelete(null);
        fetchEquipmentTypes();
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete equipment type');
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <Container fluid className="p-4" style={{ backgroundColor: lightBackgroundColor }}>
      <h1 className="mb-4" style={{ color: primaryColor }}>Equipment</h1>
      
      {error && <Alert variant="danger" className="mb-3" onClose={() => setError('')} dismissible>{error}</Alert>}

      {/* EQUIPMENT TYPE MASTER */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 style={{ color: primaryColor }}>Equipment Type Master</h3>
        <Button 
          variant="primary" 
          onClick={() => setShowEquipmentModal(true)}
          style={{ backgroundColor: primaryColor }}
        >
          <FaPlus className="me-2" /> Add Equipment Type
        </Button>
      </div>
      
      {loading ? (
        <div className="text-center p-4">
          <Spinner animation="border" style={{ color: primaryColor }} />
        </div>
      ) : (
        <Table striped bordered hover responsive>
          <thead style={{ backgroundColor: primaryColor, color: 'white' }}>
            <tr>
              <th>Equipment Name</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {equipmentTypes.length === 0 ? (
              <tr>
                <td colSpan="3" className="text-center text-muted py-4">
                  No equipment types found. Click "Add Equipment Type" to add one.
                </td>
              </tr>
            ) : (
              equipmentTypes.map(equipment => (
                <tr key={equipment.id}>
                  <td style={{ fontWeight: 500 }}>{equipment.equipment_name}</td>
                  <td>
                    <span className={`badge ${equipment.status === 'Active' ? 'bg-success' : 'bg-secondary'}`}>
                      {equipment.status}
                    </span>
                  </td>
                  <td>
                    <Button
                      variant="link"
                      className="p-1"
                      onClick={() => {
                        setEquipmentToDelete(equipment);
                        setShowDeleteEquipmentModal(true);
                      }}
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
      )}

      {/* EQUIPMENT MODAL */}
      <Modal show={showEquipmentModal} onHide={() => setShowEquipmentModal(false)} centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaPlus className="me-2" />Add Equipment Type</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleEquipmentSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Equipment Name <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                value={equipmentFormData.equipment_name}
                onChange={(e) => setEquipmentFormData({ ...equipmentFormData, equipment_name: e.target.value })}
                placeholder="e.g., Tandem, Tri End Dump, Livebottom, etc."
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select
                value={equipmentFormData.status}
                onChange={(e) => setEquipmentFormData({ ...equipmentFormData, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEquipmentModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleEquipmentSubmit} disabled={submitting} style={{ backgroundColor: primaryColor }}>
            {submitting ? <Spinner size="sm" /> : 'Add Equipment Type'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* DELETE MODAL */}
      <Modal show={showDeleteEquipmentModal} onHide={() => setShowDeleteEquipmentModal(false)} centered>
        <Modal.Header closeButton style={{ backgroundColor: dangerColor, color: 'white' }}>
          <Modal.Title>Delete Equipment Type</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to delete <strong>{equipmentToDelete?.equipment_name}</strong>?
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteEquipmentModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeleteEquipment} disabled={submitting}>
            {submitting ? <Spinner size="sm" /> : 'Delete'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* TOAST */}
      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 1050 }}>
        <Toast show={showToast} onClose={() => setShowToast(false)} delay={3000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">Success!</strong>
          </Toast.Header>
          <Toast.Body>{toastMessage}</Toast.Body>
        </Toast>
      </div>
    </Container>
  );
};

export default MasterDataSettings;


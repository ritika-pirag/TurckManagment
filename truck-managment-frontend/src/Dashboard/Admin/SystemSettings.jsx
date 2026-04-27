import React, { useState, useEffect, useRef } from 'react';
import { Container, Card, Form, Button, Alert, Toast, Spinner, ProgressBar } from 'react-bootstrap';
import { FaSave, FaBuilding, FaUpload, FaTrash, FaCheckCircle } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const SystemSettings = () => {
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';

  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    company_name: 'Noor Trucking Inc.',
    company_logo: '',
    address: '',
    phone: '',
    email: '',
    website: ''
  });

  // Upload states
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/admin/system-settings');
      if (response.data.success && response.data.data) {
        setFormData({
          company_name: response.data.data.company_name || 'Noor Trucking Inc.',
          company_logo: response.data.data.company_logo || '',
          address: response.data.data.address || '',
          phone: response.data.data.phone || '',
          email: response.data.data.email || '',
          website: response.data.data.website || ''
        });
      }
    } catch (err) {
      console.error('Failed to load company settings:', err);
    } finally {
      setLoading(false);
    }
  };

  // ─── Logo upload: convert to base64 in browser (no backend route needed) ───
  const handleFileUpload = (file) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload a JPG, PNG, GIF, or WebP image.');
      return;
    }

    // Validate file size (2MB max for DB storage)
    if (file.size > 2 * 1024 * 1024) {
      setError('File too large. Maximum size is 2MB for logo upload.');
      return;
    }

    setError('');
    setUploading(true);
    setUploadProgress(10);
    setUploadSuccess(false);

    const reader = new FileReader();

    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 80) + 10;
        setUploadProgress(Math.min(pct, 95));
      }
    };

    reader.onload = (e) => {
      const base64 = e.target.result; // data:image/png;base64,iVBOR...
      setUploadProgress(100);
      setFormData(prev => ({ ...prev, company_logo: base64 }));
      setUploadSuccess(true);
      setUploading(false);
      setTimeout(() => {
        setUploadSuccess(false);
        setUploadProgress(0);
      }, 2500);
    };

    reader.onerror = () => {
      setError('Failed to read the image file. Please try another file.');
      setUploading(false);
      setUploadProgress(0);
    };

    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) handleFileUpload(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleRemoveLogo = () => {
    setFormData(prev => ({ ...prev, company_logo: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await axiosInstance.put('/admin/system-settings', formData);
      if (response.data.success) {
        setSuccess('Company profile updated successfully!');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update company settings');
    } finally {
      setSubmitting(false);
    }
  };

  // Resolve logo src — handles 3 formats:
  //   1. base64: data:image/png;base64,...  → use directly
  //   2. http URL: https://...              → use directly
  //   3. Legacy path: /uploads/logos/...    → prepend backend base URL
  const getLogoSrc = (logo) => {
    if (!logo) return null;
    if (logo.startsWith('data:') || logo.startsWith('blob:')) return logo;
    if (logo.startsWith('http')) return logo;
    // Legacy file path — prepend backend server (not frontend port)
    const backendBase = axiosInstance.defaults.baseURL.replace('/api', '');
    return `${backendBase}${logo}`;
  };

  const logoSrc = getLogoSrc(formData.company_logo);

  return (
    <Container fluid className="p-4" style={{ backgroundColor: lightBackgroundColor, minHeight: '100vh' }}>
      <h1 className="mb-4" style={{ color: primaryColor }}>System Settings</h1>

      {error && <Alert variant="danger" className="mb-3" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" className="mb-3" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Card className="shadow-sm" style={{ maxWidth: '960px', margin: 'auto', border: 'none', borderRadius: '14px', overflow: 'hidden' }}>
        <Card.Header style={{ backgroundColor: primaryColor, color: 'white', padding: '18px 28px' }}>
          <h3 className="mb-0" style={{ fontSize: '1.25rem' }}>
            <FaBuilding className="me-2" />Company Profile
          </h3>
        </Card.Header>
        <Card.Body className="p-4">
          {loading ? (
            <div className="text-center p-5">
              <Spinner animation="border" style={{ color: primaryColor }} />
              <p className="mt-3 text-muted">Loading settings...</p>
            </div>
          ) : (
            <Form onSubmit={handleSubmit}>
              <div className="row">

                {/* ---- LEFT: Basic Info ---- */}
                <div className="col-md-7 pe-md-4">
                  <Form.Group className="mb-3">
                    <Form.Label style={{ fontWeight: '600', color: primaryColor }}>
                      Company Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={formData.company_name}
                      onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                      placeholder="Enter company name"
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label style={{ fontWeight: '600', color: primaryColor }}>Address</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Enter full company address"
                    />
                  </Form.Group>

                  <div className="row">
                    <div className="col-md-6">
                      <Form.Group className="mb-3">
                        <Form.Label style={{ fontWeight: '600', color: primaryColor }}>Phone Number</Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="e.g. +1 (123) 456-7890"
                        />
                      </Form.Group>
                    </div>
                    <div className="col-md-6">
                      <Form.Group className="mb-3">
                        <Form.Label style={{ fontWeight: '600', color: primaryColor }}>Email Address</Form.Label>
                        <Form.Control
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="e.g. info@company.com"
                        />
                      </Form.Group>
                    </div>
                  </div>

                  <Form.Group className="mb-3">
                    <Form.Label style={{ fontWeight: '600', color: primaryColor }}>Website (Optional)</Form.Label>
                    <Form.Control
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      placeholder="e.g. https://www.company.com"
                    />
                  </Form.Group>
                </div>

                {/* ---- RIGHT: Logo Upload ---- */}
                <div className="col-md-5">
                  <Form.Label style={{ fontWeight: '600', color: primaryColor, display: 'block', marginBottom: '10px' }}>
                    Company Logo
                  </Form.Label>

                  {/* Logo Preview */}
                  <div
                    className="border rounded mb-3 d-flex align-items-center justify-content-center"
                    style={{
                      height: '160px',
                      overflow: 'hidden',
                      backgroundColor: '#f8f9fa',
                      position: 'relative'
                    }}
                  >
                    {logoSrc ? (
                      <>
                        <img
                          src={logoSrc}
                          alt="Company Logo"
                          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', padding: '8px' }}
                          onError={(e) => {
                            // Image failed to load (e.g. old server file deleted)
                            // Clear it so "No Logo" placeholder shows instead
                            e.target.style.display = 'none';
                            setFormData(prev => ({ ...prev, company_logo: '' }));
                          }}
                        />
                        {/* Remove button */}
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          title="Remove logo"
                          style={{
                            position: 'absolute', top: '6px', right: '6px',
                            background: '#dc3545', color: 'white', border: 'none',
                            borderRadius: '50%', width: '26px', height: '26px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', fontSize: '11px',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                          }}
                        >
                          <FaTrash size={10} />
                        </button>
                      </>
                    ) : (
                      <div className="text-muted text-center p-3">
                        <FaBuilding size={40} className="mb-2 opacity-25" /><br />
                        <small>No Logo</small>
                      </div>
                    )}
                  </div>

                  {/* Drag & Drop / Click Upload Zone */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !uploading && fileInputRef.current?.click()}
                    style={{
                      border: `2px dashed ${dragOver ? primaryColor : '#adb5bd'}`,
                      borderRadius: '10px',
                      padding: '20px 16px',
                      textAlign: 'center',
                      cursor: uploading ? 'not-allowed' : 'pointer',
                      backgroundColor: dragOver ? 'rgba(41, 91, 82, 0.06)' : '#fafafa',
                      transition: 'all 0.2s ease',
                      marginBottom: '12px'
                    }}
                  >
                    {uploading ? (
                      <>
                        <Spinner animation="border" size="sm" style={{ color: primaryColor }} className="mb-2" />
                        <div style={{ fontSize: '13px', color: primaryColor, fontWeight: '500' }}>Processing image...</div>
                        <ProgressBar
                          now={uploadProgress}
                          style={{ height: '6px', marginTop: '8px' }}
                          variant="success"
                        />
                      </>
                    ) : uploadSuccess ? (
                      <>
                        <FaCheckCircle size={28} color="#28a745" className="mb-2" />
                        <div style={{ fontSize: '13px', color: '#28a745', fontWeight: '500' }}>✅ Logo ready! Click Save to apply.</div>
                      </>
                    ) : (
                      <>
                        <FaUpload size={24} color={primaryColor} className="mb-2" />
                        <div style={{ fontSize: '13px', fontWeight: '600', color: primaryColor }}>
                          Click to upload logo
                        </div>
                        <div style={{ fontSize: '11px', color: '#6c757d', marginTop: '4px' }}>
                          or drag &amp; drop file here
                        </div>
                        <div style={{ fontSize: '10px', color: '#adb5bd', marginTop: '4px' }}>
                          JPG, PNG, GIF, WebP — Max 2MB
                        </div>
                      </>
                    )}
                  </div>

                  {/* Hidden file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />

                  {/* Upload button (alternative to clicking zone) */}
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    className="w-100 mb-3"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    style={{ borderColor: primaryColor, color: primaryColor }}
                  >
                    <FaUpload className="me-2" />
                    {uploading ? 'Processing...' : 'Browse & Choose File'}
                  </Button>

                  <div className="alert alert-info py-2 px-3" style={{ fontSize: '0.82rem', marginBottom: 0 }}>
                    <strong>Note:</strong> Logo will appear on all invoices, PDF exports, and email headers.
                  </div>
                </div>
              </div>

              {/* Save Button */}
              <div className="text-center mt-4 pt-3 border-top">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={submitting || uploading}
                  style={{
                    backgroundColor: primaryColor,
                    borderColor: primaryColor,
                    padding: '12px 50px',
                    fontSize: '16px',
                    borderRadius: '8px',
                    boxShadow: '0 4px 10px rgba(41, 91, 82, 0.2)'
                  }}
                >
                  {submitting ? (
                    <><Spinner size="sm" className="me-2" />Saving Profile...</>
                  ) : (
                    <><FaSave className="me-2" />Save Company Profile</>
                  )}
                </Button>
              </div>
            </Form>
          )}
        </Card.Body>
      </Card>

      {/* TOAST */}
      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 1050 }}>
        <Toast show={showToast} onClose={() => setShowToast(false)} delay={3000} autohide>
          <Toast.Header style={{ backgroundColor: primaryColor, color: 'white' }}>
            <strong className="me-auto">✅ Saved!</strong>
          </Toast.Header>
          <Toast.Body>Company profile updated successfully!</Toast.Body>
        </Toast>
      </div>
    </Container>
  );
};

export default SystemSettings;

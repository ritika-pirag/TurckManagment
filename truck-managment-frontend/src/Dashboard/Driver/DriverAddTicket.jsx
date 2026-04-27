import React, { useState, useEffect } from "react";
import { Container, Card, Form, Button, Alert } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

const DriverAddTicket = () => {
  const navigate = useNavigate();
  const primaryColor = "#295b52";
  const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
  const cardBg = "rgba(255,255,255,0.95)";

  const [formData, setFormData] = useState({
    date: (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })(),
    truck_number: "",
    customer: "",
    equipment_type: "",
    ticket_number: "",
    quantity: "",
  });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomers, setSelectedCustomers] = useState([]); // Array of customer IDs
  const [trucks, setTrucks] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newTruckNumber, setNewTruckNumber] = useState("");
  const [showNewTruckInput, setShowNewTruckInput] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [showNewCustomerInput, setShowNewCustomerInput] = useState(false);

  // Load customers, trucks, and equipment types for dropdown
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Load customers
        const customersResponse = await axiosInstance.get('/driver/customers');
        if (customersResponse.data.success) {
          setCustomers(customersResponse.data.data);
        }

        // Load trucks
        const trucksResponse = await axiosInstance.get('/driver/trucks');
        if (trucksResponse.data.success) {
          setTrucks(trucksResponse.data.data);
          if (trucksResponse.data.data.length > 0) {
            setFormData(prev => ({ ...prev, truck_number: trucksResponse.data.data[0].truck_number }));
          }
        }

        // Load equipment types
        const equipmentResponse = await axiosInstance.get('/driver/equipment-types');
        if (equipmentResponse.data.success) {
          setEquipmentTypes(equipmentResponse.data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load data');
        // Show error toast
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Handle adding new truck number
  const handleAddNewTruck = async () => {
    if (!newTruckNumber.trim()) {
      setError('Please enter a truck number');
      return;
    }

    try {
      const response = await axiosInstance.post('/driver/trucks', { truck_number: newTruckNumber.trim() });
      if (response.data.success) {
        setTrucks(prev => [...prev, response.data.data]);
        setFormData(prev => ({ ...prev, truck_number: newTruckNumber.trim() }));
        setNewTruckNumber('');
        setShowNewTruckInput(false);
        setSuccess('Truck number added successfully!');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add truck number');
    }
  };

  // Handle adding new customer
  const handleAddNewCustomer = async () => {
    if (!newCustomerName.trim()) {
      setError('Please enter a customer name');
      return;
    }

    try {
      const response = await axiosInstance.post('/driver/customers', { customer_name: newCustomerName.trim() });
      if (response.data.success) {
        const newCustomer = response.data.data;
        setCustomers(prev => [...prev, newCustomer]);
        handleCustomerChange(newCustomer.id, newCustomer.customer_name || newCustomer.name);
        setNewCustomerName('');
        setShowNewCustomerInput(false);
        setSuccess('Customer added successfully!');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add customer');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Handle customer checkbox change
  const handleCustomerChange = (customerId, customerName) => {
    setSelectedCustomers(prev => {
      const isSelected = prev.some(c => c.id === customerId);
      let updated;

      if (isSelected) {
        // Remove customer
        updated = prev.filter(c => c.id !== customerId);
      } else {
        // Add customer
        updated = [...prev, { id: customerId, name: customerName }];
      }

      // Update formData customer field with comma-separated names
      const customerNames = updated.map(c => c.name).join(', ');
      setFormData(prev => ({ ...prev, customer: customerNames }));

      return updated;
    });
  };

  // Remove customer chip
  const removeCustomer = (customerId) => {
    setSelectedCustomers(prev => {
      const updated = prev.filter(c => c.id !== customerId);
      const customerNames = updated.map(c => c.name).join(', ');
      setFormData(prev => ({ ...prev, customer: customerNames }));
      return updated;
    });
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('date', formData.date);
      formDataToSend.append('truck_number', formData.truck_number);
      formDataToSend.append('customer', formData.customer);
      formDataToSend.append('equipment_type', formData.equipment_type);
      formDataToSend.append('ticket_number', formData.ticket_number);
      formDataToSend.append('quantity', formData.quantity.toString());

      // Add photo if provided
      if (photo) {
        formDataToSend.append('photo', photo);
      }

      // Validate at least one customer is selected
      if (selectedCustomers.length === 0) {
        setError("Please select at least one customer");
        setSubmitting(false);
        return;
      }

      const response = await axiosInstance.post('/driver/tickets', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setSuccess("Ticket created successfully!");
        // Reset form
        setFormData({
          date: (() => {
            const d = new Date();
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          })(),
          truck_number: trucks.length > 0 ? trucks[0].truck_number : "",
          customer: "",
          equipment_type: "",
          ticket_number: "",
          quantity: "",
        });
        setSelectedCustomers([]);
        setPhoto(null);
        setPhotoPreview(null);

        // Navigate back after 2 seconds
        setTimeout(() => {
          navigate('/driver/dashboard');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create ticket. Please try again.");
      // Show error toast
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
        backgroundColor: lightBackgroundColor,
      }}
    >
      {/* HEADER ROW */}
      <div
        style={{
          marginBottom: "20px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          color: primaryColor,
          fontWeight: "bold",
        }}
      >
        <span
          style={{ cursor: "pointer", color: primaryColor }}
          onClick={() => navigate('/driver/dashboard')}
        >
          ← Back
        </span>

        <span style={{ fontSize: "20px" }}>NEW TICKET</span>
      </div>

      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
      {success && <Alert variant="success" className="mb-3">{success}</Alert>}

      {/* CARD WRAPPER */}
      <Card
        style={{
          padding: "20px",
          backgroundColor: cardBg,
          borderLeft: `5px solid ${primaryColor}`,
          borderRadius: "10px",
          maxWidth: "1100px",
          margin: "auto",
        }}
      >
        <Card.Body>
          {/* FORM START */}
          <Form onSubmit={handleSubmit}>
            {/* DATE */}
            <Form.Group className="mb-3">
              <Form.Label style={{ color: primaryColor, fontWeight: "600" }}>
                DATE: <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </Form.Group>

            {/* TRUCK NUMBER */}
            <Form.Group className="mb-3">
              <Form.Label style={{ color: primaryColor, fontWeight: "600" }}>
                TRUCK NUMBER: <span className="text-danger">*</span>
              </Form.Label>
              {loading ? (
                <Form.Control type="text" value="Loading trucks..." disabled />
              ) : (
                <>
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                    <Form.Select
                      name="truck_number"
                      value={formData.truck_number}
                      onChange={handleInputChange}
                      required
                      style={{
                        flex: 1,
                        appearance: 'none',
                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23343a40' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 0.75rem center',
                        backgroundSize: '16px 12px',
                        paddingRight: '2.5rem',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="">Select Truck Number</option>
                      {trucks.map(truck => (
                        <option key={truck.id} value={truck.truck_number}>
                          {truck.truck_number}
                        </option>
                      ))}
                    </Form.Select>
                    {!showNewTruckInput ? (
                      <Button
                        type="button"
                        variant="outline-primary"
                        onClick={() => setShowNewTruckInput(true)}
                        style={{ borderColor: primaryColor, color: primaryColor }}
                      >
                        + Add New
                      </Button>
                    ) : (
                      <div style={{ display: 'flex', gap: '5px', flex: 1 }}>
                        <Form.Control
                          type="text"
                          placeholder="Enter truck number"
                          value={newTruckNumber}
                          onChange={(e) => setNewTruckNumber(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddNewTruck();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="success"
                          onClick={handleAddNewTruck}
                        >
                          Add
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            setShowNewTruckInput(false);
                            setNewTruckNumber('');
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                  <Form.Text className="text-muted" style={{ fontSize: '12px' }}>
                    Select from dropdown or type to add new truck number
                  </Form.Text>
                </>
              )}
            </Form.Group>

            {/* CUSTOMER - MULTI-SELECT WITH CHECKBOXES */}
            <Form.Group className="mb-3">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <Form.Label style={{ color: primaryColor, fontWeight: "600", margin: 0 }}>
                  CUSTOMER: <span className="text-danger">*</span>
                </Form.Label>
                {!showNewCustomerInput ? (
                  <Button
                    type="button"
                    variant="outline-primary"
                    size="sm"
                    onClick={() => setShowNewCustomerInput(true)}
                    style={{ borderColor: primaryColor, color: primaryColor }}
                  >
                    + Add New Customer
                  </Button>
                ) : (
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <Form.Control
                      type="text"
                      placeholder="Enter customer name"
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddNewCustomer();
                        }
                      }}
                      style={{ width: '200px' }}
                    />
                    <Button
                      type="button"
                      variant="success"
                      size="sm"
                      onClick={handleAddNewCustomer}
                    >
                      Add
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setShowNewCustomerInput(false);
                        setNewCustomerName('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>

              {/* Selected Customers Chips */}
              {selectedCustomers.length > 0 && (
                <div className="mb-3" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', minHeight: '40px' }}>
                  {selectedCustomers.map(customer => (
                    <span
                      key={customer.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        backgroundColor: primaryColor,
                        color: 'white',
                        borderRadius: '25px',
                        fontSize: '14px',
                        fontWeight: '600',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        transition: 'all 0.2s'
                      }}
                    >
                      <span>{customer.name}</span>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          removeCustomer(customer.id);
                        }}
                        style={{
                          cursor: 'pointer',
                          fontSize: '18px',
                          fontWeight: 'bold',
                          marginLeft: '4px',
                          lineHeight: '1',
                          padding: '0 2px',
                          borderRadius: '50%',
                          width: '20px',
                          height: '20px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'rgba(255,255,255,0.2)',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.backgroundColor = 'rgba(255,255,255,0.3)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.backgroundColor = 'rgba(255,255,255,0.2)';
                        }}
                        title="Remove"
                      >
                        ×
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {/* Customer Checkboxes */}
              {loading ? (
                <Form.Control type="text" value="Loading customers..." disabled />
              ) : (
                <div
                  style={{
                    border: `2px solid ${primaryColor}`,
                    borderRadius: '8px',
                    padding: '15px',
                    maxHeight: '250px',
                    overflowY: 'auto',
                    backgroundColor: '#f8f9fa',
                    minHeight: '100px'
                  }}
                >
                  {customers.length === 0 ? (
                    <div style={{ color: '#6c757d', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                      No customers available. Click "Add New Customer" to add one.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {customers.map(customer => {
                        const isSelected = selectedCustomers.some(c => c.id === customer.id);
                        return (
                          <div
                            key={customer.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              padding: '10px',
                              backgroundColor: isSelected ? lightBackgroundColor : 'white',
                              borderRadius: '6px',
                              border: isSelected ? `2px solid ${primaryColor}` : '1px solid #dee2e6',
                              cursor: 'pointer',
                              transition: 'all 0.2s'
                            }}
                            onClick={() => handleCustomerChange(customer.id, customer.name || customer.customer_name)}
                          >
                            <input
                              type="checkbox"
                              id={`customer-${customer.id}`}
                              checked={isSelected}
                              onChange={(e) => {
                                e.stopPropagation();
                                handleCustomerChange(customer.id, customer.name || customer.customer_name);
                              }}
                              style={{
                                width: '20px',
                                height: '20px',
                                marginRight: '12px',
                                cursor: 'pointer',
                                accentColor: primaryColor
                              }}
                            />
                            <label
                              htmlFor={`customer-${customer.id}`}
                              style={{
                                margin: 0,
                                cursor: 'pointer',
                                fontSize: '15px',
                                fontWeight: isSelected ? '600' : '400',
                                color: isSelected ? primaryColor : '#212529',
                                flex: 1
                              }}
                            >
                              {customer.name || customer.customer_name}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {selectedCustomers.length === 0 && (
                <Form.Text className="text-danger" style={{ display: 'block', marginTop: '8px', fontSize: '13px' }}>
                  Please select at least one customer
                </Form.Text>
              )}
              <Form.Text className="text-muted" style={{ fontSize: '12px', marginTop: '5px' }}>
                Select from list or type to add new customer
              </Form.Text>
            </Form.Group>

            {/* EQUIPMENT TYPE - Below Truck Number */}
            <Form.Group className="mb-3">
              <Form.Label style={{ color: primaryColor, fontWeight: "600" }}>
                EQUIPMENT TYPE: <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                name="equipment_type"
                value={formData.equipment_type}
                onChange={handleInputChange}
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
                <option value="">Select Equipment Type</option>
                {equipmentTypes.map(type => (
                  <option key={type.id || type} value={type.equipment_name || type}>
                    {type.equipment_name || type}
                  </option>
                ))}
              </Form.Select>
              <Form.Text className="text-muted" style={{ display: 'block', marginTop: '5px', fontSize: '13px' }}>
                Select equipment type: Tandem, Tri End Dump, Livebottom, Tri Pup, Super B, or Quad
              </Form.Text>
            </Form.Group>

            {/* TICKET NUMBER */}
            <Form.Group className="mb-3">
              <Form.Label style={{ color: primaryColor, fontWeight: "600" }}>
                TICKET NUMBER: <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                name="ticket_number"
                value={formData.ticket_number}
                onChange={handleInputChange}
                placeholder="e.g., 9109"
                required
              />
            </Form.Group>

            {/* QUANTITY */}
            <Form.Group className="mb-3">
              <Form.Label style={{ color: primaryColor, fontWeight: "600" }}>
                QUANTITY (Hours/Tons): <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleInputChange}
                placeholder="e.g., 9.0"
                step="0.1"
                min="0"
                required
              />
            </Form.Group>

            {/* PHOTO PROOF */}
            <Form.Group className="mb-3">
              <Form.Label style={{ color: primaryColor, fontWeight: "600" }}>
                PHOTO PROOF: (Optional)
              </Form.Label>

              <div
                onClick={() => document.getElementById("fileInput").click()}
                style={{
                  border: `2px dashed ${primaryColor}`,
                  background: "white",
                  borderRadius: "10px",
                  padding: "30px",
                  textAlign: "center",
                  cursor: "pointer",
                }}
              >
                {!photoPreview ? (
                  <>
                    <div style={{ color: primaryColor }}>
                      Click to Upload Photo
                    </div>
                    <div style={{ fontSize: "12px", color: "#777" }}>
                      or Use Webcam
                    </div>
                  </>
                ) : (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    style={{ width: "200px", borderRadius: "8px" }}
                  />
                )}
              </div>

              <input
                id="fileInput"
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handlePhotoChange}
              />
            </Form.Group>

            {/* SUBMIT BUTTON */}
            <Button
              type="submit"
              disabled={submitting}
              style={{
                width: "100%",
                backgroundColor: primaryColor,
                borderColor: primaryColor,
                padding: "12px",
                marginTop: "15px",
                fontWeight: "bold",
              }}
            >
              {submitting ? "Submitting..." : "SUBMIT TICKET"}
            </Button>

          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default DriverAddTicket;

// src/Dashboard/Admin/AdminTicketInbox.jsx

import React, { useState, useEffect, useMemo } from 'react';
import {
  Container,
  Row,
  Col,
  Form,
  Table,
  Button,
  Modal,
  InputGroup,
  Alert,
  Pagination,
} from 'react-bootstrap';
import { FaFilter, FaSearch, FaImage, FaEdit, FaSave, FaTrash } from 'react-icons/fa';
import axiosInstance from '../../api/axiosInstance';

const AdminTicketInbox = () => {
  // --- Custom Colors ---
  const primaryColor = '#295b52';
  const lightBackgroundColor = 'rgba(94, 172, 131, 0.15)';
  const lightBorderColor = 'rgba(94, 172, 131, 0.8)';

  const today = new Date();
  const firstDay = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
  const lastDayObj = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const lastDay = `${lastDayObj.getFullYear()}-${String(lastDayObj.getMonth() + 1).padStart(2, '0')}-${String(lastDayObj.getDate()).padStart(2, '0')}`;

  // --- State Management ---
  const [tickets, setTickets] = useState([]);
  const [filters, setFilters] = useState({
    startDate: firstDay,
    endDate: lastDay,
    customer: 'All',
    driver: 'All',
    status: 'All',
  });
  const [searchTicket, setSearchTicket] = useState('');
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [modalPhotoUrl, setModalPhotoUrl] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [availableMonths, setAvailableMonths] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [allTrucks, setAllTrucks] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Fetch available months on mount
  useEffect(() => {
    fetchMonths();
    fetchAllTrucks();
    fetchMasterData();
  }, []);

  const fetchMasterData = async () => {
    try {
      const [custRes, equipRes] = await Promise.all([
        axiosInstance.get('/admin/customers'),
        axiosInstance.get('/admin/master/equipment-types')
      ]);
      if (custRes.data.success) setAllCustomers(custRes.data.data);
      if (equipRes.data.success) setEquipmentTypes(equipRes.data.data);
    } catch (err) {
      console.error('Failed to fetch master data:', err);
    }
  };

  const fetchAllTrucks = async () => {
    try {
      const response = await axiosInstance.get('/admin/trucks');
      if (response.data.success) {
        setAllTrucks(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch trucks:', err);
    }
  };

  const fetchMonths = async () => {
    try {
      // 1. Generate full list for last 24 months as a baseline always
      const generatedMonths = [];
      const now = new Date();
      for (let i = 0; i < 24; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthVal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = d.toLocaleString('default', { month: 'short', year: 'numeric' });
        generatedMonths.push({ month_val: monthVal, month_label: monthLabel });
      }

      setAvailableMonths(generatedMonths);

      // 2. Fetch actually available months from backend
      const response = await axiosInstance.get('/admin/months');
      console.log('[Frontend] Months API Response:', response.data);
      if (response.data.success && response.data.data.length > 0) {
        const apiMonths = response.data.data;
        const currentGenerated = generatedMonths;
        const missing = apiMonths.filter(am => !currentGenerated.some(gm => gm.month_val === am.month_val));
        if (missing.length > 0) {
          setAvailableMonths([...currentGenerated, ...missing].sort((a, b) => b.month_val.localeCompare(a.month_val)));
        }
      }
    } catch (err) {
      console.error('[Frontend] Failed to fetch months:', err);
    }
  };

  // Handler for Month select (Quick select)
  const handleMonthChange = (e) => {
    const val = e.target.value;
    if (val) {
      const [year, month] = val.split('-');
      const s = `${year}-${month.padStart(2, '0')}-01`;
      const eDateObj = new Date(year, month, 0);
      const eDate = `${eDateObj.getFullYear()}-${String(eDateObj.getMonth() + 1).padStart(2, '0')}-${String(eDateObj.getDate()).padStart(2, '0')}`;
      setFilters(prev => ({
        ...prev,
        startDate: s,
        endDate: eDate
      }));
    }
  };

  // Fetch tickets when filters change
  useEffect(() => {
    fetchTickets();
  }, [filters.startDate, filters.endDate, filters.customer, filters.driver, filters.status, searchTicket]);

  // Reset to first page when filtering
  useEffect(() => {
    setCurrentPage(1);
  }, [filters.startDate, filters.endDate, filters.customer, filters.driver, filters.status, searchTicket]);

  // Fetch tickets from API
  const fetchTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.customer && filters.customer !== 'All') params.append('customer', filters.customer);
      if (filters.driver && filters.driver !== 'All') params.append('driver', filters.driver);
      if (filters.status && filters.status !== 'All') params.append('status', filters.status);
      if (searchTicket) params.append('search', searchTicket);

      const response = await axiosInstance.get(`/admin/tickets?${params.toString()}`);

      if (response.data.success) {
        setTickets(response.data.data);
        const uniqueCustomers = [...new Set(response.data.data.map(t => t.customer))];
        const uniqueDrivers = [...new Set(response.data.data.map(t => t.driver_name).filter(Boolean))];
        setCustomers(uniqueCustomers);
        setDrivers(uniqueDrivers);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  // Update ticket status (Optimistic)
  const handleStatusChange = async (ticketId, newStatus) => {
    const originalTickets = [...tickets];
    setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: newStatus } : t));

    try {
      const response = await axiosInstance.put(`/admin/tickets/${ticketId}/status`, {
        status: newStatus,
      });
      if (!response.data.success) throw new Error('Update failed');
    } catch (err) {
      setError('Failed to update ticket status');
    }
  };

  const handleDeleteTicket = async (id) => {
    if (!window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) return;
    try {
      const response = await axiosInstance.delete(`/admin/tickets/${id}`);
      if (response.data.success) {
        setTickets(prev => prev.filter(t => t.id !== id));
      }
    } catch (err) {
      setError('Failed to delete ticket');
    }
  };

  // Open Edit Modal
  const handleEditClick = (ticket) => {
    // Sanitize date for modal input (extract only YYYY-MM-DD if ISO)
    const sanitizedDate = ticket.date && ticket.date.toString().includes('T')
      ? ticket.date.toString().split('T')[0]
      : ticket.date;

    setEditingTicket({ ...ticket, date: sanitizedDate });
    setShowEditModal(true);
  };

  // Handle Edit Input Change
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditingTicket(prev => {
      const updated = { ...prev, [name]: value };

      // Auto-recalculate totals if qty, pay_qty, extra_hours or rates change
      if (['quantity', 'pay_quantity', 'extra_hours', 'bill_rate', 'pay_rate'].includes(name)) {
        const qty = parseFloat(updated.quantity || 0);
        // If pay_quantity is 0, empty, or undefined, use original quantity
        const payQty = (parseFloat(updated.pay_quantity) || parseFloat(updated.quantity || 0));

        const extraHours = parseFloat(updated.extra_hours || 0);
        const billRate = parseFloat(updated.bill_rate || 0);
        const payRate = parseFloat(updated.pay_rate || 0);

        updated.total_bill = isNaN(qty * billRate) ? 0 : (qty * billRate);
        const calculatedPay = (payQty + extraHours) * payRate;
        updated.total_pay = isNaN(calculatedPay) ? 0 : calculatedPay;

        // Handle GST for Sub-contractors (5%)
        if (updated.driver_pay_mode === 'Sub-contractor') {
          updated.gst_amount = updated.total_pay * 0.05;
        } else {
          updated.gst_amount = 0;
        }
      }
      return updated;
    });
  };

  // Save changes from Modal
  const handleSaveEdit = async () => {
    if (!editingTicket) return;
    setSaving(true);
    try {
      const response = await axiosInstance.put(`/admin/tickets/${editingTicket.id}`, editingTicket);
      if (response.data.success) {
        setTickets(prev => prev.map(t => t.id === editingTicket.id ? { ...editingTicket } : t));
        setShowEditModal(false);
        setEditingTicket(null);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  // Format date for display safely without timezone shift
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      // Handle both "2024-04-20" and "2024-04-20T00:00:00.000Z"
      const parts = String(dateStr).split('T')[0].split('-');
      if (parts.length !== 3) return dateStr;
      const [year, month, day] = parts;
      const date = new Date(Number(year), Number(month) - 1, Number(day));
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  // --- Derived State ---
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch = ticket.ticket_number
        ?.toLowerCase()
        .includes(searchTicket.toLowerCase());
      return matchesSearch;
    });
  }, [tickets, searchTicket]);

  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);
  const paginatedTickets = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredTickets.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredTickets, currentPage, itemsPerPage]);

  const totals = useMemo(() => {
    return filteredTickets.reduce(
      (acc, ticket) => {
        acc.totalBill += parseFloat(ticket.total_bill) || 0;
        acc.totalPay += parseFloat(ticket.total_pay) || 0;
        acc.totalGst += parseFloat(ticket.gst_amount) || 0;
        return acc;
      },
      { totalBill: 0, totalPay: 0, totalGst: 0 }
    );
  }, [filteredTickets]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchChange = (e) => {
    setSearchTicket(e.target.value);
  };

  const handleShowPhoto = (photoPath) => {
    if (photoPath) {
      let photoUrl;
      if (photoPath.startsWith('http')) {
        photoUrl = photoPath;
      } else {
        const backendUrl = axiosInstance.defaults.baseURL?.replace('/api', '') || window.location.origin;
        photoUrl = `${backendUrl}${photoPath}`;
      }
      setModalPhotoUrl(photoUrl);
      setShowPhotoModal(true);
    }
  };

  return (
    <Container fluid className="p-4" style={{ backgroundColor: lightBackgroundColor }}>
      <h1 className="mb-4" style={{ color: primaryColor }}>Ticket Inbox</h1>

      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

      <Row className="g-3 mb-4 p-4 rounded shadow-sm align-items-end"
        style={{ backgroundColor: 'white', borderTop: `4px solid ${primaryColor}` }}>
        <Col md={3}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Quick Select Month:</Form.Label>
            <Form.Select
              onChange={handleMonthChange}
              style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
            >
              <option value="">Custom Range...</option>
              {availableMonths.map((m) => (
                <option key={m.month_val} value={m.month_val}>
                  {m.month_label}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={2}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Start Date:</Form.Label>
            <Form.Control
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
            />
          </Form.Group>
        </Col>
        <Col md={2}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>End Date:</Form.Label>
            <Form.Control
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
            />
          </Form.Group>
        </Col>
        <Col md={2}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Status:</Form.Label>
            <Form.Select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={3}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Search Ticket #:</Form.Label>
            <InputGroup style={{ borderRadius: '8px', overflow: 'hidden', border: `1px solid ${primaryColor}` }}>
              <InputGroup.Text style={{ backgroundColor: primaryColor, color: 'white', border: 'none' }}>
                <FaSearch />
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Search..."
                value={searchTicket}
                onChange={handleSearchChange}
                style={{ border: 'none', padding: "10px" }}
              />
            </InputGroup>
          </Form.Group>
        </Col>

        {/* Secondary Filter Row */}
        <Col md={6}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Customer:</Form.Label>
            <Form.Select
              name="customer"
              value={filters.customer}
              onChange={handleFilterChange}
              style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
            >
              <option value="All">All Customers</option>
              {customers.map((cust) => <option key={cust} value={cust}>{cust}</option>)}
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group>
            <Form.Label style={{ color: primaryColor, fontWeight: 'bold' }}>Driver Name:</Form.Label>
            <Form.Select
              name="driver"
              value={filters.driver}
              onChange={handleFilterChange}
              style={{ padding: "10px", borderRadius: "8px", border: `1px solid ${primaryColor}` }}
            >
              <option value="All">All Drivers</option>
              {drivers.map((driver) => <option key={driver} value={driver}>{driver}</option>)}
            </Form.Select>
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col>
          {loading ? (
            <div className="text-center p-4">Loading tickets...</div>
          ) : (
            <div className="table-responsive shadow-sm" style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', borderRadius: '5px' }}>
              <Table striped bordered hover className="mb-0" style={{ fontSize: '0.9rem' }}>
                <thead style={{ backgroundColor: primaryColor, color: 'white' }}>
                  <tr>
                    <th>Date</th>
                    <th>Truck #</th>
                    <th>Customer</th>
                    <th>Driver</th>
                    <th>Equipment</th>
                    <th>Ticket #</th>
                    <th>Photo</th>
                    <th>Qty</th>
                    <th>Bill Rate</th>
                    <th>Pay Rate</th>
                    <th>Total Bill</th>
                    <th>Total Pay</th>
                    <th>Status</th>
                    <th>Pay Mode</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTickets.length === 0 ? (
                    <tr><td colSpan="14" className="text-center text-muted py-4">No tickets found.</td></tr>
                  ) : (
                    paginatedTickets.map((ticket) => (
                      <tr key={ticket.id}>
                        <td>{formatDateDisplay(ticket.date)}</td>
                        <td>{ticket.truck_number}</td>
                        <td>{ticket.customer}</td>
                        <td>{ticket.driver_name}</td>
                        <td>{ticket.equipment_type || '-'}</td>
                        <td className="fw-bold">{ticket.ticket_number}</td>
                        <td className="text-center">
                          {ticket.photo_path ? (
                            <Button variant="link" onClick={() => handleShowPhoto(ticket.photo_path)} style={{ color: primaryColor, fontSize: '1.2rem', padding: 0 }}>
                              <FaImage />
                            </Button>
                          ) : '-'}
                        </td>
                        <td>{parseFloat(ticket.quantity || 0).toFixed(1)}</td>
                        <td>${parseFloat(ticket.bill_rate || 0).toFixed(2)}</td>
                        <td>${parseFloat(ticket.pay_rate || 0).toFixed(2)}</td>
                        <td className="text-end fw-bold" style={{ color: primaryColor }}>
                          ${parseFloat(ticket.total_bill || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-end text-muted">
                          ${parseFloat(ticket.total_pay || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td>
                          <Form.Select
                            value={ticket.status}
                            onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                            size="sm"
                            style={{
                              borderRadius: '6px',
                              minWidth: '110px',
                              fontSize: '0.8rem',
                              backgroundColor: ticket.status === 'Approved' ? '#e6f4ea' :
                                ticket.status === 'Rejected' ? '#fdecea' : '#fff8e1',
                              color: ticket.status === 'Approved' ? '#1e7e34' :
                                ticket.status === 'Rejected' ? '#d32f2f' : '#f57c00',
                              fontWeight: '700'
                            }}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                          </Form.Select>
                        </td>
                        <td>
                          <span className={`badge ${ticket.driver_pay_mode === 'Sub-contractor' ? 'bg-info text-dark' : 'bg-light text-dark'} border`}>
                            {ticket.driver_pay_mode || 'Driver'}
                          </span>
                        </td>
                        <td className="text-center">
                          <div className="d-flex gap-2 justify-content-center">
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              onClick={() => handleEditClick(ticket)}
                              style={{ padding: '2px 8px' }}
                              title="Edit Ticket"
                            >
                              <FaEdit style={{ color: primaryColor }} />
                            </Button>
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleDeleteTicket(ticket.id)}
                              style={{ padding: '2px 8px' }}
                              title="Delete Ticket"
                            >
                              <FaTrash />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot style={{ backgroundColor: lightBackgroundColor }}>
                  <tr>
                    <td colSpan="10" className="fw-bold">Totals</td>
                    <td className="fw-bold text-end">${totals.totalBill.toFixed(2)}</td>
                    <td className="fw-bold text-end">
                      ${totals.totalPay.toFixed(2)}
                      {totals.totalGst > 0 && (
                        <div style={{ fontSize: '0.75rem', color: '#666' }}>
                          + ${totals.totalGst.toFixed(2)} GST
                        </div>
                      )}
                    </td>
                    <td colSpan="2">
                      {totals.totalGst > 0 && (
                        <div className="fw-bold text-success">
                          Total: ${(totals.totalPay + totals.totalGst).toFixed(2)}
                        </div>
                      )}
                    </td>
                  </tr>
                </tfoot>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {filteredTickets.length > itemsPerPage && (
            <div className="d-flex justify-content-center mt-4">
              <Pagination>
                <Pagination.First onClick={() => setCurrentPage(1)} disabled={currentPage === 1} />
                <Pagination.Prev onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1} />
                {[...Array(totalPages)].map((_, idx) => (
                  <Pagination.Item
                    key={idx + 1}
                    active={idx + 1 === currentPage}
                    onClick={() => setCurrentPage(idx + 1)}
                  >
                    {idx + 1}
                  </Pagination.Item>
                ))}
                <Pagination.Next onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages} />
                <Pagination.Last onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} />
              </Pagination>
            </div>
          )}
        </Col>
      </Row>

      {/* --- Photo Modal --- */}
      <Modal show={showPhotoModal} onHide={() => setShowPhotoModal(false)} size="lg" centered>
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title>Ticket Photo</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          <img src={modalPhotoUrl} alt="Ticket" style={{ maxWidth: '100%', height: 'auto' }} />
        </Modal.Body>
      </Modal>

      {/* --- Edit Ticket Modal --- */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered backdrop="static">
        <Modal.Header closeButton style={{ backgroundColor: primaryColor, color: 'white' }}>
          <Modal.Title><FaEdit className="me-2" /> Edit Ticket Details</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ backgroundColor: '#f8f9fa' }}>
          {editingTicket && (
            <Form>
              <Row className="g-3">
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Date</Form.Label>
                    <Form.Control
                      type="date"
                      name="date"
                      value={editingTicket.date ? editingTicket.date.split('T')[0] : ''}
                      onChange={handleEditChange}
                    />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Truck #</Form.Label>
                    <Form.Select
                      name="truck_number"
                      value={editingTicket.truck_number || ''}
                      onChange={handleEditChange}
                    >
                      <option value="">Select Truck</option>
                      {allTrucks.map(truck => (
                        <option key={truck.id} value={truck.truck_number}>
                          {truck.truck_number}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Ticket #</Form.Label>
                    <Form.Control
                      type="text"
                      name="ticket_number"
                      value={editingTicket.ticket_number || ''}
                      onChange={handleEditChange}
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Customer</Form.Label>
                    <Form.Select
                      name="customer"
                      value={editingTicket.customer || ''}
                      onChange={handleEditChange}
                    >
                      <option value="">Select Customer</option>
                      {allCustomers.map(cust => (
                        <option key={cust.id} value={cust.name || cust.customer_name}>
                          {cust.name || cust.customer_name}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Equipment Type</Form.Label>
                    <Form.Select
                      name="equipment_type"
                      value={editingTicket.equipment_type || ''}
                      onChange={handleEditChange}
                    >
                      <option value="">Select Equipment Type</option>
                      {equipmentTypes.map(type => (
                        <option key={type.id || type} value={type.equipment_name || type}>
                          {type.equipment_name || type}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>

                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Quantity (Hours/Loads)</Form.Label>
                    <Form.Control
                      type="number"
                      step="0.1"
                      name="quantity"
                      value={editingTicket.quantity || 0}
                      onChange={handleEditChange}
                    />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Bill Rate ($)</Form.Label>
                    <Form.Control
                      type="number"
                      step="0.01"
                      name="bill_rate"
                      value={editingTicket.bill_rate || 0}
                      onChange={handleEditChange}
                    />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-bold">Pay Rate ($)</Form.Label>
                    <Form.Control
                      type="number"
                      step="0.01"
                      name="pay_rate"
                      value={editingTicket.pay_rate || 0}
                      onChange={handleEditChange}
                    />
                  </Form.Group>
                </Col>

                <Col md={12}>
                  <div className="p-3 rounded border bg-white shadow-sm mt-2">
                    <h6 className="fw-bold mb-3" style={{ color: primaryColor }}>Pay Adjustments ({editingTicket.driver_pay_mode || 'Standard'})</h6>
                    <Row className="g-3">
                      <Col md={4}>
                        <Form.Group>
                          <Form.Label className="small fw-bold">Pay Quantity</Form.Label>
                          <Form.Control
                            type="number"
                            step="0.1"
                            name="pay_quantity"
                            value={parseFloat(editingTicket.pay_quantity) || editingTicket.quantity || 0}
                            onChange={handleEditChange}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group>
                          <Form.Label className="small fw-bold">Extra Hours (+) </Form.Label>
                          <Form.Control
                            type="number"
                            step="0.1"
                            name="extra_hours"
                            value={editingTicket.extra_hours || 0}
                            onChange={handleEditChange}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group>
                          <Form.Label className="small fw-bold">5% GST ($)</Form.Label>
                          <Form.Control
                            type="number"
                            name="gst_amount"
                            value={parseFloat(editingTicket.gst_amount || 0).toFixed(2)}
                            readOnly
                            disabled
                            style={{ backgroundColor: '#e9ecef' }}
                          />
                        </Form.Group>
                      </Col>

                      <Col md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-bold">Grand Total Bill ($)</Form.Label>
                          <Form.Control
                            type="number"
                            step="0.01"
                            name="total_bill"
                            value={editingTicket.total_bill || 0}
                            onChange={handleEditChange}
                            style={{ fontWeight: 'bold', color: 'green' }}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-bold">Grand Total Pay ($)</Form.Label>
                          <Form.Control
                            type="number"
                            step="0.01"
                            name="total_pay"
                            value={editingTicket.total_pay || 0}
                            onChange={handleEditChange}
                            style={{ fontWeight: 'bold' }}
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                    <div className="mt-3 p-2 rounded" style={{ backgroundColor: lightBackgroundColor }}>
                      <div className="d-flex justify-content-between">
                        <span>Base Pay: </span>
                        <span>${(parseFloat(editingTicket.total_pay || 0)).toFixed(2)}</span>
                      </div>
                      <div className="d-flex justify-content-between fw-bold">
                        <span>Total Pay (Inc. GST): </span>
                        <span>${(parseFloat(editingTicket.total_pay || 0) + parseFloat(editingTicket.gst_amount || 0)).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </Col>
              </Row>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setShowEditModal(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            style={{ backgroundColor: primaryColor, border: 'none' }}
            onClick={handleSaveEdit}
            disabled={saving}
          >
            {saving ? 'Saving...' : <><FaSave className="me-2" /> Save Changes</>}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default AdminTicketInbox;
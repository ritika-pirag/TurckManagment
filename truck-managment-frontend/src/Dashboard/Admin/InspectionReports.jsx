import React, { useState, useEffect } from "react";
import { Container, Card, Table, Form, Button, Row, Col, Badge, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import { format } from "date-fns";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const InspectionReports = () => {
  const primaryColor = "#295b52";
  const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
  
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drivers, setDrivers] = useState([]);
  const [trucks, setTrucks] = useState([]);
  
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    driverId: "",
    truckId: ""
  });

  useEffect(() => {
    fetchInitialData();
    fetchReports();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [driversRes, trucksRes] = await Promise.all([
        axiosInstance.get('/admin/drivers'),
        axiosInstance.get('/admin/trucks')
      ]);
      if (driversRes.data.success) setDrivers(driversRes.data.data);
      if (trucksRes.data.success) setTrucks(trucksRes.data.data);
    } catch (err) {
      console.error("Failed to load metadata", err);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams(filters).toString();
      const response = await axiosInstance.get(`/inspections/all?${queryParams}`);
      if (response.data.success) {
        setReports(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch reports", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  return (
    <Container fluid style={{ padding: "20px", backgroundColor: lightBackgroundColor, minHeight: "100vh" }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 style={{ color: primaryColor, fontWeight: "bold" }}>DAILY INSPECTION REPORTS</h3>
      </div>

      {/* FILTERS */}
      <Card className="mb-4 shadow-sm" style={{ borderTop: `4px solid ${primaryColor}` }}>
        <Card.Body>
          <Row className="align-items-end">
            <Col md={3}>
              <Form.Label>Start Date</Form.Label>
              <Form.Control type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} />
            </Col>
            <Col md={2}>
              <Form.Label>End Date</Form.Label>
              <Form.Control type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} />
            </Col>
            <Col md={2}>
              <Form.Label>Driver</Form.Label>
              <Form.Select name="driverId" value={filters.driverId} onChange={handleFilterChange}>
                <option value="">All Drivers</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label>Truck #</Form.Label>
              <Form.Select name="truckId" value={filters.truckId} onChange={handleFilterChange}>
                <option value="">All Trucks</option>
                {trucks.map(t => <option key={t.id} value={t.id}>{t.truck_number}</option>)}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Button onClick={fetchReports} style={{ backgroundColor: primaryColor, width: "100%" }}>Search</Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* REPORTS TABLE */}
      <Card className="shadow-sm">
        <Card.Body>
          {loading ? (
            <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
          ) : (
            <Table responsive hover className="mt-3">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Driver</th>
                  <th>Truck #</th>
                  <th>Trip Type</th>
                  <th>Condition</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 ? (
                    <tr><td colSpan="6" className="text-center py-4 text-muted">No inspection reports found.</td></tr>
                ) : (
                    reports.map((report) => (
                    <tr key={report.id}>
                        <td>{format(new Date(report.inspection_date), 'MMM dd, yyyy')}</td>
                        <td>{report.driver_name || `ID: ${report.driver_id}`}</td>
                        <td>{report.truck_no || `ID: ${report.truck_id}`}</td>
                        <td><Badge bg="info">{report.trip_type}</Badge></td>
                        <td>
                        <Badge bg={report.condition_okay ? 'success' : 'danger'}>
                            {report.condition_okay ? 'Satisfactory' : 'Defects'}
                        </Badge>
                        </td>
                        <td>
                        <div className="d-flex flex-wrap gap-1">
                          <Button
                            size="sm"
                            variant="outline-secondary"
                            className="border-2"
                            style={{ borderRadius: "6px", fontWeight: "600" }}
                            onClick={() => navigate(`/admin/inspection-report/${report.id}/edit`)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            style={{ backgroundColor: primaryColor, border: "none", borderRadius: "6px" }}
                            onClick={() => navigate(`/admin/inspection-report/${report.id}`)}
                          >
                            View & Download
                          </Button>
                        </div>
                        </td>
                    </tr>
                    ))
                )}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

    </Container>
  );
};

export default InspectionReports;

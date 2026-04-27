import React, { useState, useEffect } from "react";
import { Container, Card, Table, Button, Badge, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import { format } from "date-fns";

const InspectionHistory = () => {
  const primaryColor = "#295b52";
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/inspections/my-history');
      if (response.data.success) {
        setReports(response.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch history", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid style={{ padding: "24px", backgroundColor: "rgba(94, 172, 131, 0.1)", minHeight: "100vh" }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 style={{ color: primaryColor, fontWeight: "bold", margin: 0 }}>MY INSPECTION HISTORY</h3>
        <Button
          onClick={() => navigate('/driver/daily-inspection')}
          style={{ backgroundColor: primaryColor, border: "none", borderRadius: "8px", fontWeight: "600" }}
        >
          + New Inspection
        </Button>
      </div>

      <Card className="shadow-sm border-0" style={{ borderRadius: "14px" }}>
        <Card.Body className="p-0">
          {loading ? (
            <div className="text-center p-5"><Spinner animation="border" style={{ color: primaryColor }} /></div>
          ) : (
            <Table responsive hover className="mb-0" style={{ borderRadius: "14px", overflow: "hidden" }}>
              <thead style={{ backgroundColor: primaryColor, color: "white" }}>
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3">Truck #</th>
                  <th className="py-3">Trip Type</th>
                  <th className="py-3">Condition</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">
                      No inspection reports found.<br />
                      <small>Submit your first inspection to see history here.</small>
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => (
                    <tr key={report.id}>
                      <td className="py-3 px-4">
                        {format(new Date(report.inspection_date), 'MMM dd, yyyy')}
                      </td>
                      <td className="py-3">{report.truck_no || "N/A"}</td>
                      <td className="py-3">
                        <Badge bg={report.trip_type === "Pre-Trip" ? "info" : "secondary"}>
                          {report.trip_type}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Badge bg={report.condition_okay ? 'success' : 'danger'}>
                          {report.condition_okay ? 'Satisfactory' : 'Defect Found'}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Button
                          size="sm"
                          style={{ backgroundColor: primaryColor, border: "none", borderRadius: "6px" }}
                          onClick={() => navigate(`/driver/inspection-report/${report.id}`)}
                        >
                          View & Download
                        </Button>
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

export default InspectionHistory;

import React, { useState, useEffect, useRef } from "react";
import { Container, Card, Row, Col, Button, Badge, Spinner } from "react-bootstrap";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import { format } from "date-fns";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const InspectionReportView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const primaryColor = "#295b52";
  const reportRef = useRef(null);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [id]);

  const fetchReport = async () => {
    try {
      const res = await axiosInstance.get(`/inspections/${id}`);
      if (res.data.success) setReport(res.data.data);
    } catch (err) {
      console.error("Error loading report", err);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    setDownloading(true);
    try {
      const element = reportRef.current;
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Inspection_${report.driver_name}_${report.inspection_date}.pdf`);
    } catch (err) {
      console.error("PDF Error", err);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="text-center mt-5 pt-5"><Spinner animation="border" style={{ color: primaryColor }} /></div>;
  if (!report) return <div className="text-center mt-5">Report not found.</div>;

  const checkItems = [
    ["engine_compartment", "Engine Compartment"],
    ["inside_cab", "Inside Cab"],
    ["steering_mechanism", "Steering Mechanism"],
    ["windshield_wipers", "Windshield Wipers"],
    ["windshield_windows", "Windshield/Windows"],
    ["rear_vision_mirrors", "Rear Vision Mirrors"],
    ["lights_reflectors", "Lights/Reflectors"],
    ["parking_service_brakes", "Parking/Service Brakes"],
    ["airbrake_adjustment", "Airbrake Adjustment"],
    ["driver_seatbelt", "Driver Seat/Belt"],
    ["hydraulic_brake_fluid", "Hydraulic Brake Fluid"],
    ["unit_condition", "Unit Condition"],
    ["horns", "Horns"],
    ["air_light_lines", "Air/Light Lines"],
    ["coupling_device", "Coupling Device"],
    ["tires", "Tires"],
    ["wheels_rims", "Wheels/Rims"],
    ["emergency_equipment", "Emergency Equipment"],
    ["load_security", "Load Security"],
    ["fuel_system", "Fuel System"],
    ["exhaust_system", "Exhaust System"],
    ["suspension_system", "Suspension System"],
    ["landing_gear", "Landing Gear"],
    ["other_items", "Other Items"],
  ];

  return (
    <Container fluid style={{ backgroundColor: "rgba(94, 172, 131, 0.1)", minHeight: "100vh", padding: "24px" }}>
      {/* TOP BAR */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <Button
          variant="outline-secondary"
          onClick={() => navigate(-1)}
          style={{ borderRadius: "8px", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}
        >
          ← Back to History
        </Button>
        <Button
          onClick={downloadPDF}
          disabled={downloading}
          style={{ backgroundColor: primaryColor, border: "none", borderRadius: "8px", fontWeight: "600", padding: "10px 24px" }}
        >
          {downloading ? "Generating..." : "⬇ Download PDF"}
        </Button>
      </div>

      {/* REPORT CARD (PDF content) */}
      <Card
        ref={reportRef}
        className="shadow-sm border-0"
        style={{ borderRadius: "16px", maxWidth: "860px", margin: "0 auto", padding: "40px", backgroundColor: "white" }}
      >
        {/* HEADER */}
        <div className="text-center mb-4" style={{ borderBottom: `3px solid ${primaryColor}`, paddingBottom: "20px" }}>
          <h3 style={{ color: primaryColor, fontWeight: "800", letterSpacing: "1px" }}>
            DRIVER'S DAILY VEHICLE INSPECTION REPORT
          </h3>
          <p className="mb-0" style={{ fontSize: "15px", fontWeight: "600", color: "#555" }}>Noor Trucking Inc.</p>
        </div>

        {/* TRIP INFO */}
        <Row className="mb-4">
          <Col md={6}>
            <div style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "16px" }}>
              <p className="mb-2"><strong>Trip No.:</strong> {report.trip_no || "N/A"}</p>
              <p className="mb-2"><strong>Date:</strong> {format(new Date(report.inspection_date), "MMMM dd, yyyy")}</p>
              <p className="mb-2"><strong>Time:</strong> {report.inspection_time || "N/A"}</p>
              <p className="mb-2"><strong>Trip Type:</strong>{" "}
                <Badge bg={report.trip_type === "Pre-Trip" ? "info" : "secondary"}>{report.trip_type}</Badge>
              </p>
              <p className="mb-2"><strong>From:</strong> {report.from_location || "N/A"}</p>
              <p className="mb-0"><strong>To:</strong> {report.to_location || "N/A"}</p>
            </div>
          </Col>
          <Col md={6}>
            <div style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "16px" }}>
              <p className="mb-2"><strong>Truck #:</strong> {report.truck_no || "N/A"}</p>
              <p className="mb-2"><strong>Trailer(s) #:</strong> {report.trailer_no || report.trailer_ref_number || "N/A"}</p>
              <p className="mb-0"><strong>Make:</strong> {report.vehicle_make || "N/A"}</p>
            </div>
          </Col>
        </Row>

        {/* DRIVER & KM INFO */}
        <div style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "16px", marginBottom: "24px" }}>
          <Row className="gy-2">
            <Col md={4}><p className="mb-0"><strong>Driver:</strong> {report.driver_name || "N/A"}</p></Col>
            <Col md={4}><p className="mb-0"><strong>Co-Driver:</strong> {report.co_driver_name || "N/A"}</p></Col>
            <Col md={4}><p className="mb-0"><strong>KM Start:</strong> {report.km_start}</p></Col>
            <Col md={4}><p className="mb-0"><strong>KM End:</strong> {report.km_end}</p></Col>
            <Col md={4}><p className="mb-0"><strong>KM Driven:</strong> <span style={{ color: primaryColor, fontWeight: "700" }}>{report.km_driven}</span></p></Col>
          </Row>
        </div>

        {/* CHECKLIST */}
        <h5 style={{ color: primaryColor, fontWeight: "700", borderBottom: `2px solid ${primaryColor}`, paddingBottom: "6px", marginBottom: "16px" }}>
          Inspection Checklist
        </h5>
        <Row className="mb-4">
          {checkItems.map(([key, label]) => (
            <Col xs={6} md={4} key={key} className="mb-2">
              <span style={{ fontSize: "14px" }}>
                {report[key] ? (
                  <span style={{ color: "green" }}>✅</span>
                ) : (
                  <span style={{ color: "#aaa" }}>☐</span>
                )}{" "}
                {label}
              </span>
            </Col>
          ))}
        </Row>

        {/* CONDITION SUMMARY */}
        <div style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "14px", marginBottom: "24px", backgroundColor: "#f9f9f9" }}>
          <p className="mb-1">
            {report.condition_okay ? "✅" : "☐"} <strong>Vehicle Condition is Satisfactory</strong>
          </p>
          <p className="mb-1">
            {report.no_correction_needed ? "✅" : "☐"} <strong>Defects do not need correction for safe operation</strong>
          </p>
          <p className="mb-0">
            {report.defects_corrected ? "✅" : "☐"} <strong>Defects corrected</strong>
          </p>
        </div>

        {/* REMARKS */}
        <div style={{ border: "1px solid #ddd", borderRadius: "10px", padding: "16px", marginBottom: "30px" }}>
          <strong>Remarks / Defects:</strong>
          <p className="mb-0 mt-1" style={{ color: report.remarks ? "#333" : "#aaa" }}>
            {report.remarks || "No defects noted."}
          </p>
        </div>

        {/* SIGNATURES */}
        <Row>
          <Col md={5} className="text-center">
            {report.driver_signature ? (
              <img
                src={report.driver_signature}
                alt="Driver Signature"
                style={{ width: "100%", maxHeight: "100px", objectFit: "contain", borderBottom: `2px solid ${primaryColor}` }}
              />
            ) : (
              <div style={{ height: "80px", borderBottom: `2px solid ${primaryColor}` }} />
            )}
            <p className="mt-2 mb-0" style={{ fontSize: "13px", color: "#555" }}>Driver Signature</p>
          </Col>
          <Col md={2} />
          <Col md={5} className="text-center">
            <div style={{ height: "80px", borderBottom: `2px solid #555` }} />
            <p className="mt-2 mb-0" style={{ fontSize: "13px", color: "#555" }}>Mechanic / Reviewer Signature</p>
          </Col>
        </Row>
      </Card>
    </Container>
  );
};

export default InspectionReportView;

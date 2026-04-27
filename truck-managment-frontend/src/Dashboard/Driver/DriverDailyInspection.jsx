import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { Container, Card, Form, Button, Row, Col, Alert, Spinner, Modal } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

/** Same order & labels as admin report (`AdminInspectionReportView`) */
const INSPECTION_CHECKLIST_ITEMS = [
  ["engine_compartment", "Engine Compartment"], ["inside_cab", "Inside Cab"],
  ["steering_mechanism", "Steering Mechanism"], ["windshield_wipers", "Windshield Wipers"],
  ["windshield_windows", "Windshield/Windows"], ["rear_vision_mirrors", "Rear Vision Mirrors"],
  ["lights_reflectors", "Lights/Reflectors"], ["parking_service_brakes", "Parking/Service Brakes"],
  ["airbrake_adjustment", "Airbrake Adjustment"], ["driver_seatbelt", "Driver Seat/Belt"],
  ["hydraulic_brake_fluid", "Hydraulic Brake Fluid"], ["unit_condition", "Unit Condition"],
  ["horns", "Horns"], ["air_light_lines", "Air/Light Lines"],
  ["coupling_device", "Coupling Device"], ["tires", "Tires"],
  ["wheels_rims", "Wheels/Rims"], ["emergency_equipment", "Emergency Equipment"],
  ["load_security", "Load Security"], ["fuel_system", "Fuel System"],
  ["exhaust_system", "Exhaust System"], ["suspension_system", "Suspension System"],
  ["landing_gear", "Landing Gear"], ["other_items", "Other Items"],
];

const SIGNATURE_PAD_HEIGHT = 120;

function pointerPosInCanvas(e, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

const DriverDailyInspection = () => {
  const navigate = useNavigate();
  const primaryColor = "#295b52";
  const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
  const cardBg = "rgba(255,255,255,0.95)";

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successModal, setSuccessModal] = useState(false);

  const [drivers, setDrivers] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [trailers, setTrailers] = useState([]);

  const [formData, setFormData] = useState({
    trip_no: "",
    driver_id: "",
    co_driver_name: "",
    from_location: "",
    to_location: "",
    inspection_date: (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })(),
    inspection_time: new Date().toLocaleTimeString('en-GB', { hour12: false }).slice(0, 5),
    trip_type: "Pre-Trip",
    vehicle_make: "",
    truck_id: "",
    trailer_id: "",
    trailer_no: "",
    km_start: "",
    km_end: "",
    km_driven: 0,

    // Checklist
    engine_compartment: false,
    inside_cab: false,
    steering_mechanism: false,
    windshield_wipers: false,
    windshield_windows: false,
    rear_vision_mirrors: false,
    lights_reflectors: false,
    parking_service_brakes: false,
    airbrake_adjustment: false,
    driver_seatbelt: false,
    hydraulic_brake_fluid: false,
    unit_condition: false,
    horns: false,
    air_light_lines: false,
    coupling_device: false,
    tires: false,
    wheels_rims: false,
    emergency_equipment: false,
    load_security: false,
    fuel_system: false,
    exhaust_system: false,
    suspension_system: false,
    landing_gear: false,
    other_items: false,

    remarks: "",
    condition_okay: false,
    no_correction_needed: false,
    defects_corrected: false
  });

  const signatureWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);

  const initSignatureCanvas = useCallback(() => {
    const wrap = signatureWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.max(280, Math.floor(wrap.clientWidth));
    const h = SIGNATURE_PAD_HEIGHT;
    const ctx = canvas.getContext("2d");
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.25;
    ctx.strokeStyle = "#111";
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useLayoutEffect(() => {
    if (loading) return;
    initSignatureCanvas();
    const wrap = signatureWrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    let t;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (!isDrawingRef.current) initSignatureCanvas();
      }, 80);
    });
    ro.observe(wrap);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [loading, initSignatureCanvas]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const storedDriverId = localStorage.getItem('driverId');

      const [driversRes, trucksRes, trailersRes] = await Promise.all([
        axiosInstance.get('/driver/drivers'),
        axiosInstance.get('/driver/trucks'),
        axiosInstance.get('/driver/trailers').catch(() => ({ data: { success: true, data: [] } })),
      ]);

      if (driversRes.data.success) {
        const allDrivers = driversRes.data.data;
        if (storedDriverId) {
          setDrivers(allDrivers.filter(d => d.id.toString() === storedDriverId.toString()));
        } else {
          setDrivers(allDrivers);
        }
      }
      if (trucksRes.data.success) {
        const trucksData = trucksRes.data.data;
        setTrucks(trucksData);
        if (trucksData.length > 0) {
          setFormData(prev => ({ ...prev, truck_id: trucksData[0].id }));
        }
      }
      if (trailersRes.data.success && Array.isArray(trailersRes.data.data)) {
        setTrailers(trailersRes.data.data);
      }

      if (storedDriverId) {
        setFormData(prev => ({ ...prev, driver_id: storedDriverId }));
      }

    } catch (err) {
      setError("Failed to load initial data. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;

    setFormData(prev => {
      const newData = { ...prev, [name]: val };
      if (name === 'km_start' || name === 'km_end') {
        const start = parseInt(newData.km_start) || 0;
        const end = parseInt(newData.km_end) || 0;
        newData.km_driven = (end >= start) ? end - start : 0;
      }
      return newData;
    });
  };

  const handleTrailerChange = (e) => {
    const id = e.target.value;
    if (!id) {
      setFormData((prev) => ({ ...prev, trailer_id: "", trailer_no: "" }));
      return;
    }
    const tr = trailers.find((x) => String(x.id) === String(id));
    setFormData((prev) => ({
      ...prev,
      trailer_id: id,
      trailer_no: tr ? tr.trailer_number : prev.trailer_no,
    }));
  };

  const onSignaturePointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) { }
    const ctx = canvas.getContext("2d");
    const { x, y } = pointerPosInCanvas(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
  };

  const onSignaturePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { x, y } = pointerPosInCanvas(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const endSignatureStroke = (e) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    try {
      if (e?.currentTarget && e.pointerId != null) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch (_) { }
  };

  const clearSignature = () => {
    initSignatureCanvas();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const signature = canvasRef.current.toDataURL();
      const payload = { ...formData, driver_signature: signature };

      const response = await axiosInstance.post("/inspections/submit", payload);
      if (response.data.success) {
        setSuccessModal(true);
      }
    } catch (err) {
      setError("Submission failed. Check your data.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

  return (
    <Container fluid style={{ padding: "20px", backgroundColor: lightBackgroundColor, minHeight: "100vh" }}>
      <div className="mb-3 d-flex align-items-center gap-3">
        <Button variant="outline-dark" size="sm" onClick={() => navigate('/driver/inspection-history')}>← Back</Button>
        <h3 className="m-0" style={{ color: primaryColor, fontWeight: "bold" }}>DAILY VEHICLE INSPECTION</h3>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="shadow-sm border-0" style={{ backgroundColor: cardBg, borderRadius: "15px" }}>
        <Card.Body className="p-4">
          <Form onSubmit={handleSubmit}>
            <Row className="mb-4">
              <Col md={3}><Form.Group><Form.Label>TRIP NO.</Form.Label><Form.Control type="text" name="trip_no" value={formData.trip_no} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>DRIVER NAME</Form.Label>
                <Form.Select
                  name="driver_id"
                  value={formData.driver_id}
                  onChange={handleInputChange}
                  required
                  disabled={localStorage.getItem('driverId')}
                  style={{ backgroundColor: localStorage.getItem('driverId') ? '#e9ecef' : 'white' }}
                >
                  <option value="">Select Driver</option>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Form.Select>
              </Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>CO-DRIVER</Form.Label><Form.Control type="text" name="co_driver_name" value={formData.co_driver_name} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>DATE</Form.Label><Form.Control type="date" name="inspection_date" value={formData.inspection_date} onChange={handleInputChange} /></Form.Group></Col>
            </Row>

            <Row className="mb-4">
              <Col md={3}><Form.Group><Form.Label>FROM</Form.Label><Form.Control type="text" name="from_location" value={formData.from_location} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>TO</Form.Label><Form.Control type="text" name="to_location" value={formData.to_location} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>TRIP TYPE</Form.Label><div>
                <Form.Check inline type="radio" label="Pre-Trip" name="trip_type" value="Pre-Trip" checked={formData.trip_type === "Pre-Trip"} onChange={handleInputChange} />
                <Form.Check inline type="radio" label="Post-Trip" name="trip_type" value="Post-Trip" checked={formData.trip_type === "Post-Trip"} onChange={handleInputChange} />
              </div></Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>TIME</Form.Label><Form.Control type="time" name="inspection_time" value={formData.inspection_time} onChange={handleInputChange} /></Form.Group></Col>
            </Row>

            <h5 className="mb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>VEHICLE DETAILS</h5>
            <Row className="mb-4">
              <Col md={3}><Form.Group><Form.Label>TRUCK #</Form.Label>
                <Form.Select name="truck_id" value={formData.truck_id} onChange={handleInputChange} required>
                  <option value="">Select Truck</option>
                  {trucks.map(t => <option key={t.id} value={t.id}>{t.truck_number}</option>)}
                </Form.Select>
              </Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>MAKE</Form.Label><Form.Control type="text" name="vehicle_make" value={formData.vehicle_make} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={3}><Form.Group><Form.Label>TRAILER(S) #</Form.Label>
                <Form.Select value={formData.trailer_id} onChange={handleTrailerChange}>
                  <option value="">Select Trailer</option>
                  {trailers.map((tr) => (
                    <option key={tr.id} value={tr.id}>{tr.trailer_number}</option>
                  ))}
                </Form.Select>
                {trailers.length === 0 && (
                  <Form.Text className="text-muted">Admin adds trailers under Manage Trailers.</Form.Text>
                )}
              </Form.Group></Col>
            </Row>

            <Row className="mb-4">
              <Col md={4}><Form.Group><Form.Label>KM START</Form.Label><Form.Control type="number" name="km_start" value={formData.km_start} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={4}><Form.Group><Form.Label>KM END</Form.Label><Form.Control type="number" name="km_end" value={formData.km_end} onChange={handleInputChange} /></Form.Group></Col>
              <Col md={4}><Form.Group><Form.Label>KM DRIVEN</Form.Label><Form.Control type="text" value={formData.km_driven} readOnly className="bg-light" /></Form.Group></Col>
            </Row>

            <h5 className="mb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>CHECKLIST</h5>
            <Row className="mb-4">
              {INSPECTION_CHECKLIST_ITEMS.map(([name, label]) => (
                <Col md={4} key={name} className="mb-2">
                  <Form.Check type="checkbox" name={name} label={label} checked={formData[name]} onChange={handleInputChange} />
                </Col>
              ))}
            </Row>

            <h5 className="mb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>VEHICLE CONDITION</h5>
            <div className="mb-4 p-3 rounded border" style={{ backgroundColor: "rgba(41, 91, 82, 0.06)" }}>
              <Form.Check className="mb-2" type="checkbox" name="condition_okay" id="condition_okay" label="Vehicle Condition is Satisfactory" checked={formData.condition_okay} onChange={handleInputChange} />
              <Form.Check className="mb-2" type="checkbox" name="no_correction_needed" id="no_correction_needed" label="Defects do not need correction" checked={formData.no_correction_needed} onChange={handleInputChange} />
              <Form.Check type="checkbox" name="defects_corrected" id="defects_corrected" label="Defects corrected" checked={formData.defects_corrected} onChange={handleInputChange} />
            </div>

            <Form.Group className="mb-4">
              <Form.Label>REMARKS</Form.Label>
              <Form.Control as="textarea" rows={2} name="remarks" value={formData.remarks} onChange={handleInputChange} />
            </Form.Group>

            <Row className="mb-4">
              <Col md={6}>
                <Form.Label>SIGNATURE</Form.Label>
                <div
                  ref={signatureWrapRef}
                  style={{
                    border: "1px solid #ccc",
                    borderRadius: "8px",
                    background: "white",
                    touchAction: "none",
                    overscrollBehavior: "contain",
                    WebkitTouchCallout: "none",
                    userSelect: "none",
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    onPointerDown={onSignaturePointerDown}
                    onPointerMove={onSignaturePointerMove}
                    onPointerUp={endSignatureStroke}
                    onPointerCancel={endSignatureStroke}
                    style={{
                      cursor: "crosshair",
                      display: "block",
                      width: "100%",
                      touchAction: "none",
                      userSelect: "none",
                    }}
                  />
                  <div className="p-1 text-end"><Button variant="link" size="sm" onClick={clearSignature}>Clear</Button></div>
                </div>
              </Col>
            </Row>

            <Button type="submit" disabled={submitting} className="w-100 py-3 fw-bold" style={{ backgroundColor: primaryColor, border: "none" }}>
              {submitting ? <Spinner size="sm" /> : "SUBMIT REPORT"}
            </Button>
          </Form>
        </Card.Body>
      </Card>

      <Modal show={successModal} onHide={() => navigate('/driver/inspection-history')} centered>
        <Modal.Body className="text-center p-5">
          <div style={{ fontSize: "50px", color: "green" }}>✅</div>
          <h4 className="mt-3">Submission Success!</h4>
          <p className="text-muted">Your inspection report has been saved digitally.</p>
          <Button variant="success" onClick={() => navigate('/driver/inspection-history')}>Back to History</Button>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default DriverDailyInspection;

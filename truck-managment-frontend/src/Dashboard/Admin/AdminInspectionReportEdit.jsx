import React, { useState, useEffect } from "react";
import { Container, Card, Form, Button, Row, Col, Alert, Spinner } from "react-bootstrap";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

const primaryColor = "#295b52";
const lightBackgroundColor = "rgba(94, 172, 131, 0.15)";
const cardBg = "rgba(255,255,255,0.95)";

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

function boolVal(v) {
  return v === true || v === 1 || v === "1";
}

function formatTimeForInput(t) {
  if (t == null || t === "") return "";
  const s = String(t);
  return s.length >= 5 ? s.slice(0, 5) : s;
}

function formatDateForInput(d) {
  if (!d) return "";
  const s = typeof d === "string" ? d : d.toISOString?.();
  return s ? s.slice(0, 10) : "";
}

const AdminInspectionReportEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [drivers, setDrivers] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [trailers, setTrailers] = useState([]);
  const [driverName, setDriverName] = useState("");

  const [formData, setFormData] = useState(null);

  useEffect(() => {
    loadAll();
  }, [id]);

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [repRes, driversRes, trucksRes, trailersRes] = await Promise.all([
        axiosInstance.get(`/inspections/${id}`),
        axiosInstance.get("/admin/drivers"),
        axiosInstance.get("/admin/trucks"),
        axiosInstance.get("/admin/trailers").catch(() => ({ data: { success: true, data: [] } })),
      ]);

      if (!repRes.data.success || !repRes.data.data) {
        setError("Report not found.");
        setLoading(false);
        return;
      }

      const r = repRes.data.data;
      if (driversRes.data.success) setDrivers(driversRes.data.data || []);
      if (trucksRes.data.success) setTrucks(trucksRes.data.data || []);
      if (trailersRes.data.success) setTrailers(trailersRes.data.data || []);

      setDriverName(r.driver_name || "");

      setFormData({
        trip_no: r.trip_no || "",
        co_driver_name: r.co_driver_name || "",
        from_location: r.from_location || "",
        to_location: r.to_location || "",
        inspection_date: formatDateForInput(r.inspection_date),
        inspection_time: formatTimeForInput(r.inspection_time),
        trip_type: r.trip_type || "Pre-Trip",
        vehicle_make: r.vehicle_make || "",
        truck_id: r.truck_id != null ? String(r.truck_id) : "",
        trailer_id: r.trailer_id != null ? String(r.trailer_id) : "",
        trailer_no: r.trailer_no || "",
        km_start: r.km_start != null ? String(r.km_start) : "",
        km_end: r.km_end != null ? String(r.km_end) : "",
        remarks: r.remarks || "",
        condition_okay: boolVal(r.condition_okay),
        no_correction_needed: boolVal(r.no_correction_needed),
        defects_corrected: boolVal(r.defects_corrected),
        engine_compartment: boolVal(r.engine_compartment),
        inside_cab: boolVal(r.inside_cab),
        steering_mechanism: boolVal(r.steering_mechanism),
        windshield_wipers: boolVal(r.windshield_wipers),
        windshield_windows: boolVal(r.windshield_windows),
        rear_vision_mirrors: boolVal(r.rear_vision_mirrors),
        lights_reflectors: boolVal(r.lights_reflectors),
        parking_service_brakes: boolVal(r.parking_service_brakes),
        airbrake_adjustment: boolVal(r.airbrake_adjustment),
        driver_seatbelt: boolVal(r.driver_seatbelt),
        hydraulic_brake_fluid: boolVal(r.hydraulic_brake_fluid),
        unit_condition: boolVal(r.unit_condition),
        horns: boolVal(r.horns),
        air_light_lines: boolVal(r.air_light_lines),
        coupling_device: boolVal(r.coupling_device),
        tires: boolVal(r.tires),
        wheels_rims: boolVal(r.wheels_rims),
        emergency_equipment: boolVal(r.emergency_equipment),
        load_security: boolVal(r.load_security),
        fuel_system: boolVal(r.fuel_system),
        exhaust_system: boolVal(r.exhaust_system),
        suspension_system: boolVal(r.suspension_system),
        landing_gear: boolVal(r.landing_gear),
        other_items: boolVal(r.other_items),
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load report.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;
    setFormData((prev) => {
      if (!prev) return prev;
      return { ...prev, [name]: val };
    });
  };

  const handleTrailerChange = (e) => {
    const tid = e.target.value;
    if (!formData) return;
    if (!tid) {
      setFormData((prev) => ({ ...prev, trailer_id: "", trailer_no: "" }));
      return;
    }
    const tr = trailers.find((x) => String(x.id) === String(tid));
    setFormData((prev) => ({
      ...prev,
      trailer_id: tid,
      trailer_no: tr ? tr.trailer_number : prev.trailer_no,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData) return;
    setSaving(true);
    setError("");
    try {
      const start = parseInt(formData.km_start, 10) || 0;
      const end = parseInt(formData.km_end, 10) || 0;
      const payload = {
        trip_no: formData.trip_no || null,
        co_driver_name: formData.co_driver_name || null,
        from_location: formData.from_location || null,
        to_location: formData.to_location || null,
        inspection_date: formData.inspection_date,
        inspection_time: formData.inspection_time || null,
        trip_type: formData.trip_type,
        vehicle_make: formData.vehicle_make || null,
        truck_id: parseInt(formData.truck_id, 10),
        trailer_id: formData.trailer_id ? parseInt(formData.trailer_id, 10) : null,
        trailer_no: formData.trailer_no || null,
        km_start: start,
        km_end: end,
        km_driven: end >= start ? end - start : 0,
        remarks: formData.remarks || null,
        condition_okay: formData.condition_okay ? 1 : 0,
        no_correction_needed: formData.no_correction_needed ? 1 : 0,
        defects_corrected: formData.defects_corrected ? 1 : 0,
      };

      INSPECTION_CHECKLIST_ITEMS.forEach(([key]) => {
        payload[key] = formData[key] ? 1 : 0;
      });

      const res = await axiosInstance.put(`/inspections/${id}`, payload);
      if (res.data.success) {
        navigate(`/admin/inspection-report/${id}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center mt-5 pt-5">
        <Spinner animation="border" style={{ color: primaryColor }} />
      </div>
    );
  }

  if (!formData) {
    return (
      <Container className="mt-5">
        <Alert variant="danger">{error || "Unable to load report."}</Alert>
        <Button variant="outline-secondary" onClick={() => navigate("/admin/inspection-reports")}>
          Back to list
        </Button>
      </Container>
    );
  }

  return (
    <Container fluid style={{ padding: "20px", backgroundColor: lightBackgroundColor, minHeight: "100vh" }}>
      <div className="mb-3 d-flex align-items-center gap-3 flex-wrap">
        <Button variant="outline-secondary" size="sm" onClick={() => navigate("/admin/inspection-reports")}>
          ← Back to reports
        </Button>
        <h3 className="m-0" style={{ color: primaryColor, fontWeight: "bold" }}>
          EDIT INSPECTION #{id}
        </h3>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="shadow-sm border-0" style={{ backgroundColor: cardBg, borderRadius: "15px" }}>
        <Card.Body className="p-4">
          <p className="text-muted small mb-3">
            <strong>Driver:</strong> {driverName} (cannot be changed here)
          </p>
          <Form onSubmit={handleSubmit}>
            <Row className="mb-4">
              <Col md={3}>
                <Form.Group>
                  <Form.Label>TRIP NO.</Form.Label>
                  <Form.Control type="text" name="trip_no" value={formData.trip_no} onChange={handleInputChange} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>CO-DRIVER</Form.Label>
                  <Form.Control type="text" name="co_driver_name" value={formData.co_driver_name} onChange={handleInputChange} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>DATE</Form.Label>
                  <Form.Control type="date" name="inspection_date" value={formData.inspection_date} onChange={handleInputChange} required />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>TIME</Form.Label>
                  <Form.Control type="time" name="inspection_time" value={formData.inspection_time} onChange={handleInputChange} />
                </Form.Group>
              </Col>
            </Row>

            <Row className="mb-4">
              <Col md={3}>
                <Form.Group>
                  <Form.Label>FROM</Form.Label>
                  <Form.Control type="text" name="from_location" value={formData.from_location} onChange={handleInputChange} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>TO</Form.Label>
                  <Form.Control type="text" name="to_location" value={formData.to_location} onChange={handleInputChange} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>TRIP TYPE</Form.Label>
                  <div>
                    <Form.Check
                      inline
                      type="radio"
                      label="Pre-Trip"
                      name="trip_type"
                      value="Pre-Trip"
                      checked={formData.trip_type === "Pre-Trip"}
                      onChange={handleInputChange}
                    />
                    <Form.Check
                      inline
                      type="radio"
                      label="Post-Trip"
                      name="trip_type"
                      value="Post-Trip"
                      checked={formData.trip_type === "Post-Trip"}
                      onChange={handleInputChange}
                    />
                  </div>
                </Form.Group>
              </Col>
            </Row>

            <h5 className="mb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>
              VEHICLE DETAILS
            </h5>
            <Row className="mb-4">
              <Col md={3}>
                <Form.Group>
                  <Form.Label>TRUCK #</Form.Label>
                  <Form.Select name="truck_id" value={formData.truck_id} onChange={handleInputChange} required>
                    <option value="">Select Truck</option>
                    {trucks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.truck_number}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>MAKE</Form.Label>
                  <Form.Control type="text" name="vehicle_make" value={formData.vehicle_make} onChange={handleInputChange} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>TRAILER(S) #</Form.Label>
                  <Form.Select value={formData.trailer_id} onChange={handleTrailerChange}>
                    <option value="">Select Trailer</option>
                    {trailers.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.trailer_number}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Row className="mb-4">
              <Col md={4}>
                <Form.Group>
                  <Form.Label>KM START</Form.Label>
                  <Form.Control type="number" name="km_start" value={formData.km_start} onChange={handleInputChange} />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>KM END</Form.Label>
                  <Form.Control type="number" name="km_end" value={formData.km_end} onChange={handleInputChange} />
                </Form.Group>
              </Col>
            </Row>

            <h5 className="mb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>
              CHECKLIST
            </h5>
            <Row className="mb-4">
              {INSPECTION_CHECKLIST_ITEMS.map(([name, label]) => (
                <Col md={4} key={name} className="mb-2">
                  <Form.Check type="checkbox" name={name} label={label} checked={formData[name]} onChange={handleInputChange} />
                </Col>
              ))}
            </Row>

            <h5 className="mb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>
              VEHICLE CONDITION
            </h5>
            <div className="mb-4 p-3 rounded border" style={{ backgroundColor: "rgba(41, 91, 82, 0.06)" }}>
              <Form.Check
                className="mb-2"
                type="checkbox"
                name="condition_okay"
                id="condition_okay"
                label="Vehicle Condition is Satisfactory"
                checked={formData.condition_okay}
                onChange={handleInputChange}
              />
              <Form.Check
                className="mb-2"
                type="checkbox"
                name="no_correction_needed"
                id="no_correction_needed"
                label="Defects do not need correction"
                checked={formData.no_correction_needed}
                onChange={handleInputChange}
              />
              <Form.Check
                type="checkbox"
                name="defects_corrected"
                id="defects_corrected"
                label="Defects corrected"
                checked={formData.defects_corrected}
                onChange={handleInputChange}
              />
            </div>

            <Form.Group className="mb-4">
              <Form.Label>REMARKS</Form.Label>
              <Form.Control as="textarea" rows={2} name="remarks" value={formData.remarks} onChange={handleInputChange} />
            </Form.Group>

            <div className="d-flex gap-2 flex-wrap">
              <Button type="submit" disabled={saving} style={{ backgroundColor: primaryColor, border: "none" }}>
                {saving ? <Spinner size="sm" animation="border" /> : "Save changes"}
              </Button>
              <Button type="button" variant="outline-secondary" onClick={() => navigate(`/admin/inspection-report/${id}`)}>
                Cancel
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminInspectionReportEdit;

import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, CheckCircle2, RefreshCw, ScanLine, XCircle } from "lucide-react";
import api from "./api";

const scannerRegionId = "campus-connect-qr-reader";

export default function CheckInScanner({ onCheckIn }) {
  const scannerRef = useRef(null);
  const busyRef = useRef(false);
  const [cameras, setCameras] = useState([]);
  const [cameraId, setCameraId] = useState("");
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    let mounted = true;
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (!mounted) return;
        setCameras(devices);
        if (devices.length) {
          const rearCamera = devices.find((device) => /back|rear|environment/i.test(device.label));
          setCameraId((rearCamera || devices[0]).id);
        }
      })
      .catch(() => {
        if (mounted) setMessage("Camera access is unavailable. Allow camera permission and use localhost or HTTPS.");
      });

    return () => {
      mounted = false;
      const scanner = scannerRef.current;
      if (scanner?.isScanning) scanner.stop().catch(() => {});
    };
  }, []);

  async function stopScanner() {
    const scanner = scannerRef.current;
    if (scanner?.isScanning) {
      try { await scanner.stop(); } catch { /* scanner may already be stopped */ }
    }
    setRunning(false);
  }

  async function startScanner(selectedCamera = cameraId) {
    if (!selectedCamera) {
      setMessage("No camera found. Connect a webcam or allow camera access in your browser.");
      return;
    }
    setMessage("");
    setResult(null);
    busyRef.current = false;
    try {
      if (!scannerRef.current) scannerRef.current = new Html5Qrcode(scannerRegionId, { verbose: false });
      if (scannerRef.current.isScanning) await scannerRef.current.stop();
      await scannerRef.current.start(
        selectedCamera,
        { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
        async (decodedText) => {
          if (busyRef.current) return;
          busyRef.current = true;
          setLoading(true);
          setMessage("QR detected. Validating ticket...");
          try {
            await scannerRef.current.pause(true);
            const { data } = await api.post("/tickets/check-in", { token: decodedText.trim() });
            setResult(data);
            setMessage(data.message || "Check-in successful");
            onCheckIn?.();
          } catch (error) {
            setResult(null);
            setMessage(error.response?.data?.message || "Could not validate this QR ticket.");
          } finally {
            setLoading(false);
          }
        },
        () => {}
      );
      setRunning(true);
    } catch (error) {
      setRunning(false);
      setMessage(error?.message || "Could not start the camera. Check browser camera permissions.");
    }
  }

  async function scanNext() {
    setResult(null);
    setMessage("");
    busyRef.current = false;
    try {
      if (scannerRef.current?.isScanning) await scannerRef.current.resume();
      else await startScanner();
      setRunning(true);
    } catch {
      await startScanner();
    }
  }

  async function changeCamera(nextId) {
    setCameraId(nextId);
    if (running) {
      await stopScanner();
      await startScanner(nextId);
    }
  }

  return (
    <section className="panel checkin-panel">
      <div className="checkin-heading">
        <div><span className="eyebrow">ATTENDANCE</span><h3><ScanLine size={20}/> QR check-in scanner</h3><p className="muted">Scan a student's digital ticket using a laptop webcam or mobile camera.</p></div>
        <span className={`scanner-state ${running ? "active" : ""}`}>{running ? "Camera active" : "Camera stopped"}</span>
      </div>
      <div className="scanner-layout">
        <div className="scanner-frame">
          <div id={scannerRegionId} />
          {!running && <div className="scanner-placeholder"><Camera size={34}/><b>Camera preview</b><span>Start the scanner and allow camera access.</span></div>}
        </div>
        <div className="scanner-controls">
          <label>Camera device
            <select value={cameraId} onChange={(event) => changeCamera(event.target.value)} disabled={!cameras.length || loading}>
              {cameras.length ? cameras.map((camera, index) => <option key={camera.id} value={camera.id}>{camera.label || `Camera ${index + 1}`}</option>) : <option value="">No camera detected</option>}
            </select>
          </label>
          {!running ? <button className="btn btn-primary" onClick={() => startScanner()} disabled={!cameraId || loading}><Camera size={16}/> Start scanner</button> : <button className="btn btn-ghost scanner-stop" onClick={stopScanner} disabled={loading}><CameraOff size={16}/> Stop scanner</button>}
          {message && <div className={`scanner-message ${result ? "success" : ""}`}>{result ? <CheckCircle2 size={18}/> : loading ? <RefreshCw size={18} className="spin"/> : <XCircle size={18}/>}<span>{message}</span></div>}
          {result && <div className="attendee-result"><b>{result.attendee?.name || "Attendee"}</b><span>{result.attendee?.rollNumber || result.attendee?.email || ""}</span><strong>{result.event?.title}</strong><small>Checked in: {new Date(result.checkedInAt).toLocaleString()}</small></div>}
          {result && <button className="btn btn-primary" onClick={scanNext}><ScanLine size={16}/> Scan next ticket</button>}
          <p className="scanner-hint">Tip: On a phone, choose the rear camera. Camera access works on localhost or an HTTPS website.</p>
        </div>
      </div>
    </section>
  );
}

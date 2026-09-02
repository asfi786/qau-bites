import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { CheckCircle2, Clock, MapPin, Bike, Store, Home, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

// Custom Map Leaflet Markers using HTML SVG icons
const createCustomIcon = (color, svgPath) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 38px;
        height: 38px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 15px rgba(0,0,0,0.5);
        border: 2px solid #ffffff;
      ">
        ${svgPath}
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20]
  });
};

const hutIcon = createCustomIcon('#d97706', '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="m2 7 10-5 10 5v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><path d="M12 22V12"/></svg>');
const hostelIcon = createCustomIcon('#059669', '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>');
const riderIcon = createCustomIcon('#06b6d4', '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M5.5 17a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M18.5 17a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M15 6h1a2 2 0 0 1 2 2v4"/><path d="M12 17V9l-3 3"/></svg>');

// Helper to auto-recenter map when rider moves
function RecenterMap({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords && coords.lat && coords.lng) {
      map.setView([coords.lat, coords.lng], map.getZoom());
    }
  }, [coords, map]);
  return null;
}

export default function LiveTracker({ order }) {
  const [riderLocation, setRiderLocation] = useState(order?.riderLocation || { lat: 33.7475, lng: 73.1385 });

  useEffect(() => {
    if (order?.riderLocation) {
      setRiderLocation(order.riderLocation);
    }

    if (order?.status === 'Delivered') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }, [order?.riderLocation, order?.status]);

  if (!order) return null;

  const STATUS_STEPS = [
    { label: 'Placed', icon: Clock, desc: 'Order sent to hut' },
    { label: 'Accepted by Hut', icon: Store, desc: 'Hut confirmed order' },
    { label: 'Preparing', icon: Store, desc: 'Cooking food' },
    { label: 'Ready for Pickup', icon: Store, desc: 'Food packed' },
    { label: 'Accepted by Rider', icon: Bike, desc: 'Rider assigned' },
    { label: 'Picked Up', icon: Bike, desc: 'Picked from hut' },
    { label: 'On the Way', icon: Bike, desc: 'En route to hostel' },
    { label: 'Delivered', icon: Home, desc: 'Order completed' }
  ];

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.label === order.status);

  // Approximate QAU Coordinates for map visualization
  const hutCoords = [33.7482, 73.1370];
  const hostelCoords = [33.7445, 73.1390];
  const currentRiderCoords = [riderLocation.lat, riderLocation.lng];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-6">
      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-mono">Order #{order.id}</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {order.status}
            </span>
          </div>
          <h3 className="text-lg font-bold text-white mt-1">{order.hutName}</h3>
          <p className="text-xs text-slate-400">Delivering to: <strong className="text-slate-200">{order.hostelName}</strong> (Room {order.roomNumber})</p>
        </div>

        {order.riderName && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
              🛵
            </div>
            <div className="text-xs">
              <p className="text-slate-400 font-medium">Delivery Rider</p>
              <p className="font-semibold text-white">{order.riderName}</p>
            </div>
          </div>
        )}
      </div>

      {/* Progress Stepper Bar */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">Live Order Progress</h4>
        <div className="relative flex items-center justify-between">
          {/* Background Bar */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-800 -translate-y-1/2 -z-0" />
          {/* Active Fill Bar */}
          <div
            className="absolute top-1/2 left-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400 -translate-y-1/2 transition-all duration-500 -z-0"
            style={{ width: `${Math.max(0, (currentStepIndex / (STATUS_STEPS.length - 1)) * 100)}%` }}
          />

          {STATUS_STEPS.map((step, idx) => {
            const isCompleted = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div key={step.label} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    isCurrent
                      ? 'bg-emerald-500 text-slate-950 ring-4 ring-emerald-500/30 scale-110 glow-emerald-sm'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-500 border border-slate-700'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>
                <p className={`text-[10px] font-medium mt-2 hidden sm:block ${isCurrent ? 'text-emerald-400 font-bold' : isCompleted ? 'text-slate-300' : 'text-slate-600'}`}>
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive QAU Campus Map Tracking */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium flex items-center space-x-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>QAU Campus GPS Live Map</span>
          </span>
          <span className="text-cyan-400 font-mono text-[11px] animate-pulse">
            ● Rider GPS Active
          </span>
        </div>

        <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-800 shadow-inner relative">
          <MapContainer
            center={currentRiderCoords}
            zoom={15}
            scrollWheelZoom={false}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <RecenterMap coords={riderLocation} />

            {/* Hut Marker */}
            <Marker position={hutCoords} icon={hutIcon}>
              <Popup>
                <div className="text-xs">
                  <strong className="text-amber-400">{order.hutName}</strong>
                  <p className="text-slate-300 mt-0.5">Order Pickup Point</p>
                </div>
              </Popup>
            </Marker>

            {/* Hostel Marker */}
            <Marker position={hostelCoords} icon={hostelIcon}>
              <Popup>
                <div className="text-xs">
                  <strong className="text-emerald-400">{order.hostelName}</strong>
                  <p className="text-slate-300 mt-0.5">Room #{order.roomNumber}</p>
                </div>
              </Popup>
            </Marker>

            {/* Rider Live Position Marker */}
            <Marker position={currentRiderCoords} icon={riderIcon}>
              <Popup>
                <div className="text-xs">
                  <strong className="text-cyan-400">{order.riderName || 'Delivery Rider'}</strong>
                  <p className="text-slate-300 mt-0.5">Live Delivery Position</p>
                </div>
              </Popup>
            </Marker>

            {/* Polyline route line */}
            <Polyline positions={[hutCoords, currentRiderCoords, hostelCoords]} color="#10b981" weight={3} dashArray="6, 6" />
          </MapContainer>
        </div>
      </div>
    </div>
  );
}

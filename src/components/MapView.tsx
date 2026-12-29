"use client";

import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { divIcon } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { formatDate, type Session } from "@/data/mockData";
import { ContactDisclosure } from "./Contact";

const pin = divIcon({ className: "map-pin", iconSize: [24, 24], iconAnchor: [12, 24], popupAnchor: [0, -22] });

function FitSessions({ sessions }: { sessions: Session[] }) {
  const map = useMap();

  useEffect(() => {
    if (sessions.length) {
      map.fitBounds(sessions.map(({ coordinates }) => coordinates), { padding: [32, 32], maxZoom: 12, animate: false });
    }
  }, [map, sessions]);

  return null;
}

export default function MapView({ sessions, onReview }: { sessions: Session[]; onReview: (session: Session) => void }) {
  const locations = new Map<string, Session[]>();
  for (const session of sessions) {
    const key = session.coordinates.join(",");
    locations.set(key, [...(locations.get(key) ?? []), session]);
  }

  return (
    <MapContainer className="session-map" center={[45.50, -73.44]} zoom={10} scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitSessions sessions={sessions} />
      {[...locations].map(([key, listings]) => (
        <Marker key={key} position={listings[0].coordinates} icon={pin} title={listings[0].gym}>
          <Popup>
            <strong>{listings[0].gym}</strong><br />
            {listings[0].address}
            {listings.map((session) => (
              <div className="mt-2 border-t border-gray-300 pt-2" key={session.id}>
                <strong className="wrap-break-word">{session.title ?? `${session.discipline} ${session.type}`}</strong><br />
                {session.title && <>{session.discipline} · {session.type}<br /></>}
                {formatDate(session.date)} · {session.time} · ${session.fee}
                {session.approximateLocation && <div>Approximate map pin</div>}
                {session.notes && <p className="wrap-break-word whitespace-pre-wrap">{session.notes}</p>}
                <div className="mt-2 flex flex-wrap items-start gap-2">
                  <ContactDisclosure contact={session.contact} />
                  <Button variant="outline" className="contact-link" onClick={() => onReview(session)}>Leave Review</Button>
                </div>
              </div>
            ))}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

import React, { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import { MapPin } from 'lucide-react';
import { TILE_ATTRIBUTION, TILE_URL } from '../../utils/mapTiles.js';

/**
 * Story 21.1: bản đồ thu nhỏ KHÔNG tương tác (chỉ để nhìn), ghim cắm đúng tâm = điểm gợi ý vừa chọn.
 * Muốn chỉnh → mở LocationPicker. Leaflet tải lười như các bản đồ khác.
 */
export const MiniMapPreview: React.FC<{ coordinates: [number, number] }> = ({ coordinates }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const [lng, lat] = coordinates;

  useEffect(() => {
    let disposed = false;
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([{ default: L }]) => {
      if (disposed || !containerRef.current) return;
      if (!mapRef.current) {
        const off = { dragging: false, zoomControl: false, scrollWheelZoom: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false };
        mapRef.current = L.map(containerRef.current, { ...off, attributionControl: true });
        L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(mapRef.current);
        mapRef.current.attributionControl.setPrefix(false);
      }
      mapRef.current.setView([lat, lng], 17);
    });
    return () => {
      disposed = true;
    };
  }, [lat, lng]);

  useEffect(() => () => void mapRef.current?.remove(), []);

  return (
    <div className="relative h-40 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
      <div ref={containerRef} className="w-full h-full" aria-hidden />
      <MapPin className="absolute left-1/2 top-1/2 z-[500] w-8 h-8 -translate-x-1/2 -translate-y-full text-rose-600 fill-rose-600/25 drop-shadow pointer-events-none" aria-hidden />
    </div>
  );
};

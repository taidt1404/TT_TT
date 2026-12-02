"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { MemoryMapPin } from "@/modules/bucket-map/types";
import { getTodayIsoVietnam } from "@/modules/journey/counters";

const VIETNAM_DEFAULT_CENTER: [number, number] = [16.047, 108.206];
const VIETNAM_DEFAULT_ZOOM = 6;

function formatPinDate(happenedAt: string): string {
  const parsed = new Date(happenedAt);
  if (Number.isNaN(parsed.getTime())) {
    return happenedAt;
  }
  return getTodayIsoVietnam(parsed);
}

function buildPinPopupElement(pin: MemoryMapPin): HTMLElement {
  const container = document.createElement("div");
  container.className = "min-w-[180px] space-y-1.5 text-[#2D2622]";

  const titleEl = document.createElement("p");
  titleEl.className = "font-serif-editorial text-sm font-semibold text-[#2D2622]";
  titleEl.textContent = pin.title;
  container.appendChild(titleEl);

  if (pin.locationName) {
    const locationEl = document.createElement("p");
    locationEl.className = "text-xs text-[#786B63]";
    locationEl.textContent = pin.locationName;
    container.appendChild(locationEl);
  }

  const dateEl = document.createElement("p");
  dateEl.className = "text-xs font-medium text-[#786B63]";
  dateEl.textContent = formatPinDate(pin.happenedAt);
  container.appendChild(dateEl);

  const linkEl = document.createElement("a");
  linkEl.setAttribute("href", `/memories/${encodeURIComponent(pin.id)}`);
  linkEl.className =
    "inline-block pt-0.5 text-xs font-semibold text-[#C86D5B] underline-offset-2 hover:underline";
  linkEl.textContent = "Xem kỷ niệm →";
  container.appendChild(linkEl);

  return container;
}

/**
 * Interactive Leaflet + OpenStreetMap view for geo-tagged memories.
 */
export function MemoriesMap({ pins }: { pins: MemoryMapPin[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: import("leaflet").Map | null = null;

    async function initMap() {
      const leafletMod = await import("leaflet");
      if (cancelled || !container) return;

      const L = (leafletMod.default ?? leafletMod) as typeof import("leaflet");

      map = L.map(container, {
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      if (pins.length === 0) {
        map.setView(VIETNAM_DEFAULT_CENTER, VIETNAM_DEFAULT_ZOOM);
        return;
      }

      const latLngs: [number, number][] = [];

      for (const pin of pins) {
        const pinColor =
          pin.visibility === "owner_only" ? "#5C5470" : "#C86D5B";
        const iconEl = document.createElement("div");
        iconEl.style.width = "18px";
        iconEl.style.height = "18px";
        iconEl.style.borderRadius = "9999px";
        iconEl.style.backgroundColor = pinColor;
        iconEl.style.border = "2.5px solid #FFFFFF";
        iconEl.style.boxShadow = "0 2px 6px rgba(45, 38, 34, 0.35)";

        const icon = L.divIcon({
          className: "couple-memory-pin",
          html: iconEl,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          popupAnchor: [0, -10],
        });

        const marker = L.marker([pin.latitude, pin.longitude], { icon });
        marker.bindPopup(buildPinPopupElement(pin));
        marker.addTo(map);
        latLngs.push([pin.latitude, pin.longitude]);
      }

      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
    }

    void initMap();

    return () => {
      cancelled = true;
      if (map) {
        map.remove();
        map = null;
      }
    };
  }, [pins]);

  const hasSecretPin = pins.some((pin) => pin.visibility === "owner_only");

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        data-testid="memories-map-container"
        aria-label="Bản đồ Kỷ niệm"
        className="relative z-0 min-h-[420px] w-full overflow-hidden rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0]"
      />

      {pins.length === 0 ? (
        <p className="text-center text-xs text-[#786B63]">
          Chưa có kỷ niệm nào gắn tọa độ bản đồ. Hãy thêm vĩ độ và kinh độ khi ghi kỷ niệm để đánh dấu địa điểm.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#786B63]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-white bg-[#C86D5B] shadow-xs" />
            Kỷ niệm chung
          </span>
          {hasSecretPin && (
            <span className="inline-flex items-center gap-1.5 text-[#5C5470]">
              <span className="h-3 w-3 rounded-full border border-white bg-[#5C5470] shadow-xs" />
              Kỷ niệm riêng tư
            </span>
          )}
        </div>
      )}
    </div>
  );
}

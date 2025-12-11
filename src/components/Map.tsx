'use client';

import React, { useEffect, useRef } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

interface Location {
  lat: number;
  lng: number;
  name: string;
}

interface TomTomRoute {
  summary: {
    lengthInMeters: number;
    travelTimeInSeconds: number;
    trafficDelayInSeconds?: number;
    departureTime: string;
    arrivalTime: string;
  };
  legs: Array<{
    summary: {
      lengthInMeters: number;
      travelTimeInSeconds: number;
      trafficDelayInSeconds?: number;
    };
    points: Array<{
      latitude: number;
      longitude: number;
    }>;
  }>;
  guidance?: {
    instructions: Array<{
      message: string;
      maneuver: string;
      point: [number, number];
      distance: number;
      time: number;
    }>;
  };
}

interface MapProps {
  route: TomTomRoute | null;
  waypoints: Location[];
  onLocationSelect: (lat: number, lng: number) => void;
}

const Map: React.FC<MapProps> = ({ route, waypoints, onLocationSelect }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    console.log('Google Maps API Key:', process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
    if (!mapInstance.current) {
      setOptions({
        key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        libraries: ['maps'],
      });

      importLibrary('maps')
        .then(() => {
          if (mapRef.current && !mapInstance.current) {
            const center = waypoints.length > 0 ? { lat: waypoints[0].lat, lng: waypoints[0].lng } : { lat: 12.9716, lng: 77.5946 }; // Default to Bengaluru

            mapInstance.current = new google.maps.Map(mapRef.current, {
              center,
              zoom: 12,
              mapTypeControl: false,
              streetViewControl: false,
              fullscreenControl: false,
            });

            // Add click listener for location selection
            mapInstance.current.addListener('click', (event: google.maps.MapMouseEvent) => {
              if (event.latLng) {
                onLocationSelect(event.latLng.lat(), event.latLng.lng());
              }
            });
          }
        })
        .catch((error) => {
          console.error('Error loading Google Maps library:', error);
        });
    }
  }, [waypoints, onLocationSelect]);

  // Update markers when waypoints change
  useEffect(() => {
    if (!mapInstance.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Add new markers
    waypoints.forEach((waypoint, index) => {
      const marker = new google.maps.Marker({
        position: { lat: waypoint.lat, lng: waypoint.lng },
        map: mapInstance.current!,
        title: waypoint.name,
        label: (index + 1).toString(),
      });
      markersRef.current.push(marker);
    });
  }, [waypoints]);

  // Update route polyline when route changes
  useEffect(() => {
    if (!mapInstance.current) return;

    // Clear existing polyline
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
    }

    if (route && route.legs.length > 0) {
      const path: google.maps.LatLng[] = [];

      route.legs.forEach(leg => {
        leg.points.forEach(point => {
          path.push(new google.maps.LatLng(point.latitude, point.longitude));
        });
      });

      polylineRef.current = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#FF0000',
        strokeOpacity: 1.0,
        strokeWeight: 3,
        map: mapInstance.current,
      });

      // Fit bounds to show the entire route
      const bounds = new google.maps.LatLngBounds();
      path.forEach(latLng => bounds.extend(latLng));
      mapInstance.current.fitBounds(bounds);
    }
  }, [route]);

  return <div ref={mapRef} className="w-full h-full min-h-[400px] rounded-lg" />;
};

export default Map;

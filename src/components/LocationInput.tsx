'use client';

import React, { useState, useEffect } from 'react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { Label } from './ui/label';

interface LocationInputProps {
  label: string;
  onSelect: (location: { name: string; lat: number; lng: number }) => void;
  initialValue?: string;
}

const bengaluruLocations = [
  { name: 'MG Road', lat: 12.9754, lng: 77.6051 },
  { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  { name: 'Indiranagar', lat: 12.9716, lng: 77.6413 },
  { name: 'Whitefield', lat: 12.9699, lng: 77.7490 },
  { name: 'Jayanagar', lat: 12.9250, lng: 77.5938 },
  { name: 'Electronic City', lat: 12.8440, lng: 77.6600 },
  { name: 'Hebbal', lat: 13.0358, lng: 77.5970 },
  { name: 'Rajajinagar', lat: 13.0000, lng: 77.5500 },
  { name: 'Yelahanka', lat: 13.1000, lng: 77.6000 },
  { name: 'Banashankari', lat: 12.9250, lng: 77.5600 },
];

const LocationInput: React.FC<LocationInputProps> = ({ label, onSelect, initialValue = '' }) => {
  const [selectedLocation, setSelectedLocation] = useState<string>(initialValue);

  useEffect(() => {
    if (selectedLocation) {
      const location = bengaluruLocations.find((loc) => loc.name === selectedLocation);
      if (location) {
        onSelect(location);
      }
    }
  }, [selectedLocation, onSelect]);

  useEffect(() => {
    setSelectedLocation(initialValue);
  }, [initialValue]);

  return (
    <div className="relative w-full">
      <Label>{label}</Label>
      <Select value={selectedLocation} onValueChange={setSelectedLocation}>
        <SelectTrigger>
          <SelectValue placeholder="Select location" />
        </SelectTrigger>
        <SelectContent>
          {bengaluruLocations.map((location) => (
            <SelectItem key={location.name} value={location.name}>
              {location.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default LocationInput;

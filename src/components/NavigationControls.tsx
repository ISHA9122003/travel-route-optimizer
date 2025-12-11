'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

interface NavigationControlsProps {
  routeType: 'fastest' | 'shortest' | 'eco' | 'balanced';
  onRouteTypeChange: (type: 'fastest' | 'shortest' | 'eco' | 'balanced') => void;
  onRecalculateRoute: () => void;
  onShowSettings: () => void;
  currentLocation: { lat: number; lng: number } | undefined;
}

const NavigationControls: React.FC<NavigationControlsProps> = ({
  routeType,
  onRouteTypeChange,
  onRecalculateRoute,
  onShowSettings,
  currentLocation,
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Controls</CardTitle>
        <CardDescription>Navigation and route options</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Route Type</Label>
          <RadioGroup value={routeType} onValueChange={onRouteTypeChange}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="fastest" id="fastest" />
              <Label htmlFor="fastest">Fastest</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="shortest" id="shortest" />
              <Label htmlFor="shortest">Shortest</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="eco" id="eco" />
              <Label htmlFor="eco">Eco-Friendly</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="balanced" id="balanced" />
              <Label htmlFor="balanced">Balanced</Label>
            </div>
          </RadioGroup>
        </div>

        <div className="space-y-2">
          <Button onClick={onRecalculateRoute} variant="outline" className="w-full">
            Recalculate Route
          </Button>
          <Button onClick={onShowSettings} variant="outline" className="w-full">
            Settings
          </Button>
        </div>

        {currentLocation && (
          <div className="text-sm text-muted-foreground">
            Current Location: {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default NavigationControls;

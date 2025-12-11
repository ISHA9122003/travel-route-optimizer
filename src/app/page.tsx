"use client"

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import NavigationPanel from '@/components/NavigationPanel';
import NavigationControls from '@/components/NavigationControls';

const MapComponent = dynamic(() => import('@/components/Map'), { ssr: false });

// API Configuration
const TOMTOM_API_KEY = process.env.NEXT_PUBLIC_TOMTOM_API_KEY || '';

// TomTom Route Types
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

interface Location {
  lat: number;
  lng: number;
  name: string;
}

interface UserPreferences {
  vehicleType: 'car' | 'truck' | 'bike' | 'pedestrian';
  fuelType: 'petrol' | 'diesel' | 'electric';
  fuelEfficiency: number; // km per liter or per charge
  avoidTolls: boolean;
  avoidHighways: boolean;
  avoidFerries: boolean;
  avoidUnpaved: boolean;
  timePreference: 'now' | 'departure' | 'arrival';
  departureTime?: string;
  scenicRoutes: boolean;
}

// Predefined Bengaluru locations for easy selection
const BENGALURU_LOCATIONS: Location[] = [
  { lat: 12.9758, lng: 77.6033, name: 'MG Road' },
  { lat: 12.9698, lng: 77.7500, name: 'Whitefield' },
  { lat: 12.9352, lng: 77.6245, name: 'Koramangala' },
  { lat: 12.9784, lng: 77.6408, name: 'Indiranagar' },
  { lat: 12.9299, lng: 77.5824, name: 'Jayanagar' },
  { lat: 12.9882, lng: 77.5549, name: 'Rajajinagar' },
  { lat: 13.0033, lng: 77.5649, name: 'Malleswaram' },
  { lat: 13.0389, lng: 77.5917, name: 'Hebbal' },
  { lat: 13.1007, lng: 77.5963, name: 'Yelahanka' },
  { lat: 12.8452, lng: 77.6602, name: 'Electronic City' },
];

// TomTom Routing API call
const calculateRoute = async (
  waypoints: Location[],
  routeType: 'fastest' | 'shortest' | 'eco' | 'balanced' = 'fastest',
  preferences: UserPreferences
): Promise<TomTomRoute | null> => {
  try {
    if (waypoints.length < 2) return null;

    const baseUrl = 'https://api.tomtom.com/routing/1/calculateRoute';
    const locations = waypoints.map(wp => `${wp.lat},${wp.lng}`).join(':');

    // Map route types to TomTom parameters
    let routeTypeParam = 'fastest';
    switch (routeType) {
      case 'fastest':
        routeTypeParam = 'fastest';
        break;
      case 'shortest':
        routeTypeParam = 'shortest';
        break;
      case 'eco':
        routeTypeParam = 'eco';
        break;
      case 'balanced':
        routeTypeParam = 'balanced';
        break;
    }

    const params = new URLSearchParams({
      key: TOMTOM_API_KEY,
      routeType: routeTypeParam,
      traffic: 'true',
      instructionsType: 'text',
      language: 'en-US',
      computeTravelTimeFor: 'all',
      sectionType: 'traffic',
    });

    // Apply preferences
    if (preferences.avoidTolls) {
      params.append('avoid', 'tollRoads');
    }
    if (preferences.avoidHighways) {
      params.append('avoid', 'motorways');
    }
    if (preferences.avoidFerries) {
      params.append('avoid', 'ferries');
    }
    if (preferences.avoidUnpaved) {
      params.append('avoid', 'unpavedRoads');
    }

    // Vehicle type
    if (preferences.vehicleType === 'pedestrian') {
      params.set('travelMode', 'pedestrian');
    } else if (preferences.vehicleType === 'bike') {
      params.set('travelMode', 'bicycle');
    } else {
      params.set('travelMode', 'car');
    }

    // Time preference
    if (preferences.timePreference === 'departure' && preferences.departureTime) {
      params.append('departAt', preferences.departureTime);
    }

    const response = await fetch(`${baseUrl}/${locations}/json?${params}`);

    if (!response.ok) {
      throw new Error(`Routing API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.routes || data.routes.length === 0) {
      return null;
    }

    return data.routes[0];
  } catch (error) {
    console.error('Route calculation error:', error);
    return null;
  }
};

const TravelRouteOptimizer: React.FC = () => {
  const [route, setRoute] = useState<TomTomRoute | null>(null);
  const [waypoints, setWaypoints] = useState<Location[]>([BENGALURU_LOCATIONS[0], BENGALURU_LOCATIONS[1]]);
  const [routeType, setRouteType] = useState<'fastest' | 'shortest' | 'eco' | 'balanced'>('fastest');
  const [preferences, setPreferences] = useState<UserPreferences>({
    vehicleType: 'car',
    fuelType: 'petrol',
    fuelEfficiency: 15, // km/l
    avoidTolls: false,
    avoidHighways: false,
    avoidFerries: false,
    avoidUnpaved: false,
    timePreference: 'now',
    scenicRoutes: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | undefined>(undefined);

  // Calculate route when parameters change
  const handleCalculateRoute = async () => {
    setIsLoading(true);
    try {
      const newRoute = await calculateRoute(waypoints, routeType, preferences);
      setRoute(newRoute);
      setCurrentStep(0);
    } catch (error) {
      console.error('Failed to calculate route:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Navigation functions
  const handleStartNavigation = () => {
    setIsNavigating(true);
    setCurrentStep(0);
  };

  const handleStopNavigation = () => {
    setIsNavigating(false);
    setCurrentStep(0);
  };

  const handleStepClick = (stepIndex: number) => {
    setCurrentStep(stepIndex);
  };

  const handleRecalculateRoute = () => {
    handleCalculateRoute();
  };

  const handleShowSettings = () => {
    // Could open a settings modal
    console.log('Settings clicked');
  };

  // Get current location
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const pos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setCurrentLocation(pos);
          const newWaypoints = [...waypoints];
          newWaypoints[0] = {
            lat: pos.lat,
            lng: pos.lng,
            name: 'Current Location',
          };
          setWaypoints(newWaypoints);
        },
        (error) => {
          console.error('Geolocation error:', error);
        }
      );
    }
  };

  // Calculate fuel cost
  const calculateFuelCost = (distanceKm: number, fuelEfficiency: number, fuelType: string) => {
    // Fuel prices in INR per liter (approximate)
    const fuelPrices = {
      petrol: 100,
      diesel: 90,
      electric: 8, // per kWh, but we'll treat as equivalent
    };
    const price = fuelPrices[fuelType as keyof typeof fuelPrices] || 100;
    return (distanceKm / fuelEfficiency) * price;
  };

  // Format route summary for NavigationPanel
  const getRouteSummary = () => {
    if (!route) return null;

    const distanceKm = route.summary.lengthInMeters / 1000;
    const fuelCost = calculateFuelCost(distanceKm, preferences.fuelEfficiency, preferences.fuelType);

    return {
      totalDistance: distanceKm,
      totalTime: route.summary.travelTimeInSeconds / 60,
      trafficDelay: route.summary.trafficDelayInSeconds ? route.summary.trafficDelayInSeconds / 60 : undefined,
      fuelCost,
      carbonFootprint: distanceKm * 0.2, // kg CO2 per km approximate
    };
  };

  // Format instructions for NavigationPanel
  const getInstructions = () => {
    if (!route?.guidance?.instructions) return [];

    return route.guidance.instructions.map(instruction => ({
      instruction: instruction.message,
      maneuver: instruction.maneuver,
      distance: instruction.distance,
      time: instruction.time,
      point: instruction.point,
    }));
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">Bengaluru City Route Optimizer</h1>
          <p className="text-muted-foreground">Real-time Route Optimization with TomTom Maps</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Configuration Panel */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Route Configuration</CardTitle>
              <CardDescription>Set your route parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label>Route Stops</Label>
                {waypoints.map((waypoint, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <span className="text-sm font-medium w-16">
                      {index === 0 ? 'Start' : index === waypoints.length - 1 ? 'End' : `Stop ${index}`}
                    </span>
                    <Select
                      value={waypoint.name}
                      onValueChange={(value) => {
                        const location = BENGALURU_LOCATIONS.find(loc => loc.name === value);
                        if (location) {
                          const newWaypoints = [...waypoints];
                          newWaypoints[index] = location;
                          setWaypoints(newWaypoints);
                        }
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BENGALURU_LOCATIONS.map(location => (
                          <SelectItem key={location.name} value={location.name}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {waypoints.length > 2 && index !== 0 && index !== waypoints.length - 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const newWaypoints = waypoints.filter((_, i) => i !== index);
                          setWaypoints(newWaypoints);
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  variant="outline"
                  onClick={() => {
                    const newWaypoints = [...waypoints];
                    newWaypoints.splice(newWaypoints.length - 1, 0, BENGALURU_LOCATIONS[2]);
                    setWaypoints(newWaypoints);
                  }}
                  className="w-full"
                >
                  Add Stop
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Route Type</Label>
                <RadioGroup value={routeType} onValueChange={(value) => setRouteType(value as typeof routeType)}>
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

              <div className="space-y-3 pt-4 border-t border-border">
                <Label>Vehicle & Preferences</Label>
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="vehicleType" className="text-sm">Vehicle Type</Label>
                      <Select
                        value={preferences.vehicleType}
                        onValueChange={(value: 'car' | 'truck' | 'bike' | 'pedestrian') => setPreferences({ ...preferences, vehicleType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="car">Car</SelectItem>
                          <SelectItem value="truck">Truck</SelectItem>
                          <SelectItem value="bike">Bicycle</SelectItem>
                          <SelectItem value="pedestrian">Pedestrian</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="fuelType" className="text-sm">Fuel Type</Label>
                      <Select
                        value={preferences.fuelType}
                        onValueChange={(value: 'petrol' | 'diesel' | 'electric') => setPreferences({ ...preferences, fuelType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="petrol">Petrol</SelectItem>
                          <SelectItem value="diesel">Diesel</SelectItem>
                          <SelectItem value="electric">Electric</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="fuelEfficiency" className="text-sm">Fuel Efficiency (km/L or km/charge)</Label>
                    <Input
                      id="fuelEfficiency"
                      type="number"
                      value={preferences.fuelEfficiency}
                      onChange={(e) => setPreferences({ ...preferences, fuelEfficiency: parseFloat(e.target.value) || 15 })}
                      className="mt-1"
                    />
                  </div>
                </div>
                <Label>Constraints</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="avoidTolls"
                      checked={preferences.avoidTolls}
                      onChange={(e) => setPreferences({ ...preferences, avoidTolls: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="avoidTolls" className="font-normal">Avoid Toll Roads</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="avoidHighways"
                      checked={preferences.avoidHighways}
                      onChange={(e) => setPreferences({ ...preferences, avoidHighways: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="avoidHighways" className="font-normal">Avoid Highways</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="avoidFerries"
                      checked={preferences.avoidFerries}
                      onChange={(e) => setPreferences({ ...preferences, avoidFerries: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="avoidFerries" className="font-normal">Avoid Ferries</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="avoidUnpaved"
                      checked={preferences.avoidUnpaved}
                      onChange={(e) => setPreferences({ ...preferences, avoidUnpaved: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="avoidUnpaved" className="font-normal">Avoid Unpaved Roads</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="scenicRoutes"
                      checked={preferences.scenicRoutes}
                      onChange={(e) => setPreferences({ ...preferences, scenicRoutes: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="scenicRoutes" className="font-normal">Prefer Scenic Routes</Label>
                  </div>
                </div>
              </div>

              <Button onClick={handleCalculateRoute} className="w-full" disabled={isLoading}>
                {isLoading ? 'Calculating...' : 'Calculate Route'}
              </Button>

              <Button onClick={getCurrentLocation} variant="outline" className="w-full">
                📍 Use My Location
              </Button>
            </CardContent>
          </Card>

          {/* Map Panel */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Route Map</CardTitle>
              <CardDescription>Interactive map with real-time routing</CardDescription>
            </CardHeader>
            <CardContent>
              <MapComponent
                route={route}
                waypoints={waypoints}
                onLocationSelect={(lat: number, lng: number) => { // eslint-disable-line @typescript-eslint/no-unused-vars
                  // Could implement location selection on map
                }}
              />
            </CardContent>
          </Card>

          {/* Navigation Panel */}
          <div className="lg:col-span-1 space-y-4">
            <NavigationPanel
              instructions={getInstructions()}
              summary={getRouteSummary()}
              currentStep={currentStep}
              onStepClick={handleStepClick}
              isNavigating={isNavigating}
              onStartNavigation={handleStartNavigation}
              onStopNavigation={handleStopNavigation}
            />

            <NavigationControls
              routeType={routeType}
              onRouteTypeChange={setRouteType}
              onRecalculateRoute={handleRecalculateRoute}
              onShowSettings={handleShowSettings}
              currentLocation={currentLocation}
            />
          </div>
        </div>

        {/* Route Summary */}
        {route && (
          <Card>
            <CardHeader>
              <CardTitle>Route Summary</CardTitle>
              <CardDescription>Detailed information about your route</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">
                    {(route.summary.lengthInMeters / 1000).toFixed(1)} km
                  </div>
                  <div className="text-sm text-muted-foreground">Distance</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary">
                    {Math.round(route.summary.travelTimeInSeconds / 60)} min
                  </div>
                  <div className="text-sm text-muted-foreground">Travel Time</div>
                </div>
                {route.summary.trafficDelayInSeconds && (
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      +{Math.round(route.summary.trafficDelayInSeconds / 60)} min
                    </div>
                    <div className="text-sm text-muted-foreground">Traffic Delay</div>
                  </div>
                )}
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    ₹{calculateFuelCost(route.summary.lengthInMeters / 1000, preferences.fuelEfficiency, preferences.fuelType).toFixed(0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Fuel Cost</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {(route.summary.lengthInMeters / 1000 * 0.2).toFixed(1)} kg
                  </div>
                  <div className="text-sm text-muted-foreground">CO₂ Emissions</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TravelRouteOptimizer;

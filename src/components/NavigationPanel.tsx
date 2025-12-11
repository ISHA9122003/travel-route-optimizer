'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';


interface Instruction {
  instruction: string;
  maneuver: string;
  distance: number;
  time: number;
  point: [number, number];
}

interface RouteSummary {
  totalDistance: number;
  totalTime: number;
  trafficDelay?: number;
  fuelCost: number;
  carbonFootprint: number;
}

interface NavigationPanelProps {
  instructions: Instruction[];
  summary: RouteSummary | null;
  currentStep: number;
  onStepClick: (stepIndex: number) => void;
  isNavigating: boolean;
  onStartNavigation: () => void;
  onStopNavigation: () => void;
}

const NavigationPanel: React.FC<NavigationPanelProps> = ({
  instructions,
  summary,
  currentStep,
  onStepClick,
  isNavigating,
  onStartNavigation,
  onStopNavigation,
}) => {
  const formatDistance = (meters: number) => {
    if (meters < 1000) return `${meters}m`;
    return `${(meters / 1000).toFixed(1)}km`;
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}min`;
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Navigation</CardTitle>
        <CardDescription>Turn-by-turn directions</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {summary && (
          <div className="space-y-2">
            <div className="text-sm">
              <strong>Distance:</strong> {formatDistance(summary.totalDistance)}
            </div>
            <div className="text-sm">
              <strong>Time:</strong> {formatTime(summary.totalTime)}
              {summary.trafficDelay && (
                <span className="text-orange-600"> (+{formatTime(summary.trafficDelay)} delay)</span>
              )}
            </div>
            <div className="text-sm">
              <strong>Fuel Cost:</strong> ₹{summary.fuelCost.toFixed(0)}
            </div>
            <div className="text-sm">
              <strong>CO₂:</strong> {summary.carbonFootprint.toFixed(1)}kg
            </div>
          </div>
        )}

        <div className="flex space-x-2">
          {!isNavigating ? (
            <Button onClick={onStartNavigation} className="flex-1">
              Start Navigation
            </Button>
          ) : (
            <Button onClick={onStopNavigation} variant="destructive" className="flex-1">
              Stop Navigation
            </Button>
          )}
        </div>

        <div className="h-64 overflow-y-auto">
          <div className="space-y-2">
            {instructions.map((instruction, index) => (
              <div
                key={index}
                className={`p-2 rounded cursor-pointer ${
                  index === currentStep ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                }`}
                onClick={() => onStepClick(index)}
              >
                <div className="font-medium">{instruction.instruction}</div>
                <div className="text-sm text-muted-foreground">
                  {formatDistance(instruction.distance)} • {formatTime(instruction.time)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default NavigationPanel;

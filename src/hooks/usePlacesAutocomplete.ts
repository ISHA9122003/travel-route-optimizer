import { useState, useEffect, useRef } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

interface Place {
  description: string;
  place_id: string;
  lat: number;
  lng: number;
}

let isOptionsSet = false;

export function usePlacesAutocomplete() {
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const autocompleteService = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = useRef<google.maps.places.PlacesService | null>(null);
  const sessionToken = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;

    if (!isOptionsSet) {
      setOptions({
        key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
        libraries: ['maps', 'places'],
      });
      isOptionsSet = true;
    }

    importLibrary('places')
      .then(() => {
        setIsLoaded(true);
        if (!autocompleteService.current) {
          autocompleteService.current = new google.maps.places.AutocompleteService();
        }
        if (!sessionToken.current) {
          sessionToken.current = new google.maps.places.AutocompleteSessionToken();
        }
      })
      .catch((error: unknown) => {
        console.error('Error loading Google Maps API:', error);
      });
  }, [isClient]);

  useEffect(() => {
    if (!inputValue || !autocompleteService.current || !sessionToken.current) {
      setSuggestions([]);
      return;
    }

    autocompleteService.current.getPlacePredictions(
      {
        input: inputValue,
        sessionToken: sessionToken.current,
        componentRestrictions: { country: 'in' }, // Restrict to India, adjust as needed
      },
      (predictions, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !predictions) {
          setSuggestions([]);
          return;
        }
        setSuggestions(
          predictions.map(prediction => ({
            description: prediction.description,
            place_id: prediction.place_id,
            lat: 0,
            lng: 0,
          }))
        );
      }
    );
  }, [inputValue]);

  const fetchPlaceDetails = (placeId: string) => {
    if (!placesService.current) {
      const mapDiv = document.createElement('div');
      placesService.current = new google.maps.places.PlacesService(mapDiv);
    }
    placesService.current.getDetails(
      { placeId, fields: ['geometry', 'name'] },
      (place, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && place && place.geometry && place.geometry.location) {
          setSelectedPlace({
            description: place.name || '',
            place_id: placeId,
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng(),
          });
          // Reset session token for next autocomplete session
          sessionToken.current = new google.maps.places.AutocompleteSessionToken();
        }
      }
    );
  };

  return {
    inputValue,
    setInputValue,
    suggestions,
    fetchPlaceDetails,
    selectedPlace,
    setSelectedPlace,
    isLoaded,
  };
}
